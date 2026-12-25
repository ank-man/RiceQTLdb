import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { fetchJson } from '../lib/data'
import PgddPromo from '../components/PgddPromo'

interface NetNode { id: string; label: string; type: 'trait' | 'mqtl' | 'gene'; group: string; size: number }
interface NetEdge { source: string; target: string; weight: number }

export default function NetworkPage() {
  const navigate = useNavigate()
  const [data, setData] = useState<{ nodes: NetNode[]; edges: NetEdge[] }>({ nodes: [], edges: [] })
  const [mode, setMode] = useState<'circular' | 'layered'>('circular')
  const [active, setActive] = useState<string | null>(null)

  useEffect(() => {
    fetchJson<{ nodes: NetNode[]; edges: NetEdge[] }>('network.json').then(setData)
  }, [])

  const pos = useMemo(() => {
    const map = new Map<string, { x: number; y: number }>()
    const traits = data.nodes.filter((n) => n.type === 'trait')
    const mqtls = data.nodes.filter((n) => n.type === 'mqtl')
    const genes = data.nodes.filter((n) => n.type === 'gene')
    const cx = 420, cy = 280
    if (mode === 'circular') {
      const place = (arr: NetNode[], r: number) =>
        arr.forEach((n, i) => {
          const a = (i / Math.max(1, arr.length)) * Math.PI * 2 - Math.PI / 2
          map.set(n.id, { x: cx + r * Math.cos(a), y: cy + r * Math.sin(a) })
        })
      place(traits, 100)
      place(mqtls, 185)
      place(genes, 245)
    } else {
      const col = (arr: NetNode[], x: number) =>
        arr.forEach((n, i) => map.set(n.id, { x, y: 35 + (i / Math.max(1, arr.length - 1)) * 490 }))
      col(traits, 130)
      col(mqtls, 420)
      col(genes, 710)
    }
    return map
  }, [data, mode])

  const color = (t: string) => (t === 'trait' ? '#0d9488' : t === 'mqtl' ? '#4f46e5' : '#f59e0b')

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-gradient-to-r from-indigo-950 via-slate-900 to-teal-950 p-5 text-white">
        <div>
          <h1 className="text-xl font-bold">Trait &ndash; Meta-QTL &ndash; FunRiceGenes Pleiotropy Network</h1>
          <p className="text-xs text-slate-300">Click any node to search it across RiceQTLdb ({data.nodes.length} nodes, {data.edges.length} edges).</p>
        </div>
        <div className="flex gap-2 text-xs">
          <button onClick={() => setMode('circular')} className={`rounded-lg px-3 py-1.5 font-semibold ${mode === 'circular' ? 'bg-teal-400 text-slate-950' : 'bg-white/10'}`}>Circular</button>
          <button onClick={() => setMode('layered')} className={`rounded-lg px-3 py-1.5 font-semibold ${mode === 'layered' ? 'bg-teal-400 text-slate-950' : 'bg-white/10'}`}>3-Tier Layered</button>
        </div>
      </div>

      <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
        <svg viewBox="0 0 840 560" className="w-full max-w-[900px] mx-auto">
          {data.edges.map((e, i) => {
            const p1 = pos.get(e.source), p2 = pos.get(e.target)
            if (!p1 || !p2) return null
            const hi = active && (e.source === active || e.target === active)
            return <line key={i} x1={p1.x} y1={p1.y} x2={p2.x} y2={p2.y} stroke={hi ? '#0d9488' : '#cbd5e1'} strokeWidth={hi ? 2 : 0.8} opacity={active ? (hi ? 0.95 : 0.15) : 0.5} />
          })}
          {data.nodes.map((n) => {
            const p = pos.get(n.id)
            if (!p) return null
            return (
              <g key={n.id} className="cursor-pointer" onMouseEnter={() => setActive(n.id)} onMouseLeave={() => setActive(null)} onClick={() => navigate(`/search?q=${encodeURIComponent(n.label)}`)}>
                <circle cx={p.x} cy={p.y} r={n.type === 'trait' ? 7 : n.type === 'mqtl' ? 5 : 4.5} fill={color(n.type)} stroke="#fff" strokeWidth={1.2} />
                {(active === n.id || n.type === 'trait') && (
                  <text x={p.x + 9} y={p.y + 3} className="fill-slate-800 text-[9px] font-semibold dark:fill-slate-200">{n.label}</text>
                )}
              </g>
            )
          })}
        </svg>
        <div className="mt-2 flex justify-center gap-5 text-xs text-slate-500">
          <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-teal-600" /> Trait</span>
          <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-indigo-600" /> High-Confidence Meta-QTL</span>
          <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-amber-500" /> FunRiceGenes Cloned Gene</span>
        </div>
      </div>

      <PgddPromo />
    </div>
  )
}
