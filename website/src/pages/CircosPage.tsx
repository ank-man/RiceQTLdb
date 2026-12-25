import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Disc } from 'lucide-react'
import { fetchCsv, fetchJson } from '../lib/data'
import PgddPromo from '../components/PgddPromo'

type Rec = Record<string, string>
interface Summary { chr_lengths: Record<string, number>; chromosomes: string[] }

const PALETTE = ['#0d9488', '#0284c7', '#4f46e5', '#7c3aed', '#db2777', '#e11d48', '#d97706', '#65a30d', '#059669', '#0891b2', '#2563eb', '#9333ea']

function polar(cx: number, cy: number, r: number, a: number) {
  return { x: cx + r * Math.cos(a), y: cy + r * Math.sin(a) }
}
function arcPath(cx: number, cy: number, rO: number, rI: number, a0: number, a1: number) {
  const large = a1 - a0 > Math.PI ? 1 : 0
  const p0 = polar(cx, cy, rO, a0), p1 = polar(cx, cy, rO, a1)
  const p2 = polar(cx, cy, rI, a1), p3 = polar(cx, cy, rI, a0)
  return `M${p0.x},${p0.y} A${rO},${rO} 0 ${large} 1 ${p1.x},${p1.y} L${p2.x},${p2.y} A${rI},${rI} 0 ${large} 0 ${p3.x},${p3.y} Z`
}

export default function CircosPage() {
  const navigate = useNavigate()
  const [sum, setSum] = useState<Summary | null>(null)
  const [wins, setWins] = useState<Rec[]>([])
  const [mqtls, setMqtls] = useState<Rec[]>([])
  const [showGwas, setShowGwas] = useState(true)
  const [showQtl, setShowQtl] = useState(true)
  const [showMqtl, setShowMqtl] = useState(true)
  const [showChords, setShowChords] = useState(true)
  const [hover, setHover] = useState<string>('Click any chromosome arc or hotspot to search that region')

  useEffect(() => {
    Promise.all([fetchJson<Summary>('summary.json'), fetchCsv('windows.csv'), fetchCsv('mqtl.csv')]).then(([s, w, m]) => {
      setSum(s); setWins(w); setMqtls(m)
    })
  }, [])

  const layout = useMemo(() => {
    if (!sum) return null
    const chrs = sum.chromosomes
    const totalBp = chrs.reduce((acc, c) => acc + sum.chr_lengths[c], 0)
    const gap = 0.032
    const avail = Math.PI * 2 - gap * chrs.length
    let cur = -Math.PI / 2
    const spans: Record<string, { a0: number; a1: number; len: number; color: string }> = {}
    chrs.forEach((c, i) => {
      const len = sum.chr_lengths[c]
      const span = (len / totalBp) * avail
      spans[c] = { a0: cur, a1: cur + span, len, color: PALETTE[i % PALETTE.length] }
      cur += span + gap
    })
    return spans
  }, [sum])

  const chords = useMemo(() => {
    if (!layout) return []
    const byTrait = new Map<string, Rec[]>()
    for (const m of mqtls) {
      if (m.confidence !== 'High') continue
      const arr = byTrait.get(m.trait) || []
      arr.push(m)
      byTrait.set(m.trait, arr)
    }
    const out: { a: number; b: number; trait: string }[] = []
    for (const [trait, arr] of byTrait) {
      if (arr.length < 2) continue
      for (let i = 0; i < Math.min(arr.length - 1, 3); i++) {
        const m1 = arr[i], m2 = arr[i + 1]
        if (m1.chromosome === m2.chromosome) continue
        const s1 = layout[m1.chromosome], s2 = layout[m2.chromosome]
        if (!s1 || !s2) continue
        const a = s1.a0 + ((parseFloat(m1.position_mb) * 1e6) / s1.len) * (s1.a1 - s1.a0)
        const b = s2.a0 + ((parseFloat(m2.position_mb) * 1e6) / s2.len) * (s2.a1 - s2.a0)
        out.push({ a, b, trait })
        if (out.length >= 60) return out
      }
    }
    return out
  }, [layout, mqtls])

  const cx = 330, cy = 330
  const maxGwas = Math.max(1, ...wins.map((w) => parseInt(w.n_gwas || '0', 10)))
  const maxQtl = Math.max(1, ...wins.map((w) => parseInt(w.n_qtl || '0', 10)))

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-gradient-to-r from-indigo-950 via-slate-900 to-teal-950 p-5 text-white">
        <div>
          <div className="flex items-center gap-1.5 text-xs font-semibold uppercase text-teal-300"><Disc className="h-4 w-4" /> 12-Chromosome Oryza Circos Atlas</div>
          <h1 className="text-xl font-bold">Interactive Rice Genome Circos (IRGSP-1.0)</h1>
          <p className="text-xs text-slate-300">{hover}</p>
        </div>
        <div className="flex flex-wrap gap-2 text-xs">
          {[
            ['GWAS Ring', showGwas, setShowGwas],
            ['QTL Ring', showQtl, setShowQtl],
            ['Meta-QTLs', showMqtl, setShowMqtl],
            ['Shared-Trait Chords', showChords, setShowChords],
          ].map(([lbl, val, fn]) => (
            <button key={lbl as string} onClick={() => (fn as (v: boolean) => void)(!(val as boolean))} className={`rounded-lg px-3 py-1.5 font-semibold ${val ? 'bg-teal-400 text-slate-950' : 'bg-white/10 text-slate-300'}`}>
              {lbl as string}
            </button>
          ))}
        </div>
      </div>

      <div className="flex justify-center rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        {layout && (
          <svg viewBox="0 0 660 660" className="w-full max-w-[660px]">
            {/* Shared-trait chords */}
            {showChords && chords.map((ch, i) => {
              const p1 = polar(cx, cy, 165, ch.a), p2 = polar(cx, cy, 165, ch.b)
              return (
                <path
                  key={i}
                  d={`M${p1.x},${p1.y} Q${cx},${cy} ${p2.x},${p2.y}`}
                  fill="none"
                  stroke="#14b8a6"
                  strokeOpacity={0.28}
                  strokeWidth={1.3}
                  onMouseEnter={() => setHover(`Shared High-Confidence Meta-QTL trait: ${ch.trait}`)}
                />
              )
            })}

            {/* Chromosome ideograms */}
            {Object.entries(layout).map(([c, sp]) => {
              const mid = (sp.a0 + sp.a1) / 2
              const lp = polar(cx, cy, 304, mid)
              return (
                <g key={c} className="cursor-pointer" onClick={() => navigate(`/search?q=${c}:0-${(sp.len / 1e6).toFixed(1)} Mb`)} onMouseEnter={() => setHover(`${c} (${(sp.len / 1e6).toFixed(2)} Mb) — click to browse loci`)}>
                  <path d={arcPath(cx, cy, 286, 270, sp.a0, sp.a1)} fill={sp.color} opacity={0.9} />
                  <text x={lp.x} y={lp.y} textAnchor="middle" dominantBaseline="middle" className="fill-slate-700 text-[11px] font-bold dark:fill-slate-200">
                    {c}
                  </text>
                </g>
              )
            })}

            {/* GWAS & QTL density rings + Hotspot ticks */}
            {wins.map((w, i) => {
              const sp = layout[w.chromosome]
              if (!sp) return null
              const a0 = sp.a0 + ((parseFloat(w.start_mb) * 1e6) / sp.len) * (sp.a1 - sp.a0)
              const a1 = sp.a0 + ((parseFloat(w.end_mb) * 1e6) / sp.len) * (sp.a1 - sp.a0)
              const ng = parseInt(w.n_gwas || '0', 10), nq = parseInt(w.n_qtl || '0', 10)
              return (
                <g key={i}>
                  {showGwas && ng > 0 && (
                    <path d={arcPath(cx, cy, 224 + (ng / maxGwas) * 38, 224, a0, a1)} fill="#0d9488" opacity={0.8}
                      onMouseEnter={() => setHover(`${w.chromosome}:${w.start_mb}-${w.end_mb} Mb — ${ng} GWAS, ${nq} QTL (${w.n_studies} studies)`)} />
                  )}
                  {showQtl && nq > 0 && (
                    <path d={arcPath(cx, cy, 190 + (nq / maxQtl) * 28, 190, a0, a1)} fill="#f59e0b" opacity={0.85} />
                  )}
                  {w.hotspot_id && (
                    <path d={arcPath(cx, cy, 268, 262, a0, a1)} fill="#e11d48"
                      onClick={() => navigate(`/search?q=${w.chromosome}:${w.start_mb}-${w.end_mb} Mb`)}
                      onMouseEnter={() => setHover(`Hotspot ${w.hotspot_id} (${w.chromosome}:${w.start_mb}-${w.end_mb} Mb, ${w.n_studies} studies)`)} />
                  )}
                </g>
              )
            })}

            {/* Meta-QTL dots */}
            {showMqtl && mqtls.slice(0, 600).map((m) => {
              const sp = layout[m.chromosome]
              if (!sp) return null
              const a = sp.a0 + ((parseFloat(m.position_mb) * 1e6) / sp.len) * (sp.a1 - sp.a0)
              const p = polar(cx, cy, 178, a)
              return (
                <circle key={m.mqtl_id} cx={p.x} cy={p.y} r={m.confidence === 'High' ? 2.6 : 1.6}
                  fill={m.confidence === 'High' ? '#4f46e5' : '#94a3b8'} opacity={0.85}
                  onMouseEnter={() => setHover(`${m.mqtl_id}: ${m.trait} (${m.chromosome}:${m.position_mb} Mb, ${m.n_studies} studies)`)} />
              )
            })}
          </svg>
        )}
      </div>

      <PgddPromo />
    </div>
  )
}
