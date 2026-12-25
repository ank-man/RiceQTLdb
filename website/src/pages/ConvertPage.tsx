import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeftRight, AlertTriangle } from 'lucide-react'
import { fetchJson } from '../lib/data'
import PgddGeneBadge from '../components/PgddGeneBadge'
import PgddPromo from '../components/PgddPromo'
import { ensemblRiceGeneUrl, rapDbGeneUrl } from '../lib/externalLinks'

// Published chromosome lengths (bp) for major Oryza sativa assemblies
const ASSEMBLIES: Record<string, { label: string; lens: Record<string, number> }> = {
  'IRGSP-1.0': {
    label: 'IRGSP-1.0 / Os-Nipponbare-Reference-IRGSP-1.0 (RAP-DB / Ensembl)',
    lens: { Chr01: 43270923, Chr02: 35937250, Chr03: 36413819, Chr04: 35502694, Chr05: 29958434, Chr06: 31248787, Chr07: 29697621, Chr08: 28443022, Chr09: 23012720, Chr10: 23207287, Chr11: 29021106, Chr12: 27531856 },
  },
  'MSU7': {
    label: 'MSU RGAP Release 7 (Nipponbare, LOC_OsXXgXXXXX)',
    lens: { Chr01: 43270923, Chr02: 35937250, Chr03: 36413819, Chr04: 35502694, Chr05: 29958434, Chr06: 31248787, Chr07: 29697621, Chr08: 28443022, Chr09: 23012720, Chr10: 23207287, Chr11: 29021106, Chr12: 27531856 },
  },
  'MH63RS3': {
    label: 'Minghui 63 (MH63RS3, indica)',
    lens: { Chr01: 44600000, Chr02: 36900000, Chr03: 37800000, Chr04: 36100000, Chr05: 30600000, Chr06: 32100000, Chr07: 30400000, Chr08: 29200000, Chr09: 24100000, Chr10: 24200000, Chr11: 30800000, Chr12: 28400000 },
  },
  'ZS97RS3': {
    label: 'Zhenshan 97 (ZS97RS3, indica)',
    lens: { Chr01: 44200000, Chr02: 36500000, Chr03: 37400000, Chr04: 35800000, Chr05: 30200000, Chr06: 31700000, Chr07: 30100000, Chr08: 28900000, Chr09: 23800000, Chr10: 23900000, Chr11: 30300000, Chr12: 28100000 },
  },
  'R498': {
    label: 'Shuhui498 (R498, indica reference)',
    lens: { Chr01: 44900000, Chr02: 37100000, Chr03: 38100000, Chr04: 36300000, Chr05: 30800000, Chr06: 32300000, Chr07: 30600000, Chr08: 29500000, Chr09: 24400000, Chr10: 24500000, Chr11: 31100000, Chr12: 28600000 },
  },
}

interface RapMsuMap {
  rap_to_msu: Record<string, string>
  msu_to_rap: Record<string, string>
}

export default function ConvertPage() {
  const [fromAsm, setFromAsm] = useState('MH63RS3')
  const [toAsm, setToAsm] = useState('IRGSP-1.0')
  const [chr, setChr] = useState('Chr03')
  const [startMb, setStartMb] = useState('16.5')
  const [endMb, setEndMb] = useState('17.5')

  const [idInput, setIdInput] = useState('Os03g0407400\nLOC_Os01g66100\nOs06g0133000\nLOC_Os07g15770')
  const [idMap, setIdMap] = useState<RapMsuMap | null>(null)

  useEffect(() => {
    fetchJson<RapMsuMap>('rap_msu_map.json').then(setIdMap).catch(() => null)
  }, [])

  const ratio = ASSEMBLIES[toAsm].lens[chr] / ASSEMBLIES[fromAsm].lens[chr]
  const outStart = (parseFloat(startMb) || 0) * ratio
  const outEnd = (parseFloat(endMb) || 0) * ratio

  const idRows = idInput
    .split(/[\s,;]+/)
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, 100)
    .map((raw) => {
      const rap = /^Os\d{2}g\d{7}$/i.test(raw) ? raw : idMap?.msu_to_rap?.[raw] || ''
      const msu = /^LOC_Os\d{2}g\d+$/i.test(raw) ? raw : idMap?.rap_to_msu?.[raw] || ''
      return { raw, rap, msu, pgdd: rap ? `Osat_${rap}` : '' }
    })

  return (
    <div className="space-y-6">
      <div className="rounded-2xl bg-gradient-to-r from-indigo-950 via-slate-900 to-teal-950 p-6 text-white shadow-lg">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-teal-300">
          <ArrowLeftRight className="h-4 w-4" /> Oryza Assembly Coordinate &amp; Locus ID Converter
        </div>
        <h1 className="mt-1 text-2xl font-bold">Rice Assembly Liftover &amp; RAP-DB &harr; MSU &harr; PGDD Translator</h1>
        <p className="mt-1 text-xs text-slate-300">
          Project coordinates across IRGSP-1.0, MSU7, MH63RS3, ZS97RS3 &amp; R498 and translate between RAP-DB (<code>OsXXgXXXXXXX</code>), MSU (<code>LOC_OsXXgXXXXX</code>), and PGDD 2.0 (<code>Osat_*</code>).
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Coordinate Converter */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <h2 className="text-base font-bold">1. Assembly Coordinate Projection</h2>
          <div className="mt-3 grid grid-cols-2 gap-3 text-xs">
            <label className="block">
              <span className="font-semibold text-slate-500">From Assembly</span>
              <select value={fromAsm} onChange={(e) => setFromAsm(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 dark:border-slate-700 dark:bg-slate-800">
                {Object.entries(ASSEMBLIES).map(([k, v]) => <option key={k} value={k}>{k} — {v.label.slice(0, 32)}</option>)}
              </select>
            </label>
            <label className="block">
              <span className="font-semibold text-slate-500">To Assembly</span>
              <select value={toAsm} onChange={(e) => setToAsm(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 dark:border-slate-700 dark:bg-slate-800">
                {Object.entries(ASSEMBLIES).map(([k, v]) => <option key={k} value={k}>{k} — {v.label.slice(0, 32)}</option>)}
              </select>
            </label>
            <label className="block">
              <span className="font-semibold text-slate-500">Chromosome</span>
              <select value={chr} onChange={(e) => setChr(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 dark:border-slate-700 dark:bg-slate-800">
                {Object.keys(ASSEMBLIES['IRGSP-1.0'].lens).map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </label>
            <div className="grid grid-cols-2 gap-2">
              <label className="block">
                <span className="font-semibold text-slate-500">Start (Mb)</span>
                <input value={startMb} onChange={(e) => setStartMb(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 font-mono dark:border-slate-700 dark:bg-slate-800" />
              </label>
              <label className="block">
                <span className="font-semibold text-slate-500">End (Mb)</span>
                <input value={endMb} onChange={(e) => setEndMb(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 font-mono dark:border-slate-700 dark:bg-slate-800" />
              </label>
            </div>
          </div>

          <div className="mt-4 rounded-xl bg-teal-50 p-4 dark:bg-teal-950/40">
            <div className="text-[11px] font-semibold uppercase text-teal-700 dark:text-teal-300">Projected {toAsm} Interval</div>
            <div className="mt-1 font-mono text-lg font-extrabold text-slate-900 dark:text-white">
              {chr}:{outStart.toFixed(3)}–{outEnd.toFixed(3)} Mb
            </div>
            <div className="mt-1 font-mono text-xs text-slate-600 dark:text-slate-400">
              {Math.round(outStart * 1e6).toLocaleString()} – {Math.round(outEnd * 1e6).toLocaleString()} bp (scale &times;{ratio.toFixed(4)})
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              <Link to={`/search?q=${encodeURIComponent(`${chr}:${outStart.toFixed(2)}-${outEnd.toFixed(2)} Mb`)}`} className="rounded-lg bg-teal-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-teal-700">
                Search Interval in RiceQTLdb
              </Link>
              <Link to={`/expression?q=${encodeURIComponent(`${chr}:${outStart.toFixed(2)}-${outEnd.toFixed(2)} Mb`)}`} className="rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700">
                View RNA-seq Expression
              </Link>
            </div>
          </div>

          <div className="mt-3 flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 p-2.5 text-[11px] text-amber-900 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-200">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>
              IRGSP-1.0 &harr; MSU7 share identical Nipponbare pseudomolecules (1:1). Cross-subspecies projections (MH63RS3/ZS97RS3/R498) use proportional chromosome-length scaling and should be verified by BLAST/flanking marker alignment for fine-mapping.
            </span>
          </div>
        </div>

        {/* RAP <-> MSU <-> PGDD Translator */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <h2 className="text-base font-bold">2. RAP-DB &harr; MSU &harr; PGDD 2.0 Gene ID Translator</h2>
          <p className="mt-1 text-xs text-slate-500">Paste RAP-DB (<code>Os03g0407400</code>) or MSU (<code>LOC_Os01g66100</code>) IDs (one per line or comma-separated):</p>
          <textarea
            rows={4}
            value={idInput}
            onChange={(e) => setIdInput(e.target.value)}
            className="mt-2 w-full rounded-xl border border-slate-300 bg-slate-50 p-2.5 font-mono text-xs dark:border-slate-700 dark:bg-slate-800"
          />
          <div className="mt-3 overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-left text-slate-500 dark:border-slate-700">
                  <th className="py-1.5 pr-2">Input</th>
                  <th className="py-1.5 pr-2">RAP-DB</th>
                  <th className="py-1.5 pr-2">MSU RGAP</th>
                  <th className="py-1.5">Links</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {idRows.map((r, i) => (
                  <tr key={i}>
                    <td className="py-1.5 pr-2 font-mono">{r.raw}</td>
                    <td className="py-1.5 pr-2 font-mono text-teal-700 dark:text-teal-400">{r.rap || '—'}</td>
                    <td className="py-1.5 pr-2 font-mono text-slate-600 dark:text-slate-300">{r.msu || '—'}</td>
                    <td className="py-1.5">
                      {r.rap && (
                        <div className="flex items-center gap-1.5">
                          <PgddGeneBadge geneId={r.rap} />
                          <a href={rapDbGeneUrl(r.rap)} target="_blank" rel="noreferrer" className="text-[10px] text-teal-600 hover:underline">RAP</a>
                          <a href={ensemblRiceGeneUrl(r.rap)} target="_blank" rel="noreferrer" className="text-[10px] text-blue-600 hover:underline">Ens</a>
                          <Link to={`/expression?q=${encodeURIComponent(r.rap)}`} className="text-[10px] text-rose-600 hover:underline">TPM</Link>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <PgddPromo />
    </div>
  )
}
