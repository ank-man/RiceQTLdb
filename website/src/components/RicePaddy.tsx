import CropScene, { Dim, SceneLabel } from './CropScene'

const LABELS: SceneLabel[] = [
  { part: 'grain', name: 'Yield', traits: ['Yield'], x: 41, y: 5 },
  { part: 'grain', name: 'Grain shape and weight', traits: ['Grain and seed morphology'], x: 56, y: 1 },
  { part: 'grain', name: 'Grain quality', traits: ['Grain quality and composition'], x: 72, y: 5 },
  { part: 'grain', name: 'Heading date', traits: ['Phenology and maturity'], x: 86, y: 1 },
  { part: 'leaf', name: 'Blast and other fungi', traits: ['Fungal resistance'], x: 97, y: 20, side: 'right' },
  { part: 'stem', name: 'Plant height and tillers', traits: ['Plant morphology'], x: 30, y: 82, light: true },
  { part: 'root', name: 'Nematodes', traits: ['Nematode resistance'], x: 44, y: 82, light: true },
  { part: 'root', name: 'Salt', traits: ['Salt tolerance'], x: 58, y: 82, light: true },
  { part: 'root', name: 'Cold', traits: ['Cold tolerance'], x: 72, y: 82, light: true },
  { part: 'root', name: 'Drought', traits: ['Drought tolerance'], x: 86, y: 82, light: true },
]

/** Points along an arching panicle, for the grains. */
function arch(dir: number, reach: number, h: number, drop: number) {
  const at = (t: number) => { const u = 1 - t; return [u * u * 0 + 2 * u * t * dir * reach * 0.12 + t * t * dir * reach, u * u * 0 + 2 * u * t * -h + t * t * (-h + drop)] as const }
  return Array.from({ length: 15 }, (_, i) => { const t = 0.44 + (i / 14) * 0.56; const [x, y] = at(t); const [a, b] = at(Math.max(0, t - 0.03)); return { x, y, r: (Math.atan2(y - b, x - a) * 180) / Math.PI } })
}
const SHOOTS = [[-1, 92, 250, 78], [1, 104, 262, 84], [-1, 46, 285, 62], [1, 40, 292, 66], [1, 146, 214, 88], [-1, 138, 208, 84]] as const

function Clump({ x, s, dim, k }: { x: number; s: number; dim: Dim; k: number }) {
  return (
    <g transform={`translate(${x} 430) scale(${s})`}><g className="rice-sway" style={{ animationDelay: `${-k * 0.7}s` }}>
      <g style={dim('leaf')} fill="none" strokeLinecap="round">
        {([[-150, 120, '#5f9a3c'], [160, 130, '#4e8a35'], [-90, 210, '#7db04a'], [104, 200, '#6aa341'], [-190, 60, '#4e8a35'], [196, 72, '#5f9a3c'], [-30, 240, '#8abb52'], [44, 236, '#77ab47']] as const).map(([dx, h, c], i) => (
          <path key={i} d={`M${dx * 0.05} 0Q${dx * 0.25} ${-h * 1.25} ${dx} ${-h}`} stroke={c} strokeWidth="7" />
        ))}
      </g>
      <g style={dim('stem', 'grain')} fill="none" stroke="#a8ac4b" strokeWidth="3.6" strokeLinecap="round">
        {SHOOTS.map(([d, r, h, p], i) => <path key={i} d={`M0 0Q${d * r * 0.12} ${-h} ${d * r} ${-h + p}`} />)}
      </g>
      <g style={dim('grain')}>
        {SHOOTS.map(([d, r, h, p], i) => arch(d, r, h, p).map((g, j) => (
          <g key={`${i}-${j}`} transform={`translate(${g.x} ${g.y}) rotate(${g.r})`}><ellipse cx="4" cy="-6" rx="8.5" ry="3.7" transform="rotate(-24)" fill="#e2ae3a" /><ellipse cx="4" cy="6" rx="8.5" ry="3.7" transform="rotate(24)" fill="#f0c659" /></g>
        )))}
      </g>
    </g></g>
  )
}

export default function RicePaddy({ counts }: { counts: Record<string, number> }) {
  const row = (dim: Dim) => ([[655, 0.8], [822, 0.98], [1004, 0.92], [1190, 1.02]] as const).map(([x, s], i) => <Clump key={i} x={x} s={s} dim={dim} k={i} />)
  return (
    <CropScene counts={counts} labels={LABELS} listClass="bg-[#0c3b3a] text-white" stage="lg:h-[640px]">
      {(dim) => (
        <svg viewBox="0 0 1440 640" preserveAspectRatio="xMaxYMid slice" className="block h-64 w-full sm:h-80 lg:h-full" role="img" aria-label="Ripe rice standing in a flooded paddy, reflected in the water">
          <defs>
            <linearGradient id="rsky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fdf6df" /><stop offset="1" stopColor="#f7e6b4" /></linearGradient>
            <linearGradient id="rwat" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#3f8f88" /><stop offset=".35" stopColor="#17625f" /><stop offset="1" stopColor="#0c3b3a" /></linearGradient>
          </defs>
          <rect width="1440" height="432" fill="url(#rsky)" />
          <path d="M0 380C160 330 300 350 430 372C600 330 760 340 900 366C1080 326 1260 336 1440 362V432H0Z" fill="#c9d3a0" /><path d="M0 408C240 384 460 396 700 402C960 384 1200 392 1440 402V432H0Z" fill="#a7bd78" />
          <rect y="430" width="1440" height="210" fill="url(#rwat)" />
          <g transform="translate(0 860) scale(1 -1)" opacity=".2">{row(dim)}</g>
          <rect y="430" width="1440" height="210" fill="url(#rwat)" opacity=".45" />
          {([[90, 470, 220], [420, 500, 160], [760, 478, 260], [1080, 512, 210], [1290, 470, 120], [240, 560, 300], [900, 584, 260]] as const).map(([x, y, w], i) => <path key={i} className="ripple" style={{ animationDelay: `${-i}s` }} d={`M${x} ${y}h${w}`} stroke="#cfeee6" strokeWidth="2" strokeLinecap="round" opacity=".28" />)}
          {row(dim)}
          <g style={dim('root')}><path d="M0 431H1440" stroke="#d8f0ea" strokeWidth="2" opacity=".7" /></g>
        </svg>
      )}
    </CropScene>
  )
}
