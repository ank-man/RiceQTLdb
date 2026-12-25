import { useEffect, useMemo, useState } from 'react'
import { useSearchParams, Link } from 'react-router-dom'
import { Search, Download, Filter, Flame } from 'lucide-react'
import { fetchCsv, fetchJson } from '../lib/data'
import PgddGeneBadge from '../components/PgddGeneBadge'
import PgddPromo from '../components/PgddPromo'
import { ensemblRiceGeneUrl, rapDbGeneUrl } from '../lib/externalLinks'

type Rec = Record<string, string>
type GeneTuple = [string, number, number, string, string, string, string]

const CHRS = ['ALL', 'Chr01', 'Chr02', 'Chr03', 'Chr04', 'Chr05', 'Chr06', 'Chr07', 'Chr08', 'Chr09', 'Chr10', 'Chr11', 'Chr12']
const CATS = [
  'ALL', 'Grain & Panicle Yield', 'Grain Quality & Nutrition', 'Plant Architecture & Height',
  'Heading & Maturity', 'Biotic Stress Resistance', 'Abiotic Stress Tolerance',
  'Leaf & Photosynthesis', 'Root & Nutrient Efficiency', 'Seed & Domestication Traits', 'Agronomic & Physiological',
]

function parseRegion(q: string): { chr: string; start: number; end: number } | null {
  const m = q.trim().match(/^(?:chr|os)?0?(\d{1,2})\s*[:\s]\s*([\d.]+)\s*[-–..]\s*([\d.]+)\s*(mb|kb|bp)?$/i)
  if (!m) return null
  const c = parseInt(m[1], 10)
  if (c < 1 || c > 12) return null
  const a = parseFloat(m[2]), b = parseFloat(m[3])
  const u = (m[4] || (b < 100 ? 'mb' : 'bp')).toLowerCase()
  const mult = u === 'mb' ? 1e6 : u === 'kb' ? 1e3 : 1
  return { chr: `Chr${String(c).padStart(2, '0')}`, start: Math.min(a, b) * mult, end: Math.max(a, b) * mult }
}

export default function SearchPage() {
  const [params, setParams] = useSearchParams()
  const qParam = params.get('q') || ''
  const [input, setInput] = useState(qParam)
  const [chrF, setChrF] = useState('ALL')
  const [catF, setCatF] = useState('ALL')
  const [typeF, setTypeF] = useState('ALL')
  const [minLogP, setMinLogP] = useState(0)
  const [minPve, setMinPve] = useState(0)
  const [onlyCloned, setOnlyCloned] = useState(false)

  const [qtl, setQtl] = useState<Rec[]>([])
  const [gwas, setGwas] = useState<Rec[]>([])
  const [mqtl, setMqtl] = useState<Rec[]>([])
  const [genes, setGenes] = useState<Rec[]>([])
  const [refGenes, setRefGenes] = useState<GeneTuple[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    Promise.all([
      fetchCsv('qtl.csv'),
      fetchCsv('gwas.csv'),
      fetchCsv('mqtl.csv'),
      fetchCsv('cloned_genes.csv'),
    ]).then(([q, g, m, cg]) => {
      setQtl(q); setGwas(g); setMqtl(m); setGenes(cg); setLoading(false)
    })
  }, [])

  const region = useMemo(() => parseRegion(qParam), [qParam])

  useEffect(() => {
    setInput(qParam)
    if (!region) { setRefGenes([]); return }
    fetchJson<GeneTuple[]>(`genes/${region.chr}.json`)
      .then((all) => setRefGenes(all.filter((g) => g[2] >= region.start && g[1] <= region.end)))
      .catch(() => setRefGenes([]))
  }, [qParam, region])

  const lociHits = useMemo(() => {
    const all = typeF === 'QTL' ? qtl : typeF === 'GWAS' ? gwas : [...qtl, ...gwas]
    const ql = qParam.trim().toLowerCase()
    return all.filter((r) => {
      if (chrF !== 'ALL' && r.chromosome !== chrF) return false
      if (catF !== 'ALL' && r.trait_category !== catF) return false
      if (minLogP > 0 && (parseFloat(r.neg_log10_p || '0') || 0) < minLogP) return false
      if (minPve > 0 && (parseFloat(r.pve || '0') || 0) < minPve) return false
      if (onlyCloned && !r.candidate_gene) return false
      if (region) {
        if (r.chromosome !== region.chr) return false
        const s = parseInt(r.start_bp || r.pos_bp || '0', 10)
        const e = parseInt(r.end_bp || r.pos_bp || '0', 10)
        return e >= region.start && s <= region.end
      }
      if (!ql) return true
      return (
        (r.trait || '').toLowerCase().includes(ql) ||
        (r.locus_name || '').toLowerCase().includes(ql) ||
        (r.candidate_gene || '').toLowerCase().includes(ql) ||
        (r.reference || '').toLowerCase().includes(ql) ||
        (r.chromosome || '').toLowerCase() === ql
      )
    })
  }, [qtl, gwas, qParam, region, chrF, catF, typeF, minLogP, minPve, onlyCloned])

  const geneHits = useMemo(() => {
    const ql = qParam.trim().toLowerCase()
    return genes.filter((g) => {
      if (chrF !== 'ALL' && g.chromosome !== chrF) return false
      if (catF !== 'ALL' && g.trait_category !== catF) return false
      if (region) {
        if (g.chromosome !== region.chr) return false
        return parseInt(g.end_bp, 10) >= region.start && parseInt(g.start_bp, 10) <= region.end
      }
      if (!ql) return false
      return (
        (g.gene_symbol || '').toLowerCase().includes(ql) ||
        (g.aliases || '').toLowerCase().includes(ql) ||
        (g.rap_id || '').toLowerCase().includes(ql) ||
        (g.msu_id || '').toLowerCase().includes(ql) ||
        (g.trait || '').toLowerCase().includes(ql)
      )
    })
  }, [genes, qParam, region, chrF, catF])

  const mqtlHits = useMemo(() => {
    const ql = qParam.trim().toLowerCase()
    return mqtl.filter((m) => {
      if (chrF !== 'ALL' && m.chromosome !== chrF) return false
      if (catF !== 'ALL' && m.category !== catF) return false
      if (region) {
        if (m.chromosome !== region.chr) return false
        return parseFloat(m.ci_end_mb) * 1e6 >= region.start && parseFloat(m.ci_start_mb) * 1e6 <= region.end
      }
      if (!ql) return true
      return (
        (m.trait || '').toLowerCase().includes(ql) ||
        (m.mqtl_id || '').toLowerCase().includes(ql) ||
        (m.cloned_genes || '').toLowerCase().includes(ql)
      )
    })
  }, [mqtl, qParam, region, chrF, catF])

  const exportCsv = () => {
    if (!lociHits.length) return
    const cols = ['id', 'record_type', 'trait', 'trait_category', 'locus_name', 'chromosome', 'start_bp', 'end_bp', 'neg_log10_p', 'lod', 'pve', 'candidate_gene', 'reference', 'source']
    const lines = [cols.join(','), ...lociHits.slice(0, 5000).map((r) => cols.map((c) => `"${(r[c] || '').replace(/"/g, '""')}"`).join(','))]
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob([lines.join('\n')], { type: 'text/csv' }))
    a.download = `RiceQTLdb_search_${(qParam || 'filtered').replace(/[^A-Za-z0-9._-]+/g, '_')}.csv`
    a.click()
  }

  return (
    <div className="space-y-5">
      <div className="rounded-2xl bg-gradient-to-r from-slate-900 via-indigo-950 to-teal-950 p-6 text-white shadow-lg">
        <h1 className="text-xl font-bold">Multi-Facet Oryza Region, Gene &amp; Trait Search</h1>
        <p className="mt-1 text-xs text-slate-300">
          Query physical intervals (<code className="text-teal-300">Chr03:16.5-17.0 Mb</code>), RAP-DB (<code className="text-teal-300">Os03g0407400</code>), MSU (<code className="text-teal-300">LOC_Os03g29350</code>), gene symbols (<code className="text-teal-300">GS3</code>, <code className="text-teal-300">sd1</code>), or traits with multi-facet filtering.
        </p>
        <form onSubmit={(e) => { e.preventDefault(); setParams(input.trim() ? { q: input.trim() } : {}) }} className="mt-4 flex flex-wrap gap-2">
          <div className="relative flex-1 min-w-[240px]">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input value={input} onChange={(e) => setInput(e.target.value)} placeholder="Chr03:16.5-17.0 Mb  |  Os03g0407400  |  GS3  |  Amylose content" className="w-full rounded-xl bg-white py-2.5 pl-9 pr-3 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-400" />
          </div>
          <button type="submit" className="rounded-xl bg-teal-400 px-5 py-2.5 text-sm font-bold text-slate-950 hover:bg-teal-300">Search</button>
          {region && (
            <Link to={`/expression?q=${encodeURIComponent(qParam)}`} className="inline-flex items-center gap-1.5 rounded-xl bg-amber-400 px-4 py-2.5 text-xs font-bold text-slate-950 hover:bg-amber-300">
              <Flame className="h-4 w-4" /> View RNA-seq Expression
            </Link>
          )}
        </form>
      </div>

      {/* Multi-Facet Filter Bar */}
      <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
        <div className="mb-2 flex items-center justify-between">
          <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-500">
            <Filter className="h-3.5 w-3.5" /> Multi-Facet Filters
          </div>
          <button onClick={exportCsv} className="inline-flex items-center gap-1 rounded-lg bg-teal-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-teal-700">
            <Download className="h-3.5 w-3.5" /> Export {lociHits.length.toLocaleString()} Loci CSV
          </button>
        </div>
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6 text-xs">
          <select value={chrF} onChange={(e) => setChrF(e.target.value)} className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 dark:border-slate-700 dark:bg-slate-800">
            {CHRS.map((c) => <option key={c} value={c}>{c === 'ALL' ? 'All Chromosomes' : c}</option>)}
          </select>
          <select value={catF} onChange={(e) => setCatF(e.target.value)} className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 dark:border-slate-700 dark:bg-slate-800">
            {CATS.map((c) => <option key={c} value={c}>{c === 'ALL' ? 'All Trait Categories' : c}</option>)}
          </select>
          <select value={typeF} onChange={(e) => setTypeF(e.target.value)} className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 dark:border-slate-700 dark:bg-slate-800">
            <option value="ALL">QTL + GWAS</option>
            <option value="GWAS">GWAS Only</option>
            <option value="QTL">Linkage QTL Only</option>
          </select>
          <select value={minLogP} onChange={(e) => setMinLogP(Number(e.target.value))} className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 dark:border-slate-700 dark:bg-slate-800">
            <option value={0}>Any -log10(P)</option>
            <option value={5}>-log10(P) &ge; 5</option>
            <option value={8}>-log10(P) &ge; 8</option>
            <option value={12}>-log10(P) &ge; 12</option>
          </select>
          <select value={minPve} onChange={(e) => setMinPve(Number(e.target.value))} className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 dark:border-slate-700 dark:bg-slate-800">
            <option value={0}>Any PVE %</option>
            <option value={5}>PVE &ge; 5%</option>
            <option value={10}>PVE &ge; 10%</option>
            <option value={20}>PVE &ge; 20%</option>
          </select>
          <label className="flex items-center gap-2 rounded-lg border border-slate-300 px-2.5 py-1.5 dark:border-slate-700">
            <input type="checkbox" checked={onlyCloned} onChange={(e) => setOnlyCloned(e.target.checked)} />
            <span>Has candidate gene</span>
          </label>
        </div>
      </div>

      {/* Summary Badges */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-900">
          <div className="text-xl font-bold text-teal-600">{lociHits.length.toLocaleString()}</div>
          <div className="text-xs text-slate-500">Matching QTL / GWAS Loci</div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-900">
          <div className="text-xl font-bold text-indigo-600">{mqtlHits.length.toLocaleString()}</div>
          <div className="text-xs text-slate-500">Matching Meta-QTLs</div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-900">
          <div className="text-xl font-bold text-amber-600">{geneHits.length.toLocaleString()}</div>
          <div className="text-xs text-slate-500">FunRiceGenes Cloned Genes</div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-900">
          <div className="text-xl font-bold text-rose-600">{refGenes.length.toLocaleString()}</div>
          <div className="text-xs text-slate-500">IRGSP-1.0 Interval Genes</div>
        </div>
      </div>

      {loading ? (
        <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900">Loading RiceQTLdb index...</div>
      ) : (
        <>
          {geneHits.length > 0 && (
            <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
              <h2 className="mb-2 text-sm font-bold">FunRiceGenes Cloned Genes ({geneHits.length})</h2>
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-left text-slate-500 dark:border-slate-700">
                    <th className="py-2 pr-3">Symbol</th>
                    <th className="py-2 pr-3">RAP-DB &amp; Links</th>
                    <th className="py-2 pr-3">MSU ID</th>
                    <th className="py-2 pr-3">Chr:Mb</th>
                    <th className="py-2 pr-3">Traits</th>
                    <th className="py-2">Expression</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {geneHits.slice(0, 40).map((g) => (
                    <tr key={g.rap_id}>
                      <td className="py-2 pr-3 font-bold text-amber-700 dark:text-amber-400">{g.gene_symbol}</td>
                      <td className="py-2 pr-3 font-mono">
                        <div className="flex items-center gap-1.5">
                          <a href={rapDbGeneUrl(g.rap_id)} target="_blank" rel="noreferrer" className="text-teal-700 hover:underline dark:text-teal-400">{g.rap_id}</a>
                          <PgddGeneBadge geneId={g.rap_id} />
                          <a href={ensemblRiceGeneUrl(g.rap_id)} target="_blank" rel="noreferrer" className="text-[10px] text-slate-400 hover:text-blue-600">Ens</a>
                        </div>
                      </td>
                      <td className="py-2 pr-3 font-mono text-slate-500">{g.msu_id || '—'}</td>
                      <td className="py-2 pr-3 font-mono">{g.chromosome}:{(parseInt(g.start_bp, 10) / 1e6).toFixed(2)} Mb</td>
                      <td className="py-2 pr-3">{g.trait}</td>
                      <td className="py-2">
                        <Link to={`/expression?q=${encodeURIComponent(g.rap_id)}`} className="rounded bg-rose-100 px-2 py-0.5 text-[10px] font-semibold text-rose-700 hover:bg-rose-200 dark:bg-rose-900/40 dark:text-rose-300">
                          TPM
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
            <h2 className="mb-2 text-sm font-bold">Matching Loci (showing top {Math.min(100, lociHits.length)} of {lociHits.length.toLocaleString()})</h2>
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-left text-slate-500 dark:border-slate-700">
                  <th className="py-2 pr-3">Type</th>
                  <th className="py-2 pr-3">Trait</th>
                  <th className="py-2 pr-3">Chr:Mb</th>
                  <th className="py-2 pr-3">-log10(P) / LOD</th>
                  <th className="py-2 pr-3">PVE%</th>
                  <th className="py-2 pr-3">Candidate Gene</th>
                  <th className="py-2">Reference</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {lociHits.slice(0, 100).map((r) => (
                  <tr key={r.id}>
                    <td className="py-1.5 pr-3">
                      <span className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${r.record_type === 'QTL' ? 'bg-amber-100 text-amber-800' : 'bg-teal-100 text-teal-800'}`}>
                        {r.record_type}
                      </span>
                    </td>
                    <td className="py-1.5 pr-3 font-medium">{r.trait}</td>
                    <td className="py-1.5 pr-3 font-mono">{r.chromosome}:{(parseInt(r.pos_bp || r.start_bp || '0', 10) / 1e6).toFixed(2)} Mb</td>
                    <td className="py-1.5 pr-3 font-mono">{r.neg_log10_p || r.lod || '—'}</td>
                    <td className="py-1.5 pr-3 font-mono">{r.pve || '—'}</td>
                    <td className="py-1.5 pr-3 font-mono text-indigo-700 dark:text-indigo-400">{r.candidate_gene || '—'}</td>
                    <td className="py-1.5 text-slate-500">{r.reference}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      <PgddPromo />
    </div>
  )
}
