import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { ExternalLink, GitBranch, Layers, Network, Search } from 'lucide-react'
import { dataUrl, fetchCsv, fetchJson } from '../lib/data'

type Rec = Record<string, string>
const PGDD = 'https://chibba.agtec.uga.edu'
const PALETTE = ['#0d9488', '#0284c7', '#4f46e5', '#7c3aed', '#c026d3', '#e11d48', '#ea580c', '#d97706', '#65a30d', '#16a34a', '#0891b2', '#6366f1']

export function ManhattanPage() {
  const [loci, setLoci] = useState<Rec[]>([])
  const [cat, setCat] = useState('ALL')
  const [thresh, setThresh] = useState(5)
  const [hovered, setHovered] = useState<Rec | null>(null)
  useEffect(() => { fetchCsv('loci.csv').then(setLoci) }, [])
  const cats = useMemo(() => ['ALL', ...Array.from(new Set(loci.map((r) => r.trait_category)))], [loci])
  const pts = useMemo(() => {
    const chrs = Array.from({ length: 12 }, (_, i) => `Chr${String(i + 1).padStart(2, '0')}`)
    const out: { x: number; y: number; col: string; rec: Rec }[] = []
    const filtered = loci.filter((r) => (cat === 'ALL' || r.trait_category === cat) && r.chromosome && r.position_mb)
    const step = Math.max(1, Math.floor(filtered.length / 1800))
    for (let i = 0; i < filtered.length; i += step) {
      const r = filtered[i]
      const ci = chrs.indexOf(r.chromosome)
      if (ci < 0) continue
      const p = parseFloat(r.position_mb) || 0
      const sv = parseFloat(r.stat || '4')
      const y = Math.min(25, Math.max(2, isNaN(sv) ? 4 : sv > 30 ? Math.min(25, Math.log10(sv) * 5) : sv))
      out.push({ x: ci * 45 + Math.min(43, p), y, col: PALETTE[ci % PALETTE.length], rec: r })
    }
    return out
  }, [loci, cat])

  return (
    <div className="space-y-4">
      <div className="rounded-2xl bg-gradient-to-r from-slate-900 via-indigo-950 to-teal-950 p-5 text-white">
        <h1 className="text-xl font-bold">Rice Genome-Wide Manhattan Plot (IRGSP-1.0)</h1>
        <p className="text-xs text-teal-200">Interactive 12-chromosome GWAS &amp; QTL significance landscape across {loci.length.toLocaleString()} loci.</p>
      </div>
      <div className="flex flex-wrap items-center gap-3 rounded-xl border bg-white p-3 text-xs dark:border-slate-800 dark:bg-slate-900">
        <select value={cat} onChange={(e) => setCat(e.target.value)} className="rounded-lg border px-2.5 py-1.5 dark:bg-slate-800">
          {cats.map((c) => <option key={c} value={c}>{c === 'ALL' ? 'All Trait Categories' : c}</option>)}
        </select>
        <label className="flex items-center gap-2">Threshold (-log10P / LOD &ge; {thresh}):
          <input type="range" min={3} max={15} value={thresh} onChange={(e) => setThresh(Number(e.target.value))} />
        </label>
        <span className="ml-auto text-slate-500">Showing {pts.length.toLocaleString()} plotted signals</span>
      </div>
      <div className="rounded-2xl border bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
        <svg viewBox="0 0 600 260" className="w-full h-72">
          <line x1="35" y1={230 - (thresh / 25) * 210} x2="585" y2={230 - (thresh / 25) * 210} stroke="#e11d48" strokeDasharray="4 4" strokeWidth="1" />
          {pts.map((p, i) => (
            <circle
              key={i}
              cx={35 + (p.x / 540) * 545}
              cy={230 - (p.y / 25) * 210}
              r={p.y >= thresh ? 2.6 : 1.5}
              fill={p.col}
              opacity={p.y >= thresh ? 0.85 : 0.3}
              className="cursor-pointer"
              onMouseEnter={() => setHovered(p.rec)}
            />
          ))}
          {Array.from({ length: 12 }, (_, i) => (
            <text key={i} x={35 + ((i * 45 + 22) / 540) * 545} y={248} textAnchor="middle" className="fill-slate-500 text-[9px] font-bold">
              Chr{i + 1}
            </text>
          ))}
        </svg>
        {hovered && (
          <div className="mt-2 rounded-xl bg-teal-50 p-3 text-xs dark:bg-slate-800">
            <strong>{hovered.trait}</strong> &middot; {hovered.chromosome}:{hovered.position_mb} Mb &middot; Stat: {hovered.stat || '—'} &middot; {hovered.record_type} &middot; {hovered.reference}
          </div>
        )}
      </div>
    </div>
  )
}

export function SyntenyPage() {
  const [gene, setGene] = useState('Os01g0883800')
  const comparisons = [
    ['Sbic', 'Sorghum bicolor (BTx623)'],
    ['Zmb73', 'Zea mays (B73)'],
    ['Sita', 'Setaria italica (foxtail millet)'],
    ['Bdis', 'Brachypodium distachyon'],
    ['Triae', 'Triticum aestivum (wheat)'],
    ['Horvu', 'Hordeum vulgare (barley)'],
  ]
  return (
    <div className="space-y-5">
      <div className="rounded-2xl bg-gradient-to-r from-slate-900 via-indigo-950 to-teal-950 p-5 text-white">
        <h1 className="flex items-center gap-2 text-xl font-bold"><Network className="h-5 w-5 text-teal-400" /> Cross-Species Synteny Search (PGDD 2.0 · Osat)</h1>
        <p className="mt-1 text-xs text-teal-200">35,695 verified Oryza sativa genes linked to PGDD 2.0 collinear blocks, whole-genome duplications &amp; local microsynteny.</p>
      </div>
      <div className="rounded-2xl border bg-white p-5 space-y-4 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap gap-2">
          <input value={gene} onChange={(e) => setGene(e.target.value)} placeholder="Enter RAP-DB / Osat gene ID (e.g. Os01g0883800 for sd1)" className="flex-1 min-w-[240px] rounded-xl border px-3 py-2 font-mono text-xs dark:bg-slate-800" />
          <a href={`${PGDD}/local-synteny?gene=${encodeURIComponent(gene)}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 rounded-xl bg-teal-600 px-4 py-2 text-xs font-bold text-white hover:bg-teal-500">
            Open PGDD Local Synteny <ExternalLink className="h-3.5 w-3.5" />
          </a>
          <a href={`${PGDD}/multisynteny`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-bold text-white hover:bg-indigo-500">
            Multi-Synteny <ExternalLink className="h-3.5 w-3.5" />
          </a>
        </div>
        <div className="grid gap-3 md:grid-cols-3">
          {comparisons.map(([code, label]) => (
            <div key={code} className="rounded-xl border p-4 text-xs dark:border-slate-800">
              <div className="font-bold text-indigo-900 dark:text-teal-300">Oryza (Osat) vs {label}</div>
              <div className="mt-2 flex gap-2">
                <a href={`${PGDD}/dotplot-app/?sp1=Osat&sp2=${code}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 rounded-lg bg-teal-50 px-2.5 py-1 font-semibold text-teal-800 hover:bg-teal-100">Dotplot <ExternalLink className="h-3 w-3" /></a>
                <a href={`${PGDD}/riparian-app/?sp1=Osat&sp2=${code}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 rounded-lg bg-indigo-50 px-2.5 py-1 font-semibold text-indigo-800 hover:bg-indigo-100">Riparian <ExternalLink className="h-3 w-3" /></a>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

export function PangenomePage() {
  const genomes = [
    ['Oryza Genus Pangenome (PGDD 2.0)', `${PGDD}/pangenome/genus/Oryza`, 'Pan-Oryza core, dispensable & private gene families across cultivated and wild Oryza genomes.'],
    ['Oryza rufipogon Wild Progenitor Pangenome', `${PGDD}/pangenome/genus/Oryza_rufipogon`, 'Wild progenitor structural variation & introgression donors linked to IRGSP-1.0.'],
    ['Oryza brachyantha Outgroup Pangenome', `${PGDD}/pangenome/genus/Oryza_brachyantha`, 'FF-genome evolutionary outgroup for Oryza gene duplication analysis.'],
    ['PGDD 2.0 All Rice Genomes Browser', `${PGDD}/genomes?q=rice`, 'Browse all sequenced Oryza assemblies indexed in PGDD 2.0 (Nipponbare, MH63, ZS97, 93-11, R498, Kitaake).'],
  ]
  return (
    <div className="space-y-5">
      <div className="rounded-2xl bg-gradient-to-r from-slate-900 via-indigo-950 to-teal-950 p-5 text-white">
        <h1 className="flex items-center gap-2 text-xl font-bold"><Layers className="h-5 w-5 text-teal-400" /> Oryza Pangenome Explorer (PGDD 2.0 Connected)</h1>
        <p className="mt-1 text-xs text-teal-200">Direct integration with PGDD 2.0 Oryza Pangenomes, presence-absence variation (PAV), and 3K-RGP / platinum reference assemblies.</p>
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        {genomes.map(([title, url, desc]) => (
          <a key={title} href={url} target="_blank" rel="noreferrer" className="group rounded-2xl border bg-white p-5 shadow-sm transition hover:border-teal-400 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between">
              <div className="font-bold text-indigo-950 group-hover:text-teal-700 dark:text-teal-300">{title}</div>
              <ExternalLink className="h-4 w-4 text-teal-600" />
            </div>
            <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-400">{desc}</p>
          </a>
        ))}
      </div>
    </div>
  )
}

export function PedigreePage() {
  const [rows, setRows] = useState<Rec[]>([])
  const [q, setQ] = useState('')
  const [grp, setGrp] = useState('ALL')
  const [selected, setSelected] = useState<Rec | null>(null)
  useEffect(() => { fetchCsv('pedigrees.csv').then((d) => { setRows(d); setSelected(d.find((x) => x.cultivar === 'IR8') || d[0] || null) }) }, [])
  const groups = useMemo(() => ['ALL', ...Array.from(new Set(rows.map((r) => r.group_type)))], [rows])
  const filtered = useMemo(() => rows.filter((r) => (grp === 'ALL' || r.group_type === grp) && (!q || Object.values(r).some((v) => (v || '').toLowerCase().includes(q.toLowerCase())))), [rows, grp, q])
  const descendants = useMemo(() => {
    if (!selected) return []
    const nm = selected.cultivar.split(' (')[0].toLowerCase()
    return rows.filter((r) => r.female_parent.toLowerCase().includes(nm) || r.male_parent.toLowerCase().includes(nm))
  }, [rows, selected])

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-gradient-to-r from-slate-900 via-indigo-950 to-teal-950 p-5 text-white">
        <div>
          <h1 className="text-xl font-bold">Global Rice Cultivar Pedigree Explorer ({rows.length} landmark cultivars)</h1>
          <p className="text-xs text-teal-200">IRRI, China (Shanyou 63 / 93-11), Japan (Nipponbare / Koshihikari), India (Swarna / Basmati), USA, Africa (NERICA) &amp; Europe.</p>
        </div>
        <a href={dataUrl('pedigrees.csv')} download className="rounded-lg bg-teal-400 px-3 py-1.5 text-xs font-bold text-slate-950">Download CSV</a>
      </div>
      {selected && (
        <div className="rounded-2xl border border-teal-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="text-xs font-bold uppercase text-teal-700">Selected Cultivar Lineage</div>
          <div className="mt-2 grid gap-3 md:grid-cols-3 text-xs">
            <div className="rounded-xl bg-indigo-50 p-3 dark:bg-slate-800">
              <div className="font-semibold text-slate-500">Parents (Female &times; Male)</div>
              <div className="mt-1 font-bold text-indigo-950 dark:text-white">{selected.female_parent} &times; {selected.male_parent}</div>
            </div>
            <div className="rounded-xl bg-teal-50 p-3 dark:bg-slate-800">
              <div className="font-semibold text-teal-700">{selected.cultivar} ({selected.year})</div>
              <div className="mt-1">{selected.region_institute} &middot; <em>{selected.group_type}</em></div>
              <div className="mt-1 text-slate-600 dark:text-slate-300">{selected.key_traits_genes}</div>
            </div>
            <div className="rounded-xl bg-amber-50 p-3 dark:bg-slate-800">
              <div className="font-semibold text-amber-800">Direct Descendants ({descendants.length})</div>
              <div className="mt-1 flex flex-wrap gap-1">
                {descendants.length ? descendants.map((d) => (
                  <button key={d.cultivar} onClick={() => setSelected(d)} className="rounded bg-white px-2 py-0.5 font-semibold text-amber-900 shadow-sm hover:bg-amber-100">{d.cultivar}</button>
                )) : <span className="text-slate-500">Terminal / modern release</span>}
              </div>
            </div>
          </div>
        </div>
      )}
      <div className="flex flex-wrap gap-2 text-xs">
        <select value={grp} onChange={(e) => setGrp(e.target.value)} className="rounded-xl border bg-white px-3 py-2 dark:bg-slate-900">{groups.map((g) => <option key={g} value={g}>{g === 'ALL' ? 'All Ecotypes' : g}</option>)}</select>
        <div className="relative flex-1 min-w-[220px]">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search IR64, Koshihikari, Shanyou, Basmati, Sub1A, sd1..." className="w-full rounded-xl border bg-white py-2 pl-8 pr-3 dark:bg-slate-900" />
        </div>
      </div>
      <div className="overflow-x-auto rounded-2xl border bg-white dark:border-slate-800 dark:bg-slate-900">
        <table className="w-full text-xs">
          <thead><tr className="border-b bg-slate-50 text-left dark:bg-slate-800"><th className="px-3 py-2">Cultivar</th><th className="px-3 py-2">Female Parent</th><th className="px-3 py-2">Male Parent</th><th className="px-3 py-2">Origin</th><th className="px-3 py-2">Year</th><th className="px-3 py-2">Group</th><th className="px-3 py-2">Key QTLs / Genes</th></tr></thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {filtered.map((r) => (
              <tr key={r.cultivar} onClick={() => setSelected(r)} className="cursor-pointer hover:bg-teal-50/50 dark:hover:bg-slate-800">
                <td className="px-3 py-2 font-bold text-teal-700">{r.cultivar}</td><td className="px-3 py-2">{r.female_parent}</td><td className="px-3 py-2">{r.male_parent}</td><td className="px-3 py-2">{r.region_institute}</td><td className="px-3 py-2 font-mono">{r.year}</td><td className="px-3 py-2">{r.group_type}</td><td className="px-3 py-2 text-slate-600 dark:text-slate-300">{r.key_traits_genes}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

export function LinkageMapsPage() {
  const [maps, setMaps] = useState<Rec[]>([])
  const [loci, setLoci] = useState<Rec[]>([])
  const [active, setActive] = useState('')
  const [lg, setLg] = useState('')
  useEffect(() => {
    Promise.all([fetchCsv('maps.csv'), fetchCsv('map_loci.csv')]).then(([m, l]) => {
      setMaps(m); setLoci(l); if (m[0]) setActive(m[0].map_id)
    })
  }, [])
  const curLoci = useMemo(() => loci.filter((r) => r.map_id === active), [loci, active])
  const groups = useMemo(() => {
    const m = new Map<string, Rec[]>()
    for (const r of curLoci) { if (!m.has(r.linkage_group)) m.set(r.linkage_group, []); m.get(r.linkage_group)!.push(r) }
    return Array.from(m.entries())
  }, [curLoci])

  return (
    <div className="space-y-4">
      <div className="rounded-2xl bg-gradient-to-r from-slate-900 via-indigo-950 to-teal-950 p-5 text-white">
        <h1 className="flex items-center gap-2 text-xl font-bold"><GitBranch className="h-5 w-5 text-teal-400" /> Genetic &amp; Linkage Maps ({maps.length} cM maps · {loci.length} loci)</h1>
        <p className="text-xs text-teal-200">Interactive genetic-distance (cM) marker maps extracted from open-access Oryza linkage studies.</p>
      </div>
      <div className="flex flex-wrap items-center gap-3 rounded-xl border bg-white p-3 text-xs dark:border-slate-800 dark:bg-slate-900">
        <select value={active} onChange={(e) => { setActive(e.target.value); setLg('') }} className="rounded-lg border px-3 py-1.5 dark:bg-slate-800">
          {maps.map((m) => <option key={m.map_id} value={m.map_id}>{m.name} ({m.n_loci} loci, {m.length_cm} cM)</option>)}
        </select>
        <a href={dataUrl('maps.csv')} download className="ml-auto rounded-lg bg-teal-600 px-3 py-1.5 font-bold text-white">Download maps.csv</a>
      </div>
      <div className="grid gap-3 md:grid-cols-4">
        {groups.map(([g, items]) => {
          const mx = Math.max(...items.map((x) => parseFloat(x.cm) || 0))
          return (
            <button key={g} onClick={() => setLg(g)} className={`rounded-xl border p-3 text-left text-xs transition ${lg === g ? 'border-teal-500 bg-teal-50 dark:bg-slate-800' : 'bg-white hover:border-teal-300 dark:border-slate-800 dark:bg-slate-900'}`}>
              <div className="flex justify-between font-bold"><span>LG {g}</span><span className="font-mono text-teal-700">{mx.toFixed(1)} cM</span></div>
              <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                <div className="h-full bg-teal-600" style={{ width: `${Math.min(100, (items.length / 15) * 100)}%` }} />
              </div>
              <div className="mt-1 text-[11px] text-slate-500">{items.length} ordered markers</div>
            </button>
          )
        })}
      </div>
      {lg && (
        <div className="overflow-x-auto rounded-2xl border bg-white dark:border-slate-800 dark:bg-slate-900">
          <table className="w-full text-xs">
            <thead><tr className="border-b bg-slate-50 text-left dark:bg-slate-800"><th className="px-3 py-2">LG</th><th className="px-3 py-2">Position (cM)</th><th className="px-3 py-2">Marker / QTL</th><th className="px-3 py-2">Trait</th></tr></thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {curLoci.filter((r) => r.linkage_group === lg).map((r, i) => <tr key={i}><td className="px-3 py-2 font-mono">{r.linkage_group}</td><td className="px-3 py-2 font-mono font-bold text-teal-700">{r.cm}</td><td className="px-3 py-2 font-mono">{r.marker}</td><td className="px-3 py-2">{r.trait}</td></tr>)}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}

export function MultiTraitPage() {
  const [wins, setWins] = useState<Rec[]>([])
  useEffect(() => { fetchCsv('windows.csv').then((w) => setWins(w.filter((x) => parseInt(x.n_studies || '0', 10) >= 5).sort((a, b) => parseInt(b.n_records, 10) - parseInt(a.n_records, 10)))) }, [])
  return (
    <div className="space-y-4">
      <div className="rounded-2xl bg-gradient-to-r from-slate-900 via-indigo-950 to-teal-950 p-5 text-white">
        <h1 className="text-xl font-bold">Multi-Trait &amp; Pleiotropic QTL Clusters ({wins.length} genomic regions)</h1>
        <p className="text-xs text-teal-200">Genomic windows co-localizing multiple independent studies &amp; traits on IRGSP-1.0.</p>
      </div>
      <div className="overflow-x-auto rounded-2xl border bg-white dark:border-slate-800 dark:bg-slate-900">
        <table className="w-full text-xs">
          <thead><tr className="border-b bg-slate-50 text-left dark:bg-slate-800"><th className="px-3 py-2">Interval (IRGSP-1.0)</th><th className="px-3 py-2">Total Loci</th><th className="px-3 py-2">GWAS / QTL</th><th className="px-3 py-2">Studies</th><th className="px-3 py-2">Inspect</th></tr></thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {wins.slice(0, 120).map((w, i) => (
              <tr key={i}><td className="px-3 py-2 font-mono font-bold text-indigo-900 dark:text-teal-300">{w.chromosome}:{w.start_mb}–{w.end_mb} Mb</td><td className="px-3 py-2 font-mono">{w.n_records}</td><td className="px-3 py-2 font-mono">{w.n_gwas} / {w.n_qtl}</td><td className="px-3 py-2 font-mono">{w.n_studies}</td><td className="px-3 py-2"><Link to={`/search?q=${w.chromosome}:${w.start_mb}-${w.end_mb}`} className="font-bold text-teal-700 underline">Browse Loci &rarr;</Link></td></tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
