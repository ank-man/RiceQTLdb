#!/usr/bin/env python3
"""End-to-end build pipeline for RiceQTLdb (Oryza sativa, IRGSP-1.0 / Nipponbare).

Integrates:
  1. Ensembl Plants IRGSP-1.0 GFF3 (12 chromosomes, Chr01-Chr12)
  2. PGDD 2.0 (Osat) verified locus links from Osat_Sorbi.gff
  3. FunRiceGenes (4,567 functionally cloned rice genes with RAP-DB + MSU IDs & keywords)
  4. NGDC GWAS Atlas Rice (174,750 curated associations, Sep 2024 release)
  5. Europe PMC deep Rice QTL / Meta-QTL / Epistasis / GWAS literature index & OA table mining
  6. Goffinet & Gerber (2000) Physical Meta-QTL EM + BIC, 1 Mb Hotspots, 500 kb Pleiotropy,
     SSBP-style Trait-QTL Atlas, Pleiotropy Network, and SQLite database.
"""
import collections
import concurrent.futures
import csv
import datetime
import gzip
import json
import math
import pathlib
import re
import sqlite3
import urllib.parse
import urllib.request
import xml.etree.ElementTree as ET

import numpy as np
import requests

ROOT = pathlib.Path("/home/ubuntu/repos/RiceQTLdb")
RAW = ROOT / "data/raw"
PROC = ROOT / "data/processed"
LIT = ROOT / "data/literature"
WEB = ROOT / "website/public/data"
GENES_OUT = WEB / "genes"
for d in [PROC, LIT / "xml", WEB, GENES_OUT]:
    d.mkdir(parents=True, exist_ok=True)

CHR_LEN = {
    "Chr01": 43_270_923,
    "Chr02": 35_937_250,
    "Chr03": 36_413_819,
    "Chr04": 35_502_694,
    "Chr05": 29_958_434,
    "Chr06": 31_248_787,
    "Chr07": 29_697_621,
    "Chr08": 28_443_022,
    "Chr09": 23_012_720,
    "Chr10": 23_207_287,
    "Chr11": 29_021_106,
    "Chr12": 27_531_856,
}
CHROMS = list(CHR_LEN.keys())


def norm_chr(v: str) -> str:
    s = str(v or "").strip()
    m = re.match(r"^(?:chr|os|lg)?0?(\d{1,2})$", s, re.I)
    if m:
        n = int(m.group(1))
        if 1 <= n <= 12:
            return f"Chr{n:02d}"
    return ""


def categorize_trait(t: str) -> str:
    s = (t or "").lower()
    if any(k in s for k in ["yield", "grain weight", "thousand", "panicle", "spikelet", "grain number", "seed set", "fertility", "filled grain", "grain length", "grain width", "grain shape", "grain size", "chalk"]):
        return "Grain & Panicle Yield"
    if any(k in s for k in ["amylose", "protein", "starch", "gel", "aroma", "fragrance", "chalki", "milling", "quality", "eating", "cooking", "anthocyanin", "pericarp", "lipid", "oil", "fat", "iron", "zinc", "arsenic", "cadmium", "mineral", "element", "vitamin", "flavonoid", "phenolic", "amino"]):
        return "Grain Quality & Nutrition"
    if any(k in s for k in ["height", "tiller", "culm", "internode", "lodging", "angle", "architecture", "dwarf", "stem", "biomass", "shoot", "plant type"]):
        return "Plant Architecture & Height"
    if any(k in s for k in ["heading", "flowering", "maturity", "photoperiod", "anthesis", "days to", "growth duration"]):
        return "Heading & Maturity"
    if any(k in s for k in ["blast", "blight", "sheath", "virus", "brown planthopper", "bph", "gall midge", "bacterial", "fungal", "disease", "resistance", "smut", "stripe", "tungro", "insect", "nematode", "pest"]):
        return "Biotic Stress Resistance"
    if any(k in s for k in ["drought", "salt", "salinity", "cold", "chilling", "heat", "submergence", "flood", "anaerobic", "aluminum", "osmotic", "stress", "tolerance", "alkali", "water"]):
        return "Abiotic Stress Tolerance"
    if any(k in s for k in ["leaf", "chlorophyll", "spad", "photosyn", "stomata", "senescence", "flag leaf", "stay-green", "transpiration", "canopy"]):
        return "Leaf & Photosynthesis"
    if any(k in s for k in ["root", "nitrogen", "phosphorus", "potassium", "nutrient", "uptake"]):
        return "Root & Nutrient Efficiency"
    if any(k in s for k in ["germinat", "seedling", "dormancy", "vigour", "vigor", "emergence", "longevity", "shattering", "awn"]):
        return "Seed & Domestication Traits"
    return "Agronomic & Physiological"


def harmonize_trait(t: str) -> str:
    s = re.sub(r"\s+", " ", (t or "").strip())
    if not s:
        return "Unspecified trait"
    sl = s.lower()
    aliases = {
        "plant height": "Plant height",
        "heading date": "Heading date",
        "days to heading": "Heading date",
        "days to flowering": "Heading date",
        "grain length": "Grain length",
        "grain width": "Grain width",
        "grain thickness": "Grain thickness",
        "1000-grain weight": "1000-grain weight",
        "thousand grain weight": "1000-grain weight",
        "grain weight": "1000-grain weight",
        "panicle length": "Panicle length",
        "panicle number": "Panicle number",
        "tiller number": "Tiller number",
        "grain yield": "Grain yield",
        "amylose content": "Amylose content",
        "grain number per panicle": "Grain number per panicle",
        "spikelet number": "Spikelet number",
        "flag leaf length": "Flag leaf length",
        "flag leaf width": "Flag leaf width",
        "chalkiness": "Grain chalkiness",
        "blast resistance": "Blast resistance",
        "bacterial blight resistance": "Bacterial blight resistance",
        "salt tolerance": "Salt tolerance",
        "cold tolerance": "Cold tolerance",
        "drought tolerance": "Drought tolerance",
    }
    if sl in aliases:
        return aliases[sl]
    return s[0].upper() + s[1:]


def build_gene_index():
    print("1. Parsing Ensembl Plants IRGSP-1.0 GFF3...")
    gff = RAW / "ensembl/Oryza_sativa.IRGSP-1.0.63.chr.gff3.gz"
    by_chr = {c: [] for c in CHROMS}
    gene_coords = {}
    with gzip.open(gff, "rt", encoding="utf-8", errors="ignore") as f:
        for line in f:
            if line.startswith("#"):
                continue
            p = line.rstrip("\n").split("\t")
            if len(p) < 9 or p[2] != "gene":
                continue
            chr_n = norm_chr(p[0])
            if not chr_n:
                continue
            attrs = {}
            for kv in p[8].split(";"):
                if "=" in kv:
                    k, v = kv.split("=", 1)
                    attrs[k] = urllib.parse.unquote(v)
            gid = attrs.get("gene_id") or attrs.get("ID", "").replace("gene:", "")
            if not gid:
                continue
            s_bp, e_bp = int(p[3]), int(p[4])
            strand = p[6]
            biotype = attrs.get("biotype", "")
            name = attrs.get("Name", "")
            desc = re.sub(r"\s*\[Source:[^\]]+\]", "", attrs.get("description", "")).strip()
            by_chr[chr_n].append([gid, s_bp, e_bp, strand, biotype, name, desc])
            gene_coords[gid] = (chr_n, s_bp, e_bp, strand, desc)
    for c, rows in by_chr.items():
        rows.sort(key=lambda x: x[1])
        (GENES_OUT / f"{c}.json").write_text(json.dumps(rows, separators=(",", ":")))
    print(f"   Indexed {len(gene_coords):,} IRGSP-1.0 genes across Chr01-Chr12")
    return by_chr, gene_coords


def build_pgdd_osat(gene_coords):
    print("2. Building verified PGDD 2.0 (Osat) locus links...")
    url = "https://chibba.agtec.uga.edu/dotplot-app/assets/files/Osat_Sorbi.gff"
    txt = urllib.request.urlopen(url, timeout=120).read().decode("utf-8", errors="ignore")
    # PGDD Osat uses MSU LOC_OsXXgXXXXX.n OR RAP OsXXgXXXXXXX.n — detect format!
    msu_map = {}
    rap_map = {}
    sample_ids = []
    for line in txt.splitlines():
        f = line.split("\t")
        if len(f) >= 4 and f[1].startswith("Osat_"):
            if len(sample_ids) < 5:
                sample_ids.append(f[1])
            m1 = re.match(r"Osat_(LOC_Os\d{2}g\d+)(?:\.(\d+))?$", f[1])
            if m1:
                msu_map.setdefault(m1.group(1), int(m1.group(2) or 1))
            m2 = re.match(r"Osat_(Os\d{2}g\d+)(?:\.(\d+))?$", f[1])
            if m2:
                rap_map.setdefault(m2.group(1), int(m2.group(2) or 1))
    print(f"   PGDD Osat samples: {sample_ids[:3]} (MSU={len(msu_map):,}, RAP={len(rap_map):,})")
    out = {
        "genome": "Osat",
        "site": "https://chibba.agtec.uga.edu",
        "id_format": "MSU" if len(msu_map) >= len(rap_map) else "RAP",
        "n": max(len(msu_map), len(rap_map)),
        "msu_suffix": {k: v for k, v in msu_map.items() if v != 1},
        "rap_suffix": {k: v for k, v in rap_map.items() if v != 1},
    }
    (WEB / "pgdd_osat.json").write_text(json.dumps(out, separators=(",", ":")))
    return msu_map, rap_map


def build_funricegenes(gene_coords, msu_map):
    print("3. Curating FunRiceGenes cloned/characterized rice genes...")
    kw_by_rap = collections.defaultdict(list)
    title_by_rap = {}
    with open(RAW / "funricegenes/geneKeyword.table.txt", encoding="utf-8", errors="ignore") as f:
        for r in csv.DictReader(f, delimiter="\t"):
            rap = (r.get("RAPdb") or "").strip()
            kw = (r.get("Keyword") or "").strip()
            if rap and kw and kw not in kw_by_rap[rap]:
                kw_by_rap[rap].append(kw)
            if rap and rap not in title_by_rap and r.get("Title"):
                title_by_rap[rap] = r["Title"].strip()

    rows = []
    rap_to_msu = {}
    msu_to_rap = {}
    seen = set()
    with open(RAW / "funricegenes/geneInfo.table.txt", encoding="utf-8", errors="ignore") as f:
        for r in csv.DictReader(f, delimiter="\t"):
            sym = (r.get("Symbol") or "").strip()
            rap = (r.get("RAPdb") or "").strip().split("|")[0]
            msu = (r.get("MSU") or "").strip().split("|")[0]
            if rap and msu:
                rap_to_msu[rap] = msu
                msu_to_rap[msu] = rap
            if not rap or rap not in gene_coords or rap in seen:
                continue
            seen.add(rap)
            chr_n, s_bp, e_bp, strand, desc = gene_coords[rap]
            kws = kw_by_rap.get(rap, [])[:5]
            trait = ", ".join(kws) if kws else "Characterized rice locus"
            cat = categorize_trait(trait + " " + desc)
            rows.append({
                "gene_symbol": sym.split("|")[0],
                "aliases": sym,
                "rap_id": rap,
                "msu_id": msu,
                "chromosome": chr_n,
                "start_bp": str(s_bp),
                "end_bp": str(e_bp),
                "strand": strand,
                "trait": trait,
                "trait_category": cat,
                "function_summary": desc or title_by_rap.get(rap, ""),
                "evidence_tier": "Tier 1 Cloned (FunRiceGenes)",
                "in_pgdd": "Yes" if msu in msu_map else "No",
            })
    print(f"   Verified {len(rows):,} FunRiceGenes cloned rice genes on IRGSP-1.0")
    # Save RAP<->MSU lookup for the Assembly/Locus Converter!
    (WEB / "rap_msu_map.json").write_text(
        json.dumps({"rap_to_msu": rap_to_msu, "msu_to_rap": msu_to_rap}, separators=(",", ":"))
    )
    return rows, rap_to_msu, msu_to_rap


def harvest_rice_literature():
    print("4. Harvesting deep Europe PMC Oryza sativa QTL/GWAS/Meta-QTL/Epistasis literature...")
    queries = [
        'TITLE:("Oryza sativa" OR rice) AND TITLE:(QTL OR "quantitative trait")',
        'TITLE:("Oryza sativa" OR rice) AND TITLE:(GWAS OR "genome-wide association")',
        'TITLE:("Oryza sativa" OR rice) AND TITLE:("meta-QTL" OR MQTL OR epistatic OR epistasis)',
    ]
    sess = requests.Session()
    papers = {}
    for q in queries:
        cursor = "*"
        for _ in range(3):  # up to 3,000 papers per query
            u = (
                "https://www.ebi.ac.uk/europepmc/webservices/rest/search?"
                + urllib.parse.urlencode({"query": q, "format": "json", "resultType": "lite", "pageSize": 1000, "cursorMark": cursor})
            )
            try:
                d = sess.get(u, timeout=25).json()
            except Exception:
                break
            res = d.get("resultList", {}).get("result", [])
            if not res:
                break
            for it in res:
                key = it.get("pmid") or it.get("doi") or it.get("id")
                if not key or key in papers:
                    continue
                title = (it.get("title") or "").strip()
                tl = title.lower()
                stype = (
                    "Meta-QTL" if ("meta-qtl" in tl or "mqtl" in tl)
                    else "Epistasis" if ("epista" in tl)
                    else "GWAS" if ("gwas" in tl or "genome-wide association" in tl)
                    else "Linkage QTL"
                )
                papers[key] = {
                    "title": title,
                    "first_author": (it.get("authorString") or "").split(",")[0].strip(),
                    "year": str(it.get("pubYear") or ""),
                    "journal": it.get("journalTitle") or "",
                    "study_type": stype,
                    "pmid": str(it.get("pmid") or ""),
                    "pmcid": str(it.get("pmcid") or ""),
                    "doi": str(it.get("doi") or ""),
                    "open_access": "Y" if it.get("isOpenAccess") == "Y" else "N",
                    "cited_by": str(it.get("citedByCount") or 0),
                }
            nxt = d.get("nextCursorMark")
            if not nxt or nxt == cursor:
                break
            cursor = nxt
    lit_list = sorted(papers.values(), key=lambda x: (-int(x["year"] or 0), -int(x["cited_by"] or 0)))
    print(f"   Indexed {len(lit_list):,} unique Rice QTL/GWAS/Meta-QTL/Epistasis publications")

    # Mine top 60 Open-Access Linkage QTL / Meta-QTL papers from Europe PMC XML for Linkage QTLs & Primers
    oa_qtl = [p for p in lit_list if p["pmcid"] and p["study_type"] in ("Linkage QTL", "Meta-QTL", "Epistasis")][:60]
    xml_dir = LIT / "xml"
    def fetch_xml(p):
        fp = xml_dir / f"{p['pmcid']}.xml"
        if fp.exists():
            return p, fp
        try:
            r = sess.get(f"https://www.ebi.ac.uk/europepmc/webservices/rest/{p['pmcid']}/fullTextXML", timeout=15)
            if r.status_code == 200 and "<article" in r.text[:500]:
                fp.write_text(r.text, encoding="utf-8")
                return p, fp
        except Exception:
            pass
        return p, None

    qtl_rows = []
    primers = []
    with concurrent.futures.ThreadPoolExecutor(max_workers=10) as ex:
        fetched = list(ex.map(fetch_xml, oa_qtl))

    for p, fp in fetched:
        if not fp:
            continue
        try:
            root = ET.fromstring(fp.read_text(encoding="utf-8", errors="ignore"))
        except Exception:
            continue
        for tw in root.findall(".//table-wrap"):
            tbl = tw.find(".//table")
            if tbl is None:
                continue
            grid = []
            for tr in tbl.findall(".//tr"):
                cells = ["".join(c.itertext()).strip() for c in tr.findall("./*")]
                if any(cells):
                    grid.append(cells)
            if len(grid) < 3:
                continue
            hdr = [h.lower() for h in grid[0]]
            # Check primers
            f_idx = next((i for i, h in enumerate(hdr) if "forward" in h or "5'" in h or "f-primer" in h), None)
            r_idx = next((i for i, h in enumerate(hdr) if "reverse" in h or "r-primer" in h), None)
            if f_idx is not None and r_idx is not None:
                for row in grid[1:]:
                    if max(f_idx, r_idx) < len(row):
                        fp_seq = re.sub(r"[^ACGTacgt]", "", row[f_idx])
                        rp_seq = re.sub(r"[^ACGTacgt]", "", row[r_idx])
                        if 15 <= len(fp_seq) <= 35 and 15 <= len(rp_seq) <= 35:
                            primers.append({
                                "marker_name": row[0][:40],
                                "chromosome": norm_chr(row[1]) if len(row) > 1 else "",
                                "forward_primer": fp_seq.upper(),
                                "reverse_primer": rp_seq.upper(),
                                "pmcid": p["pmcid"],
                                "doi": p["doi"],
                                "year": p["year"],
                            })
                continue

            chr_i = next((i for i, h in enumerate(hdr) if h in ("chr", "chr.", "chromosome", "ch")), None)
            if chr_i is None:
                continue
            trait_i = next((i for i, h in enumerate(hdr) if "trait" in h), None)
            qtl_i = next((i for i, h in enumerate(hdr) if "qtl" in h or "locus" in h or "name" in h), None)
            pos_i = next((i for i, h in enumerate(hdr) if any(k in h for k in ["pos", "mb", "bp", "physical", "interval", "start"])), None)
            lod_i = next((i for i, h in enumerate(hdr) if "lod" in h), None)
            pve_i = next((i for i, h in enumerate(hdr) if "pve" in h or "r2" in h or "var" in h), None)
            if pos_i is None:
                continue
            for row in grid[1:]:
                if max(chr_i, pos_i) >= len(row):
                    continue
                ch = norm_chr(row[chr_i])
                if not ch:
                    continue
                raw_pos = row[pos_i].replace(",", "")
                nums = [float(x) for x in re.findall(r"\d+(?:\.\d+)?", raw_pos)]
                if not nums:
                    continue
                is_mb = "mb" in hdr[pos_i] or (nums[0] < 50)
                s_bp = int(nums[0] * (1e6 if is_mb else 1))
                e_bp = int(nums[1] * (1e6 if is_mb else 1)) if len(nums) > 1 else s_bp + 500_000
                if s_bp > CHR_LEN[ch] or e_bp > CHR_LEN[ch] * 1.05:
                    continue
                e_bp = min(CHR_LEN[ch], max(s_bp, e_bp))
                t_raw = row[trait_i] if (trait_i is not None and trait_i < len(row) and row[trait_i]) else p["title"][:45]
                t_h = harmonize_trait(t_raw)
                qtl_rows.append({
                    "id": f"OsQTL_{len(qtl_rows)+1:05d}",
                    "record_type": "QTL",
                    "trait": t_h,
                    "trait_original": t_raw,
                    "trait_category": categorize_trait(t_h),
                    "locus_name": (row[qtl_i] if qtl_i is not None and qtl_i < len(row) else f"q{ch}_{len(qtl_rows)+1}")[:50],
                    "chromosome": ch,
                    "start_bp": s_bp,
                    "end_bp": e_bp,
                    "pos_bp": (s_bp + e_bp) // 2,
                    "lod": row[lod_i][:12] if lod_i is not None and lod_i < len(row) else "",
                    "neg_log10_p": "",
                    "pve": row[pve_i][:12] if pve_i is not None and pve_i < len(row) else "",
                    "candidate_gene": "",
                    "reference": f"{p['first_author']} ({p['year']})",
                    "study_id": p["pmid"] or p["pmcid"],
                    "pmid": p["pmid"],
                    "doi": p["doi"],
                    "year": p["year"],
                    "source": "Europe PMC Open-Access Literature",
                })
    print(f"   Extracted {len(qtl_rows):,} Linkage QTLs & {len(primers):,} PCR primers from OA Rice XMLs")
    return lit_list, qtl_rows, primers


def ingest_ngdc_rice_gwas():
    print("5. Ingesting NGDC GWAS Atlas Rice (174,750 associations)...")
    fp = RAW / "gwas_atlas/gwas_result_for_rice.txt.gz"
    gwas_all = []
    seen = set()
    with gzip.open(fp, "rt", encoding="utf-8", errors="ignore") as f:
        reader = csv.DictReader(f, delimiter="\t")
        for r in reader:
            ch = norm_chr(r.get("Chr", ""))
            if not ch:
                continue
            try:
                pos = int(float(r.get("Pos", "0")))
            except Exception:
                continue
            if pos <= 0 or pos > CHR_LEN[ch]:
                continue
            t_raw = (r.get("Trait") or "").strip()
            t_h = harmonize_trait(t_raw)
            pmid = (r.get("PMID") or "").strip()
            # Deduplicate exact (trait, chr, 10kb bin, pmid)
            dk = (t_h.lower(), ch, pos // 10_000, pmid)
            if dk in seen:
                continue
            seen.add(dk)
            pv = (r.get("P-value") or "").strip()
            nl10 = ""
            nl10_num = 0.0
            try:
                pf = float(pv)
                if pf > 0:
                    nl10_num = -math.log10(pf)
                    nl10 = f"{nl10_num:.2f}"
            except Exception:
                pass
            year = (r.get("Published time") or "")[:4]
            auth = (r.get("First author") or "").strip()
            g_sym = (r.get("Gene symbol") or "").strip()
            g_rep = (r.get("Reported gene(S)") or "").strip()
            cand = g_sym if g_sym and g_sym != "-" else (g_rep if g_rep and g_rep != "-" else "")
            gwas_all.append({
                "id": f"OsGWAS_{len(gwas_all)+1:06d}",
                "record_type": "GWAS",
                "trait": t_h,
                "trait_original": t_raw,
                "trait_category": categorize_trait(t_h),
                "locus_name": (r.get("QTL") or "").strip() if (r.get("QTL") or "").strip() not in ("", "-") else f"{ch}_{pos}",
                "chromosome": ch,
                "start_bp": max(1, pos - 25_000),
                "end_bp": min(CHR_LEN[ch], pos + 25_000),
                "pos_bp": pos,
                "lod": "",
                "neg_log10_p": nl10,
                "_nl10": nl10_num,
                "pve": (r.get("R2(%)") or "").strip(),
                "candidate_gene": cand[:60],
                "reference": f"{auth} ({year})" if auth else f"PMID:{pmid}",
                "study_id": pmid or (r.get("StudyId") or ""),
                "pmid": pmid,
                "doi": "",
                "year": year,
                "source": "NGDC GWAS Atlas (2024)",
            })
    print(f"   Retained {len(gwas_all):,} deduplicated NGDC Rice GWAS loci across {len(set(x['study_id'] for x in gwas_all))} studies")
    return gwas_all


def fit_goffinet_gerber_1d(positions_mb: np.ndarray, sigmas_mb: np.ndarray, max_k: int = 6):
    n = len(positions_mb)
    max_k = min(max_k, max(1, n // 2))
    best_bic = float("inf")
    best = None
    for k in range(1, max_k + 1):
        means = np.quantile(positions_mb, np.linspace(0.1, 0.9, k)) if k > 1 else np.array([float(np.mean(positions_mb))])
        weights = np.full(k, 1.0 / k)
        ll = -1e18
        for _ in range(30):
            diff = positions_mb[:, None] - means[None, :]
            var = sigmas_mb[:, None] ** 2
            log_p = -0.5 * (np.log(2 * math.pi * var) + (diff ** 2) / var) + np.log(np.maximum(weights[None, :], 1e-12))
            m = np.max(log_p, axis=1, keepdims=True)
            log_sum = m + np.log(np.sum(np.exp(log_p - m), axis=1, keepdims=True))
            new_ll = float(np.sum(log_sum))
            resp = np.exp(log_p - log_sum)
            inv_v = 1.0 / var
            den = np.sum(resp * inv_v, axis=0)
            num = np.sum(resp * inv_v * positions_mb[:, None], axis=0)
            means = np.where(den > 1e-12, num / np.maximum(den, 1e-12), means)
            weights = np.maximum(np.mean(resp, axis=0), 1e-6)
            weights /= np.sum(weights)
            if abs(new_ll - ll) < 1e-4:
                ll = new_ll
                break
            ll = new_ll
        bic = -2.0 * ll + (2 * k - 1) * math.log(max(2, n))
        if bic < best_bic:
            best_bic = bic
            best = (k, means, resp)
    return best


def main():
    by_chr_genes, gene_coords = build_gene_index()
    msu_map, rap_map = build_pgdd_osat(gene_coords)
    cloned_genes, rap_to_msu, msu_to_rap = build_funricegenes(gene_coords, msu_map)
    lit_list, qtl_rows, primers = harvest_rice_literature()
    gwas_all = ingest_ngdc_rice_gwas()

    all_recs = qtl_rows + gwas_all
    print(f"6. Running Physical Meta-QTL, 1 Mb Hotspot & Pleiotropy analyses on {len(all_recs):,} loci...")

    # Cloned gene index by chr for fast overlap
    cloned_by_chr = collections.defaultdict(list)
    for g in cloned_genes:
        cloned_by_chr[g["chromosome"]].append((int(g["start_bp"]), int(g["end_bp"]), g["gene_symbol"]))

    # Meta-QTLs per (trait, chr) with >= 3 independent studies
    groups = collections.defaultdict(list)
    for r in all_recs:
        groups[(r["trait"], r["chromosome"])].append(r)

    mqtls = []
    for (trait, ch), recs in sorted(groups.items()):
        studies = set(r["study_id"] for r in recs if r["study_id"])
        if len(studies) < 3 or len(recs) < 4:
            continue
        # Collapse per study median position to prevent single-study dominance
        pos_list, sig_list, rec_by_obs = [], [], []
        by_st = collections.defaultdict(list)
        for r in recs:
            by_st[r["study_id"]].append(r)
        for st, s_recs in by_st.items():
            # bin within 1 Mb per study
            bins = collections.defaultdict(list)
            for r in s_recs:
                bins[r["pos_bp"] // 1_000_000].append(r)
            for b_recs in bins.values():
                pos_mb = float(np.median([x["pos_bp"] for x in b_recs])) / 1e6
                w_mb = max(0.25, min(2.5, float(np.median([x["end_bp"] - x["start_bp"] for x in b_recs])) / 1e6))
                pos_list.append(pos_mb)
                sig_list.append(w_mb / 3.92)
                rec_by_obs.append((st, b_recs))
        if len(pos_list) < 3:
            continue
        k, means, resp = fit_goffinet_gerber_1d(np.array(pos_list), np.array(sig_list), max_k=5)
        assign = np.argmax(resp, axis=1)
        for ci in range(k):
            idxs = [i for i, a in enumerate(assign) if a == ci]
            if not idxs:
                continue
            st_set = set(rec_by_obs[i][0] for i in idxs)
            if len(st_set) < 2:
                continue
            sub_recs = [x for i in idxs for x in rec_by_obs[i][1]]
            inv_v = sum(1.0 / (sig_list[i] ** 2) for i in idxs)
            se = 1.0 / math.sqrt(max(inv_v, 1e-6))
            peak = float(means[ci])
            ci_s = max(0.0, peak - 1.96 * se)
            ci_e = min(CHR_LEN[ch] / 1e6, peak + 1.96 * se)
            ci_w = max(0.05, ci_e - ci_s)
            conf = "High" if (len(st_set) >= 4 and ci_w <= 1.5) else ("Moderate" if len(st_set) >= 3 else "Low")
            s_bp, e_bp = int(ci_s * 1e6), int(ci_e * 1e6)
            ov_genes = [sym for gs, ge, sym in cloned_by_chr[ch] if ge >= s_bp and gs <= e_bp][:8]
            n_ref = sum(1 for g in by_chr_genes[ch] if g[2] >= s_bp and g[1] <= e_bp)
            mqtls.append({
                "mqtl_id": f"OsMQTL_{ch}_{len(mqtls)+1:04d}",
                "trait": trait,
                "category": categorize_trait(trait),
                "chromosome": ch,
                "position_mb": f"{peak:.3f}",
                "ci_start_mb": f"{ci_s:.3f}",
                "ci_end_mb": f"{ci_e:.3f}",
                "ci_width_mb": f"{ci_w:.3f}",
                "n_studies": str(len(st_set)),
                "n_records": str(len(sub_recs)),
                "genes_in_ci": str(n_ref),
                "cloned_genes": "; ".join(ov_genes),
                "confidence": conf,
            })
    print(f"   Computed {len(mqtls):,} Physical Meta-QTLs ({sum(1 for m in mqtls if m['confidence']=='High')} High Confidence)")

    # 1 Mb windows & Genomic Hotspots
    BIN = 1_000_000
    win_data = {}
    for ch in CHROMS:
        n_bins = math.ceil(CHR_LEN[ch] / BIN)
        for b in range(n_bins):
            win_data[(ch, b)] = {"qtl": 0, "gwas": 0, "studies": set(), "traits": collections.Counter(), "cats": set()}
    for r in all_recs:
        b = min(math.ceil(CHR_LEN[r["chromosome"]] / BIN) - 1, r["pos_bp"] // BIN)
        wd = win_data[(r["chromosome"], b)]
        if r["record_type"] == "QTL":
            wd["qtl"] += 1
        else:
            wd["gwas"] += 1
        if r["study_id"]:
            wd["studies"].add(r["study_id"])
        wd["traits"][r["trait"]] += 1
        wd["cats"].add(r["trait_category"])

    study_counts = [len(w["studies"]) for w in win_data.values() if len(w["studies"]) > 0]
    thresh = max(8, int(np.percentile(study_counts, 85))) if study_counts else 10
    windows, hotspots = [], []
    for (ch, b), w in sorted(win_data.items()):
        tot = w["qtl"] + w["gwas"]
        s_mb = b
        e_mb = min(CHR_LEN[ch] / 1e6, b + 1)
        is_hot = len(w["studies"]) >= thresh and len(w["cats"]) >= 3
        hid = ""
        if is_hot:
            hid = f"OsHS_{ch}_{len(hotspots)+1:03d}"
            ov = [sym for gs, ge, sym in cloned_by_chr[ch] if ge >= s_mb * 1e6 and gs <= e_mb * 1e6][:8]
            hotspots.append({
                "hotspot_id": hid,
                "chromosome": ch,
                "start_mb": f"{s_mb:.1f}",
                "end_mb": f"{e_mb:.1f}",
                "n_records": str(tot),
                "n_qtl": str(w["qtl"]),
                "n_gwas": str(w["gwas"]),
                "n_studies": str(len(w["studies"])),
                "n_traits": str(len(w["traits"])),
                "n_categories": str(len(w["cats"])),
                "top_traits": "; ".join(t for t, _ in w["traits"].most_common(5)),
                "cloned_genes": "; ".join(ov),
            })
        windows.append({
            "chromosome": ch,
            "start_mb": f"{s_mb:.1f}",
            "end_mb": f"{e_mb:.1f}",
            "n_records": str(tot),
            "n_qtl": str(w["qtl"]),
            "n_gwas": str(w["gwas"]),
            "n_studies": str(len(w["studies"])),
            "hotspot_id": hid,
        })
    print(f"   Detected {len(hotspots)} Genomic Hotspots (1 Mb windows, threshold >= {thresh} studies)")

    # 500 kb Chromosomal Pleiotropy
    pleio_chr = []
    for ch in CHROMS:
        bins_t = collections.defaultdict(set)
        bins_c = collections.defaultdict(set)
        for r in all_recs:
            if r["chromosome"] == ch:
                b = r["pos_bp"] // 500_000
                bins_t[b].add(r["trait"])
                bins_c[b].add(r["trait_category"])
        single = sum(1 for s in bins_t.values() if len(s) == 1)
        p23 = sum(1 for s in bins_t.values() if 2 <= len(s) <= 3)
        p4 = sum(1 for s in bins_t.values() if len(s) >= 4)
        pleio_chr.append({
            "chromosome": ch,
            "length_mb": round(CHR_LEN[ch] / 1e6, 2),
            "single_trait_loci": single,
            "pleiotropic_2_3": p23,
            "pleiotropic_4plus": p4,
            "cross_category_loci": sum(1 for s in bins_c.values() if len(s) >= 2),
            "total_loci": len(bins_t),
        })

    # Trait Atlas JSON (top 250 traits by record count)
    t_groups = collections.defaultdict(list)
    for r in all_recs:
        t_groups[r["trait"]].append(r)
    mqtl_by_t = collections.defaultdict(list)
    for m in mqtls:
        mqtl_by_t[m["trait"]].append(m)
    trait_atlas = {}
    for tr, recs in sorted(t_groups.items(), key=lambda kv: -len(kv[1]))[:300]:
        by_c = collections.Counter(r["chromosome"] for r in recs)
        t_mqtls = sorted(mqtl_by_t[tr], key=lambda x: -int(x["n_studies"]))
        genes_set = []
        for m in t_mqtls[:10]:
            for g in (m["cloned_genes"] or "").split("; "):
                if g and g not in genes_set:
                    genes_set.append(g)
        trait_atlas[tr] = {
            "trait": tr,
            "category": categorize_trait(tr),
            "total_records": len(recs),
            "qtl_count": sum(1 for r in recs if r["record_type"] == "QTL"),
            "gwas_count": sum(1 for r in recs if r["record_type"] == "GWAS"),
            "study_count": len(set(r["study_id"] for r in recs if r["study_id"])),
            "mqtl_count": len(t_mqtls),
            "by_chr": {c: by_c.get(c, 0) for c in CHROMS},
            "cloned_genes": genes_set[:12],
            "top_mqtls": [
                {"id": m["mqtl_id"], "chr": m["chromosome"], "pos_mb": m["position_mb"], "ci": f"{m['ci_start_mb']}-{m['ci_end_mb']}", "studies": int(m["n_studies"]), "genes": m["cloned_genes"]}
                for m in t_mqtls[:6]
            ],
        }

    # Network JSON (top High-confidence Meta-QTLs -> Traits & Cloned Genes)
    net_nodes, net_edges = {}, []
    for m in [x for x in mqtls if x["confidence"] == "High"][:45]:
        tid = f"T:{m['trait']}"
        mid = f"M:{m['mqtl_id']}"
        net_nodes.setdefault(tid, {"id": tid, "label": m["trait"], "type": "trait", "group": m["category"], "size": len(t_groups[m["trait"]])})
        net_nodes.setdefault(mid, {"id": mid, "label": m["mqtl_id"], "type": "mqtl", "group": m["category"], "size": int(m["n_studies"]), "meta": {"chr": m["chromosome"], "pos_mb": m["position_mb"], "studies": m["n_studies"]}})
        net_edges.append({"source": tid, "target": mid, "weight": int(m["n_studies"])})
        for g in (m["cloned_genes"] or "").split("; ")[:2]:
            if g:
                gid = f"G:{g}"
                net_nodes.setdefault(gid, {"id": gid, "label": g, "type": "gene", "group": "Cloned Gene", "size": 8, "meta": {"chr": m["chromosome"]}})
                net_edges.append({"source": mid, "target": gid, "weight": 3})

    # Write CSVs & JSONs
    def write_csv(path, rows):
        if not rows:
            path.write_text("")
            return
        cols = [k for k in rows[0].keys() if not k.startswith("_")]
        with open(path, "w", newline="", encoding="utf-8") as f:
            w = csv.DictWriter(f, fieldnames=cols, extrasaction="ignore")
            w.writeheader()
            w.writerows(rows)

    # Browser-fast GWAS CSV (top 20,000 by -log10(P) covering all traits/studies/chromosomes)
    gwas_sorted = sorted(gwas_all, key=lambda x: -x["_nl10"])
    write_csv(WEB / "qtl.csv", qtl_rows)
    write_csv(WEB / "gwas.csv", gwas_sorted[:20_000])
    write_csv(WEB / "mqtl.csv", mqtls)
    write_csv(WEB / "hotspots.csv", hotspots)
    write_csv(WEB / "windows.csv", windows)
    write_csv(WEB / "cloned_genes.csv", cloned_genes)
    write_csv(WEB / "primers.csv", primers)
    write_csv(WEB / "literature.csv", lit_list[:1500])

    (WEB / "trait_atlas.json").write_text(json.dumps(trait_atlas, separators=(",", ":")))
    (WEB / "pleiotropy_chr.json").write_text(json.dumps(pleio_chr, separators=(",", ":")))
    (WEB / "network.json").write_text(json.dumps({"nodes": list(net_nodes.values()), "edges": net_edges}, separators=(",", ":")))

    # Summary JSON
    by_chr_sum = []
    for ch in CHROMS:
        by_chr_sum.append({
            "chromosome": ch,
            "length_bp": CHR_LEN[ch],
            "length_mb": round(CHR_LEN[ch] / 1e6, 2),
            "qtl": sum(1 for r in qtl_rows if r["chromosome"] == ch),
            "gwas": sum(1 for r in gwas_all if r["chromosome"] == ch),
            "mqtl": sum(1 for m in mqtls if m["chromosome"] == ch),
            "hotspots": sum(1 for h in hotspots if h["chromosome"] == ch),
            "genes": len(by_chr_genes[ch]),
            "cloned_genes": len(cloned_by_chr[ch]),
        })
    cat_counts = collections.defaultdict(lambda: {"total": 0, "qtl": 0, "gwas": 0, "traits": set()})
    for r in all_recs:
        cc = cat_counts[r["trait_category"]]
        cc["total"] += 1
        cc["qtl" if r["record_type"] == "QTL" else "gwas"] += 1
        cc["traits"].add(r["trait"])
    by_cat = sorted(
        [{"category": k, "total": v["total"], "qtl": v["qtl"], "gwas": v["gwas"], "traits": len(v["traits"])} for k, v in cat_counts.items()],
        key=lambda x: -x["total"],
    )
    yr_cnt = collections.Counter(r["year"] for r in all_recs if r["year"].isdigit() and 1995 <= int(r["year"]) <= 2026)
    summary = {
        "build_date": datetime.date.today().isoformat(),
        "species": "Oryza sativa (Rice)",
        "reference_genome": "IRGSP-1.0 (Nipponbare)",
        "genome_size_mb": round(sum(CHR_LEN.values()) / 1e6, 1),
        "chromosomes": CHROMS,
        "chr_lengths": CHR_LEN,
        "counts": {
            "total_records": len(all_recs),
            "qtl": len(qtl_rows),
            "gwas": len(gwas_all),
            "gwas_web_export": min(20_000, len(gwas_all)),
            "mqtl": len(mqtls),
            "mqtl_high_conf": sum(1 for m in mqtls if m["confidence"] == "High"),
            "hotspots": len(hotspots),
            "cloned_genes": len(cloned_genes),
            "reference_genes": len(gene_coords),
            "pgdd_genes": max(len(msu_map), len(rap_map)),
            "primers": len(primers),
            "studies_with_data": len(set(r["study_id"] for r in all_recs if r["study_id"])),
            "papers_indexed": len(lit_list),
            "harmonized_traits": len(t_groups),
            "trait_categories": len(cat_counts),
        },
        "by_source": [
            {"source": "NGDC GWAS Atlas (2024)", "count": len(gwas_all)},
            {"source": "Europe PMC Open-Access Literature", "count": len(qtl_rows)},
        ],
        "by_chromosome": by_chr_sum,
        "by_category": by_cat,
        "by_year": [{"year": y, "count": yr_cnt[y]} for y in sorted(yr_cnt.keys())],
    }
    (WEB / "summary.json").write_text(json.dumps(summary, indent=2))

    # Full SQLite database
    db_path = PROC / "rice_qtl.sqlite"
    if db_path.exists():
        db_path.unlink()
    conn = sqlite3.connect(db_path)
    cur = conn.cursor()
    for name, rows in [("qtl", qtl_rows), ("gwas", gwas_all), ("mqtl", mqtls), ("hotspots", hotspots), ("cloned_genes", cloned_genes), ("literature", lit_list)]:
        if not rows:
            continue
        cols = [k for k in rows[0].keys() if not k.startswith("_")]
        col_defs = ", ".join(f'"{c}" TEXT' for c in cols)
        cur.execute(f"CREATE TABLE {name} ({col_defs})")
        cur.executemany(
            f"INSERT INTO {name} VALUES ({', '.join('?' for _ in cols)})",
            [[str(r[c]) for c in cols] for r in rows],
        )
    conn.commit()
    conn.close()
    print("\n=== RICEQTLDB BUILD SUMMARY ===")
    for k, v in summary["counts"].items():
        print(f"  {k:22s}: {v:,}")
    print(f"  SQLite DB: {db_path} ({db_path.stat().st_size/1e6:.2f} MB)")


if __name__ == "__main__":
    main()
