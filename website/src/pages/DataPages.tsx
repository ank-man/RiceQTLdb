import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts'
import { Download, ExternalLink } from 'lucide-react'
import { dataUrl, fetchCsv, fetchJson } from '../lib/data'
import PgddGeneBadge from '../components/PgddGeneBadge'
import PgddPromo from '../components/PgddPromo'
import { ensemblRiceGeneUrl, PGDD, rapDbGeneUrl } from '../lib/externalLinks'

type Rec = Record<string, string>

function TableBrowser({ title, subtitle, file, cols }: { title: string; subtitle: string; file: string; cols: { k: string; label: string }[] }) {
  const [rows, setRows] = useState<Rec[]>([])
  const [q, setQ] = useState('')
  const [chr, setChr] = useState('ALL')
  const [page, setPage] = useState(0)

  useEffect(() => { fetchCsv(file).then(setRows) }, [file])

  const filtered = useMemo(() => {
    const ql = q.trim().toLowerCase()
    return rows.filter((r) => {
      if (chr !== 'ALL' && r.chromosome && r.chromosome !== chr) return false
      if (!ql) return true
      return Object.values(r).some((v) => (v || '').toLowerCase().includes(ql))
    })
  }, [rows, q, chr])

  const slice = filtered.slice(page * 50, page * 50 + 50)
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-gradient-to-r from-indigo-950 via-slate-900 to-teal-950 p-5 text-white">
        <div>
          <h1 className="text-xl font-bold">{title}</h1>
          <p className="text-xs text-slate-300">{subtitle} ({filtered.length.toLocaleString()} records)</p>
        </div>
        <a href={dataUrl(file)} download className="inline-flex items-center gap-1.5 rounded-lg bg-teal-400 px-3 py-1.5 text-xs font-bold text-slate-950 hover:bg-teal-300">
          <Download className="h-3.5 w-3.5" /> Download CSV
        </a>
      </div>

      <div className="flex flex-wrap gap-2">
        <input value={q} onChange={(e) => { setQ(e.target.value); setPage(0) }} placeholder="Filter records..." className="flex-1 min-w-[220px] rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-900" />
        <select value={chr} onChange={(e) => { setChr(e.target.value); setPage(0) }} className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-900">
          <option value="ALL">All Chr</option>
          {Array.from({ length: 12 }, (_, i) => `Chr${String(i + 1).padStart(2, '0')}`).map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
      </div>

      <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
        <table className="w-full text-xs">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50 text-left dark:border-slate-800 dark:bg-slate-800/60">
              {cols.map((c) => <th key={c.k} className="px-3 py-2 font-semibold">{c.label}</th>)}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {slice.map((r, i) => (
              <tr key={i} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                {cols.map((c) => (
                  <td key={c.k} className="max-w-[260px] truncate px-3 py-2" title={r[c.k]}>
                    {c.k === 'rap_id' && r[c.k] ? (
                      <div className="flex items-center gap-1.5 font-mono">
                        <a href={rapDbGeneUrl(r[c.k])} target="_blank" rel="noreferrer" className="text-teal-700 hover:underline dark:text-teal-400">{r[c.k]}</a>
                        <PgddGeneBadge geneId={r[c.k]} />
                        <a href={ensemblRiceGeneUrl(r[c.k])} target="_blank" rel="noreferrer" className="text-[10px] text-slate-400 hover:text-blue-600">Ens</a>
                        <Link to={`/expression?q=${encodeURIComponent(r[c.k])}`} className="text-[10px] text-rose-600 hover:underline">TPM</Link>
                      </div>
                    ) : (r[c.k] || '—')}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="flex items-center justify-between text-xs text-slate-500">
        <span>Showing {page * 50 + 1}–{Math.min((page + 1) * 50, filtered.length)} of {filtered.length.toLocaleString()}</span>
        <div className="flex gap-2">
          <button disabled={page === 0} onClick={() => setPage((p) => p - 1)} className="rounded-lg border px-3 py-1 disabled:opacity-40">Prev</button>
          <button disabled={(page + 1) * 50 >= filtered.length} onClick={() => setPage((p) => p + 1)} className="rounded-lg border px-3 py-1 disabled:opacity-40">Next</button>
        </div>
      </div>
    </div>
  )
}

export const GwasPage = () => <TableBrowser title="Rice GWAS Atlas (NGDC 2024)" subtitle="Top 20,000 highest-significance browser export of 34,751 deduplicated NGDC GWAS Atlas MTAs" file="gwas.csv" cols={[{ k: 'trait', label: 'Trait' }, { k: 'trait_category', label: 'Category' }, { k: 'chromosome', label: 'Chr' }, { k: 'pos_bp', label: 'Position (bp)' }, { k: 'neg_log10_p', label: '-log10(P)' }, { k: 'pve', label: 'PVE%' }, { k: 'candidate_gene', label: 'Candidate' }, { k: 'reference', label: 'Study' }]} />
export const QtlPage = () => <TableBrowser title="Open-Access Linkage QTLs" subtitle="Extracted from Europe PMC full-text Oryza QTL tables" file="qtl.csv" cols={[{ k: 'locus_name', label: 'QTL' }, { k: 'trait', label: 'Trait' }, { k: 'chromosome', label: 'Chr' }, { k: 'start_bp', label: 'Start (bp)' }, { k: 'end_bp', label: 'End (bp)' }, { k: 'lod', label: 'LOD' }, { k: 'pve', label: 'PVE%' }, { k: 'reference', label: 'Study' }]} />
export const MetaQtlPage = () => <TableBrowser title="Physical Meta-QTLs (Goffinet & Gerber EM)" subtitle="1,442 multi-study physical Meta-QTLs across Chr01–Chr12" file="mqtl.csv" cols={[{ k: 'mqtl_id', label: 'Meta-QTL' }, { k: 'trait', label: 'Trait' }, { k: 'chromosome', label: 'Chr' }, { k: 'position_mb', label: 'Peak (Mb)' }, { k: 'ci_width_mb', label: 'CI (Mb)' }, { k: 'n_studies', label: 'Studies' }, { k: 'confidence', label: 'Confidence' }, { k: 'cloned_genes', label: 'Cloned Genes' }]} />
export const HotspotsPage = () => <TableBrowser title="1 Mb Genomic Hotspots" subtitle="67 multi-study, multi-category Oryza QTL/GWAS hotspots" file="hotspots.csv" cols={[{ k: 'hotspot_id', label: 'Hotspot' }, { k: 'chromosome', label: 'Chr' }, { k: 'start_mb', label: 'Start (Mb)' }, { k: 'end_mb', label: 'End (Mb)' }, { k: 'n_records', label: 'Loci' }, { k: 'n_studies', label: 'Studies' }, { k: 'top_traits', label: 'Top Traits' }, { k: 'cloned_genes', label: 'Cloned Genes' }]} />
export const GenesPage = () => <TableBrowser title="FunRiceGenes Cloned & Characterized Genes" subtitle="4,363 functionally characterized Oryza sativa genes verified on IRGSP-1.0 with RAP-DB, MSU, PGDD & TPM links" file="cloned_genes.csv" cols={[{ k: 'gene_symbol', label: 'Symbol' }, { k: 'rap_id', label: 'RAP-DB & Links' }, { k: 'msu_id', label: 'MSU ID' }, { k: 'chromosome', label: 'Chr' }, { k: 'trait', label: 'Traits / Keywords' }, { k: 'function_summary', label: 'Function' }]} />
export const LiteraturePage = () => <TableBrowser title="Oryza Genus QTL/GWAS Literature Index" subtitle="1,950 Europe PMC publications covering Oryza sativa, O. rufipogon, O. glaberrima & O. nivara" file="literature.csv" cols={[{ k: 'year', label: 'Year' }, { k: 'study_type', label: 'Type' }, { k: 'first_author', label: 'Author' }, { k: 'title', label: 'Title' }, { k: 'journal', label: 'Journal' }, { k: 'pmid', label: 'PMID' }, { k: 'cited_by', label: 'Citations' }]} />

export function StatisticsPage() {
  const [sum, setSum] = useState<{ by_chromosome: Rec[]; by_category: Rec[]; by_year: Rec[] } | null>(null)
  useEffect(() => { fetchJson<{ by_chromosome: Rec[]; by_category: Rec[]; by_year: Rec[] }>('summary.json').then(setSum) }, [])
  return (
    <div className="space-y-6">
      <div className="rounded-2xl bg-gradient-to-r from-indigo-950 via-slate-900 to-teal-950 p-5 text-white">
        <h1 className="text-xl font-bold">RiceQTLdb Database Statistics</h1>
      </div>
      {sum && (
        <div className="grid gap-5 lg:grid-cols-2">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <h2 className="mb-3 text-sm font-bold">Loci by Chromosome (Chr01–Chr12)</h2>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={sum.by_chromosome}><XAxis dataKey="chromosome" tick={{ fontSize: 10 }} /><YAxis tick={{ fontSize: 10 }} /><Tooltip /><Bar dataKey="gwas" fill="#0d9488" /><Bar dataKey="qtl" fill="#f59e0b" /></BarChart>
              </ResponsiveContainer>
            </div>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <h2 className="mb-3 text-sm font-bold">Loci by Trait Category</h2>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={sum.by_category} layout="vertical"><XAxis type="number" tick={{ fontSize: 10 }} /><YAxis type="category" dataKey="category" width={140} tick={{ fontSize: 10 }} /><Tooltip /><Bar dataKey="total" fill="#4f46e5" /></BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export function DownloadsPage() {
  const files = [
    ['gwas.csv', 'GWAS Atlas Browser Export (20,000 highest-significance MTAs)'],
    ['qtl.csv', 'Open-Access Linkage QTL Records'],
    ['mqtl.csv', '1,442 Physical Meta-QTLs (Goffinet & Gerber EM)'],
    ['hotspots.csv', '67 Genomic Hotspots (1 Mb windows)'],
    ['cloned_genes.csv', '4,363 Verified FunRiceGenes Cloned Genes'],
    ['literature.csv', '1,950 Oryza Genus QTL/GWAS Publications'],
    ['pgdd_osat.json', '35,695 Verified PGDD 2.0 (Osat) Locus Links'],
    ['expression/meta.json', 'EBI Expression Atlas E-MTAB-2039 Metadata'],
  ]
  return (
    <div className="space-y-4">
      <div className="rounded-2xl bg-gradient-to-r from-indigo-950 via-slate-900 to-teal-950 p-5 text-white">
        <h1 className="text-xl font-bold">Bulk Downloads (CSV / JSON / SQLite)</h1>
        <p className="text-xs text-slate-300">Full 35,126-locus SQLite database is also built at <code>data/processed/rice_qtl.sqlite</code> (9.83 MB).</p>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        {files.map(([f, d]) => (
          <a key={f} href={dataUrl(f)} download className="flex items-center justify-between rounded-xl border border-slate-200 bg-white p-4 hover:border-teal-400 dark:border-slate-800 dark:bg-slate-900">
            <div><div className="font-mono text-sm font-bold text-teal-700 dark:text-teal-400">{f}</div><div className="text-xs text-slate-500">{d}</div></div>
            <Download className="h-4 w-4 text-slate-400" />
          </a>
        ))}
      </div>
    </div>
  )
}

export function UsefulLinksPage() {
  const links = [
    ['PGDD 2.0 (Plant Genome Duplication Database)', PGDD, 'Collinear synteny & WGD viewer (35,695 verified Osat genes).'],
    ['FunRiceGenes', 'https://funricegenes.github.io/', 'Functionally characterized rice genes database (4,363 integrated here).'],
    ['RAP-DB (Rice Annotation Project)', 'https://rapdb.dna.affrc.go.jp/', 'Authoritative IRGSP-1.0 Nipponbare annotation.'],
    ['NGDC GWAS Atlas (Rice)', 'https://ngdc.cncb.ac.cn/gwas/', 'CNCB-NGDC curated rice GWAS associations (2024 release).'],
    ['EBI Expression Atlas (E-MTAB-2039)', 'https://www.ebi.ac.uk/gxa/experiments/E-MTAB-2039/Results', 'Baseline developmental rice tissue RNA-seq TPM atlas.'],
    ['Ensembl Plants (Oryza sativa)', 'https://plants.ensembl.org/Oryza_sativa/Info/Index', 'IRGSP-1.0 genome browser & comparative genomics.'],
  ]
  return (
    <div className="space-y-5">
      <div className="rounded-2xl bg-gradient-to-r from-indigo-950 via-slate-900 to-teal-950 p-5 text-white">
        <h1 className="text-xl font-bold">Companion Oryza Genomics Resources</h1>
      </div>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {links.map(([name, url, desc]) => (
          <a key={name} href={url} target="_blank" rel="noreferrer" className="rounded-2xl border border-slate-200 bg-white p-4 hover:border-teal-400 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between font-bold text-slate-900 dark:text-white">{name} <ExternalLink className="h-4 w-4 text-teal-500" /></div>
            <p className="mt-1.5 text-xs text-slate-500">{desc}</p>
          </a>
        ))}
      </div>
      <PgddPromo />
    </div>
  )
}
