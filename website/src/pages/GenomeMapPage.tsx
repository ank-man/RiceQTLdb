import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { fetchCsv, fetchJson } from '../lib/data'
import PgddPromo from '../components/PgddPromo'

type Rec = Record<string, string>
interface Summary { by_chromosome: { chromosome: string; length_mb: number; qtl: number; gwas: number; mqtl: number; hotspots: number; cloned_genes: number }[] }

export default function GenomeMapPage() {
  const [sum, setSum] = useState<Summary | null>(null)
  const [wins, setWins] = useState<Rec[]>([])

  useEffect(() => {
    Promise.all([fetchJson<Summary>('summary.json'), fetchCsv('windows.csv')]).then(([s, w]) => {
      setSum(s); setWins(w)
    })
  }, [])

  const maxLen = Math.max(1, ...(sum?.by_chromosome.map((c) => c.length_mb) || [44]))
  const maxRec = Math.max(1, ...wins.map((w) => parseInt(w.n_records || '0', 10)))

  return (
    <div className="space-y-5">
      <div className="rounded-2xl bg-gradient-to-r from-indigo-950 via-slate-900 to-teal-950 p-5 text-white">
        <h1 className="text-xl font-bold">12-Chromosome IRGSP-1.0 Ideogram &amp; Density Map</h1>
        <p className="text-xs text-slate-300">Click any 1 Mb genomic bin to inspect overlapping QTLs, GWAS MTAs, FunRiceGenes &amp; EBI RNA-seq expression.</p>
      </div>

      <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
        {sum?.by_chromosome.map((c) => {
          const cWins = wins.filter((w) => w.chromosome === c.chromosome)
          const pct = (c.length_mb / maxLen) * 100
          return (
            <div key={c.chromosome} className="space-y-1">
              <div className="flex items-center justify-between text-xs">
                <span className="font-mono font-bold">{c.chromosome} <span className="font-normal text-slate-400">({c.length_mb} Mb)</span></span>
                <span className="text-slate-500">{c.gwas.toLocaleString()} GWAS &middot; {c.qtl} QTL &middot; {c.mqtl} Meta-QTL &middot; {c.cloned_genes} cloned genes</span>
              </div>
              <div className="flex h-6 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800" style={{ width: `${pct}%` }}>
                {cWins.map((w, i) => {
                  const n = parseInt(w.n_records || '0', 10)
                  const ratio = n / maxRec
                  const bg = w.hotspot_id ? '#e11d48' : ratio > 0.5 ? '#4f46e5' : ratio > 0.15 ? '#0d9488' : '#99f6e4'
                  return (
                    <Link
                      key={i}
                      to={`/search?q=${encodeURIComponent(`${c.chromosome}:${w.start_mb}-${w.end_mb} Mb`)}`}
                      style={{ flex: 1, backgroundColor: n ? bg : 'transparent' }}
                      title={`${c.chromosome}:${w.start_mb}-${w.end_mb} Mb — ${n} loci (${w.n_studies} studies)${w.hotspot_id ? ' [HOTSPOT]' : ''}`}
                    />
                  )
                })}
              </div>
            </div>
          )
        })}
      </div>

      <PgddPromo />
    </div>
  )
}
