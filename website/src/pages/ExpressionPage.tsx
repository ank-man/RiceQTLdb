import { useEffect, useMemo, useState } from 'react'
import { useSearchParams, Link } from 'react-router-dom'
import { Flame, Search, ExternalLink, Download } from 'lucide-react'
import { fetchJson } from '../lib/data'
import PgddGeneBadge from '../components/PgddGeneBadge'
import PgddPromo from '../components/PgddPromo'
import { ensemblRiceGeneUrl, rapDbGeneUrl } from '../lib/externalLinks'

interface ExprMeta {
  species: string
  accession: string
  source_url: string
  tissues: { id: string; label: string; full_label: string; group: string }[]
  total_genes: number
  expressed_genes: number
}

type ExprTuple = [string, number, number, string, number, number, number, number[], string]

const EXAMPLES = [
  { label: 'GS3 interval (Chr03:16.5-17.0 Mb)', q: 'Chr03:16.5-17.0 Mb' },
  { label: 'sd1 interval (Chr01:38.2-38.6 Mb)', q: 'Chr01:38.2-38.6 Mb' },
  { label: 'Wx / Waxy locus (Chr06:1.5-2.0 Mb)', q: 'Chr06:1.5-2.0 Mb' },
  { label: 'Cloned gene panel (GS3, sd1, Wx, Ghd7)', q: 'Os03g0407400, Os01g0883800, Os06g0133000, Os07g0261200' },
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

function heatBg(tpm: number): string {
  if (tpm <= 0) return 'rgba(148,163,184,0.12)'
  const logv = Math.min(1, Math.log2(tpm + 1) / 8)
  const r = Math.round(236 - logv * 200)
  const g = Math.round(253 - logv * 155)
  const b = Math.round(245 - logv * 130)
  return `rgb(${r},${g},${b})`
}

export default function ExpressionPage() {
  const [params, setParams] = useSearchParams()
  const qParam = params.get('q') || 'Chr03:16.5-17.0 Mb'
  const [input, setInput] = useState(qParam)
  const [meta, setMeta] = useState<ExprMeta | null>(null)
  const [rows, setRows] = useState<ExprTuple[]>([])
  const [loading, setLoading] = useState(false)
  const [minTpm, setMinTpm] = useState(1)
  const [tissueFilter, setTissueFilter] = useState('ALL')
  const [sortBy, setSortBy] = useState<'max' | 'tau' | 'pos'>('max')

  useEffect(() => {
    fetchJson<ExprMeta>('expression/meta.json').then(setMeta)
  }, [])

  useEffect(() => {
    setInput(qParam)
    let alive = true
    setLoading(true)
    const run = async () => {
      const reg = parseRegion(qParam)
      if (reg) {
        const chrRows = await fetchJson<ExprTuple[]>(`expression/${reg.chr}.json`)
        if (alive) setRows(chrRows.filter((r) => r[2] >= reg.start && r[1] <= reg.end))
      } else {
        const ids = qParam.split(/[\s,;]+/).map((s) => s.trim()).filter(Boolean)
        const chrs = Array.from(new Set(ids.map((id) => {
          const m = id.match(/Os(\d{2})g/i)
          return m ? `Chr${m[1]}` : null
        }).filter(Boolean) as string[]))
        const all: ExprTuple[] = []
        for (const ch of chrs) {
          const chrRows = await fetchJson<ExprTuple[]>(`expression/${ch}.json`)
          const set = new Set(ids.map((x) => x.toLowerCase()))
          for (const r of chrRows) if (set.has(r[0].toLowerCase())) all.push(r)
        }
        if (alive) setRows(all)
      }
    }
    run().finally(() => alive && setLoading(false))
    return () => { alive = false }
  }, [qParam])

  const filtered = useMemo(() => {
    const tIdx = tissueFilter === 'ALL' ? -1 : (meta?.tissues.findIndex((t) => t.id === tissueFilter) ?? -1)
    let list = rows.filter((r) => r[6] >= minTpm && (tIdx === -1 || r[5] === tIdx))
    if (sortBy === 'max') list = [...list].sort((a, b) => b[6] - a[6])
    else if (sortBy === 'tau') list = [...list].sort((a, b) => b[4] - a[4])
    else list = [...list].sort((a, b) => a[1] - b[1])
    return list
  }, [rows, minTpm, tissueFilter, sortBy, meta])

  const exportCsv = () => {
    if (!meta || !filtered.length) return
    const hdr = ['rap_id', 'start_bp', 'end_bp', 'strand', 'tau', 'max_tpm', ...meta.tissues.map((t) => t.label), 'description']
    const lines = [hdr.join(','), ...filtered.map((r) => [r[0], r[1], r[2], r[3], (r[4] / 100).toFixed(2), r[6], ...r[7], `"${(r[8] || '').replace(/"/g, '""')}"`].join(','))]
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob([lines.join('\n')], { type: 'text/csv' }))
    a.download = `RiceQTLdb_expression_${qParam.replace(/[^A-Za-z0-9._-]+/g, '_')}.csv`
    a.click()
  }

  return (
    <div className="space-y-5">
      <div className="rounded-2xl bg-gradient-to-r from-indigo-950 via-slate-900 to-teal-950 p-6 text-white shadow-lg">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-teal-300">
              <Flame className="h-4 w-4" /> Developmental RNA-seq Expression Atlas (EBI {meta?.accession || 'E-MTAB-2039'})
            </div>
            <h1 className="mt-1 text-2xl font-bold">Rice Gene Expression &amp; Candidate Prioritization</h1>
            <p className="mt-1 text-xs text-slate-300">
              Baseline median TPM across {meta?.tissues.length || 9} developmental tissues ({meta?.total_genes.toLocaleString() || '35,627'} IRGSP-1.0 genes;{' '}
              {meta?.expressed_genes.toLocaleString() || '27,142'} expressed &ge;1 TPM) with Yanai &tau; specificity index.
            </p>
          </div>
          {meta && (
            <a href={meta.source_url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 rounded-lg bg-white/10 px-3 py-2 text-xs text-teal-200 hover:bg-white/20">
              EBI {meta.accession} <ExternalLink className="h-3.5 w-3.5" />
            </a>
          )}
        </div>
        <form onSubmit={(e) => { e.preventDefault(); if (input.trim()) setParams({ q: input.trim() }) }} className="mt-4 flex flex-wrap gap-2">
          <div className="relative flex-1 min-w-[240px]">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input value={input} onChange={(e) => setInput(e.target.value)} placeholder="Chr03:16.5-17.0 Mb  or  Os03g0407400, Os01g0883800" className="w-full rounded-xl bg-white py-2.5 pl-9 pr-3 text-sm text-slate-900" />
          </div>
          <button type="submit" className="rounded-xl bg-teal-400 px-5 py-2.5 text-sm font-bold text-slate-950 hover:bg-teal-300">Show Expression</button>
        </form>
        <div className="mt-3 flex flex-wrap gap-2">
          {EXAMPLES.map((ex) => (
            <button key={ex.q} onClick={() => setParams({ q: ex.q })} className="rounded-full bg-white/10 px-3 py-1 text-xs text-slate-100 hover:bg-white/20">{ex.label}</button>
          ))}
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-3.5 text-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center gap-3">
          <label className="flex items-center gap-1.5 font-medium">
            Min TPM:
            <select value={minTpm} onChange={(e) => setMinTpm(Number(e.target.value))} className="rounded-lg border border-slate-300 bg-white px-2 py-1 dark:border-slate-700 dark:bg-slate-800">
              <option value={0}>All</option><option value={1}>&ge;1</option><option value={5}>&ge;5</option><option value={20}>&ge;20</option>
            </select>
          </label>
          <label className="flex items-center gap-1.5 font-medium">
            Peak tissue:
            <select value={tissueFilter} onChange={(e) => setTissueFilter(e.target.value)} className="rounded-lg border border-slate-300 bg-white px-2 py-1 dark:border-slate-700 dark:bg-slate-800">
              <option value="ALL">All tissues</option>
              {meta?.tissues.map((t) => <option key={t.id} value={t.id}>{t.label}</option>)}
            </select>
          </label>
          <label className="flex items-center gap-1.5 font-medium">
            Sort:
            <select value={sortBy} onChange={(e) => setSortBy(e.target.value as 'max' | 'tau' | 'pos')} className="rounded-lg border border-slate-300 bg-white px-2 py-1 dark:border-slate-700 dark:bg-slate-800">
              <option value="max">Max TPM</option><option value="tau">Specificity &tau;</option><option value="pos">Position</option>
            </select>
          </label>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-slate-500">{filtered.length} genes</span>
          <button onClick={exportCsv} className="inline-flex items-center gap-1 rounded-lg bg-teal-600 px-3 py-1.5 font-semibold text-white hover:bg-teal-700">
            <Download className="h-3.5 w-3.5" /> CSV
          </button>
        </div>
      </div>

      {loading ? (
        <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900">Loading EBI E-MTAB-2039 TPM matrix...</div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <table className="w-full border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-800/60">
                <th className="sticky left-0 z-10 bg-slate-50 px-3 py-2 text-left font-semibold dark:bg-slate-800">RAP-DB Gene</th>
                <th className="px-2 py-2 text-right font-semibold">Max TPM</th>
                <th className="px-2 py-2 text-right font-semibold">&tau;</th>
                {meta?.tissues.map((t) => (
                  <th key={t.id} className="px-2 py-2 text-center font-medium">
                    <div className="text-[10px] text-slate-400">{t.group}</div>
                    <div className="whitespace-nowrap">{t.label}</div>
                  </th>
                ))}
                <th className="px-3 py-2 text-left font-semibold">Description</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {filtered.slice(0, 120).map((r) => (
                <tr key={r[0]}>
                  <td className="sticky left-0 z-10 bg-white px-3 py-2 dark:bg-slate-900">
                    <div className="flex items-center gap-1.5 whitespace-nowrap">
                      <Link to={`/search?q=${encodeURIComponent(r[0])}`} className="font-mono font-semibold text-teal-700 hover:underline dark:text-teal-400">{r[0]}</Link>
                      <PgddGeneBadge geneId={r[0]} />
                      <a href={rapDbGeneUrl(r[0])} target="_blank" rel="noreferrer" className="text-[10px] text-slate-400 hover:text-teal-600">RAP</a>
                      <a href={ensemblRiceGeneUrl(r[0])} target="_blank" rel="noreferrer" className="text-[10px] text-slate-400 hover:text-blue-600">Ens</a>
                    </div>
                    <div className="text-[10px] text-slate-400">{(r[1] / 1e6).toFixed(3)}–{(r[2] / 1e6).toFixed(3)} Mb</div>
                  </td>
                  <td className="px-2 py-2 text-right font-mono font-semibold">{r[6]}</td>
                  <td className="px-2 py-2 text-right font-mono text-slate-500">{(r[4] / 100).toFixed(2)}</td>
                  {r[7].map((v, i) => (
                    <td key={i} style={{ backgroundColor: heatBg(v) }} className={`px-2 py-2 text-center font-mono text-[11px] ${v > 35 ? 'font-bold text-white' : 'text-slate-800'}`}>
                      {v > 0 ? v : '·'}
                    </td>
                  ))}
                  <td className="max-w-[260px] truncate px-3 py-2 text-slate-600 dark:text-slate-300" title={r[8]}>{r[8] || '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <PgddPromo />
    </div>
  )
}
