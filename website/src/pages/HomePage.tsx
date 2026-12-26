import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts'
import {
  Search, Disc, Flame, ArrowLeftRight, Dna, Layers, Share2, Database,
  BookOpen, BarChart3, GitBranch, Network, ExternalLink, Sparkles,
} from 'lucide-react'
import { fetchJson } from '../lib/data'
import PgddPromo from '../components/PgddPromo'

interface Summary {
  build_date: string
  counts: Record<string, number>
  by_category: { category: string; total: number; traits: number }[]
}

const CHIPS = [
  { label: 'GS3 (Chr03:16.5-17.0 Mb)', q: 'Chr03:16.5-17.0 Mb' },
  { label: 'sd1 (Chr01:38.2-38.6 Mb)', q: 'Chr01:38.2-38.6 Mb' },
  { label: 'Os03g0407400 (GS3)', q: 'Os03g0407400' },
  { label: 'Heading date', q: 'Heading date' },
  { label: 'Amylose content', q: 'Amylose content' },
  { label: 'Blast resistance', q: 'Blast resistance' },
]

const BAR_COLORS = ['#0d9488', '#0284c7', '#4f46e5', '#7c3aed', '#0891b2', '#10b981', '#d97706', '#e11d48']

export default function HomePage() {
  const [sum, setSum] = useState<Summary | null>(null)
  const [q, setQ] = useState('')
  const navigate = useNavigate()
  const heroImg = `${import.meta.env.BASE_URL}images/rice-hero.jpg`

  useEffect(() => {
    fetchJson<Summary>('summary.json').then(setSum)
  }, [])

  const c = sum?.counts || {}
  const catData = (sum?.by_category || []).slice(0, 8)
  const kpis = [
    { label: 'Curated Loci', value: (c.total_records || 35126).toLocaleString(), sub: 'GWAS Atlas + OA QTL', tone: 'from-teal-500 to-emerald-600' },
    { label: 'Physical Meta-QTLs', value: (c.mqtl || 1442).toLocaleString(), sub: `${c.mqtl_high_conf || 380} High Confidence`, tone: 'from-indigo-500 to-blue-600' },
    { label: 'FunRiceGenes Cloned', value: (c.cloned_genes || 4363).toLocaleString(), sub: 'RAP-DB + MSU verified', tone: 'from-amber-500 to-orange-600' },
    { label: 'RNA-seq Expression', value: '35,627', sub: 'EBI E-MTAB-2039 (9 tissues)', tone: 'from-rose-500 to-pink-600' },
    { label: 'Global Pedigrees', value: '76', sub: '120 cultivar lineage edges', tone: 'from-emerald-500 to-teal-600' },
    { label: 'Indexed Literature', value: (c.papers_indexed || 1950).toLocaleString(), sub: 'Oryza genus studies', tone: 'from-cyan-500 to-sky-600' },
  ]

  const modules = [
    { to: '/search', title: 'Multi-Facet Search', desc: 'Filter by Chr:Mb interval, RAP/MSU ID, gene symbol, trait, category, min -log10(P) & CSV export.', icon: Search, tag: 'Core' },
    { to: '/manhattan', title: 'Manhattan Plot', desc: 'Interactive 12-chromosome genome-wide significance plot with dynamic threshold & hover cards.', icon: BarChart3, tag: 'Visual' },
    { to: '/circos', title: '12-Chromosome Circos', desc: 'Interactive circular rice genome with QTL, GWAS, Meta-QTL, hotspot & shared-trait chords.', icon: Disc, tag: 'Visual' },
    { to: '/pedigree', title: 'Global Rice Pedigrees', desc: '76 landmark cultivars (IR8, IR64, Nipponbare, Koshihikari, Shanyou 63, Swarna, Basmati, NERICA).', icon: Share2, tag: 'New' },
    { to: '/pangenome', title: 'PGDD 2.0 Oryza Pangenome', desc: 'Direct links to Oryza & O. rufipogon pangenomes, core/dispensable PAV & platinum assemblies.', icon: Layers, tag: 'PGDD' },
    { to: '/synteny', title: 'Cross-Species Synteny', desc: 'Search Osat genes against Sorghum, Maize, Millet, Wheat & Barley collinear blocks on PGDD 2.0.', icon: Network, tag: 'PGDD' },
    { to: '/linkage-maps', title: 'Genetic Linkage Maps', desc: 'Interactive cM linkage-group density & ordered marker tables from open-access Oryza studies.', icon: GitBranch, tag: 'New' },
    { to: '/expression', title: 'RNA-seq Expression Atlas', desc: 'Real EBI E-MTAB-2039 developmental TPM heatmap across 9 tissues + Yanai τ specificity.', icon: Flame, tag: 'Omics' },
    { to: '/convert', title: 'Assembly & ID Converter', desc: 'Convert IRGSP-1.0, MSU7, MH63, ZS97 & R498 coordinates plus RAP ↔ MSU ↔ PGDD IDs.', icon: ArrowLeftRight, tag: 'Tool' },
    { to: '/multi-trait', title: 'Multi-Trait QTL Clusters', desc: 'Pleiotropic IRGSP-1.0 genomic intervals co-localizing multiple independent studies & traits.', icon: Sparkles, tag: 'Analysis' },
    { to: '/trait-atlas', title: 'SSBP Trait-QTL Atlas', desc: 'Category tree, trait cards, 12-chr distribution & 500 kb pleiotropy profiles.', icon: Layers, tag: 'Visual' },
    { to: '/genes', title: 'FunRiceGenes Cloned Genes', desc: '4,363 functionally characterized rice genes with RAP-DB, MSU, Ensembl & PGDD badges.', icon: Dna, tag: 'Curated' },
    { to: '/gwas', title: 'GWAS & Linkage QTLs', desc: 'Searchable, sortable tables of 35,126 loci across 569 traits and 248 studies.', icon: Database, tag: 'Data' },
    { to: '/literature', title: 'Oryza Genus Literature', desc: '1,950 indexed Oryza sativa, O. rufipogon, O. glaberrima & O. nivara QTL/GWAS papers.', icon: BookOpen, tag: 'Data' },
    { to: '/downloads', title: 'Downloads & SQLite', desc: 'Bulk CSV/JSON matrices, pedigree tables, linkage maps & complete rice_qtl.sqlite database.', icon: ExternalLink, tag: 'Bulk' },
  ]

  return (
    <div className="space-y-6">
      {/* Publication-Grade Split Hero */}
      <section className="relative overflow-hidden rounded-3xl bg-slate-950 text-white shadow-2xl ring-1 ring-white/10">
        <img
          src={heroImg}
          alt="Harvested Oryza sativa rice panicles"
          className="absolute inset-0 h-full w-full object-cover opacity-45"
        />
        <div className="absolute inset-0 bg-gradient-to-br from-slate-950/95 via-indigo-950/85 to-teal-950/70" />
        <div className="relative z-10 grid gap-6 p-7 md:p-10 lg:grid-cols-12">
          <div className="lg:col-span-8">
            <div className="inline-flex items-center gap-2 rounded-full bg-teal-400/15 px-3 py-1 text-xs font-semibold text-teal-300 ring-1 ring-teal-400/40 backdrop-blur">
              Oryza Genus QTLome &middot; IRGSP-1.0 Nipponbare &middot; PGDD 2.0 (Osat) &middot; Global Pedigrees
            </div>
            <h1 className="mt-3 text-3xl font-black tracking-tight md:text-5xl">
              RiceQTLdb
            </h1>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-200">
              Harmonized <em>Oryza</em> genomics platform uniting <strong>35,126</strong> GWAS &amp; linkage loci,{' '}
              <strong>1,442</strong> physical Meta-QTLs, <strong>4,363</strong> FunRiceGenes cloned genes,{' '}
              <strong>35,627</strong> EBI RNA-seq expression profiles, <strong>76</strong> global cultivar pedigrees,
              and 100% verified <strong>PGDD 2.0</strong> pangenome &amp; synteny links.
            </p>

            <form
              onSubmit={(e) => { e.preventDefault(); if (q.trim()) navigate(`/search?q=${encodeURIComponent(q.trim())}`) }}
              className="mt-5 flex max-w-2xl flex-wrap gap-2"
            >
              <div className="relative flex-1 min-w-[240px]">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                  placeholder="Search Chr03:16.5-17.0 Mb, Os03g0407400, GS3, sd1, Grain length..."
                  className="w-full rounded-xl bg-white py-3 pl-10 pr-4 text-sm text-slate-900 shadow-lg focus:outline-none focus:ring-2 focus:ring-teal-400"
                />
              </div>
              <button type="submit" className="rounded-xl bg-teal-400 px-6 py-3 text-sm font-bold text-slate-950 shadow-lg transition hover:bg-teal-300">
                Search
              </button>
            </form>

            <div className="mt-3 flex flex-wrap gap-1.5">
              {CHIPS.map((ch) => (
                <button
                  key={ch.q}
                  onClick={() => navigate(`/search?q=${encodeURIComponent(ch.q)}`)}
                  className="rounded-full bg-white/10 px-3 py-1 text-xs text-slate-100 backdrop-blur transition hover:bg-teal-400/30"
                >
                  {ch.label}
                </button>
              ))}
            </div>
          </div>

          {/* Right-hand Quick Launch Glass Panel */}
          <div className="flex flex-col justify-between rounded-2xl border border-white/15 bg-white/5 p-5 backdrop-blur-md lg:col-span-4">
            <div>
              <div className="text-[11px] font-bold uppercase tracking-widest text-teal-300">Quick Launch</div>
              <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
                <Link to="/manhattan" className="rounded-xl bg-white/10 p-2.5 font-semibold hover:bg-teal-500/30">Manhattan Plot &rarr;</Link>
                <Link to="/pedigree" className="rounded-xl bg-white/10 p-2.5 font-semibold hover:bg-teal-500/30">Global Pedigrees &rarr;</Link>
                <Link to="/pangenome" className="rounded-xl bg-white/10 p-2.5 font-semibold hover:bg-teal-500/30">PGDD Pangenome &rarr;</Link>
                <Link to="/synteny" className="rounded-xl bg-white/10 p-2.5 font-semibold hover:bg-teal-500/30">Synteny Search &rarr;</Link>
                <Link to="/linkage-maps" className="rounded-xl bg-white/10 p-2.5 font-semibold hover:bg-teal-500/30">Linkage Maps &rarr;</Link>
                <Link to="/expression" className="rounded-xl bg-white/10 p-2.5 font-semibold hover:bg-teal-500/30">RNA-seq Atlas &rarr;</Link>
              </div>
            </div>
            <div className="mt-4 border-t border-white/10 pt-3 text-[11px] text-slate-300">
              Landmark donors: <strong>IR8</strong> (<em>sd1</em>) &middot; <strong>FR13A</strong> (<em>Sub1A</em>) &middot; <strong>Nipponbare</strong> &middot; <strong>Koshihikari</strong> &middot; <strong>Basmati 370</strong>
            </div>
          </div>
        </div>
      </section>

      {/* KPI Deck */}
      <section className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-6">
        {kpis.map((k) => (
          <div key={k.label} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition hover:shadow-md dark:border-slate-800 dark:bg-slate-900">
            <div className={`inline-block h-1.5 w-10 rounded-full bg-gradient-to-r ${k.tone}`} />
            <div className="mt-2 text-2xl font-black tracking-tight">{k.value}</div>
            <div className="text-xs font-semibold text-slate-700 dark:text-slate-200">{k.label}</div>
            <div className="mt-0.5 text-[11px] text-slate-500">{k.sub}</div>
          </div>
        ))}
      </section>

      {/* Live Trait-Category Chart + PGDD Promo */}
      <section className="grid gap-5 lg:grid-cols-12">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 lg:col-span-7">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-sm font-bold">Loci Distribution by Trait Category</h2>
            <Link to="/trait-atlas" className="text-xs font-semibold text-teal-700 hover:underline dark:text-teal-400">Open Trait Atlas &rarr;</Link>
          </div>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={catData} layout="vertical" margin={{ left: 10, right: 16 }}>
                <XAxis type="number" tick={{ fontSize: 10 }} />
                <YAxis type="category" dataKey="category" width={130} tick={{ fontSize: 10 }} />
                <Tooltip />
                <Bar dataKey="total" radius={[0, 6, 6, 0]}>
                  {catData.map((_, i) => <Cell key={i} fill={BAR_COLORS[i % BAR_COLORS.length]} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
        <div className="flex flex-col justify-between lg:col-span-5">
          <PgddPromo />
        </div>
      </section>

      {/* Complete 15-Module Workspace Grid */}
      <section>
        <h2 className="mb-3 text-xs font-bold uppercase tracking-widest text-slate-500">All Analysis &amp; Exploration Modules ({modules.length})</h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {modules.map((m) => {
            const Icon = m.icon
            return (
              <Link
                key={m.to}
                to={m.to}
                className="group rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition hover:-translate-y-0.5 hover:border-teal-400 hover:shadow-md dark:border-slate-800 dark:bg-slate-900"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-50 text-teal-700 transition group-hover:bg-teal-500 group-hover:text-white dark:bg-teal-950 dark:text-teal-300">
                      <Icon className="h-4 w-4" />
                    </div>
                    <div className="font-bold text-slate-900 dark:text-white">{m.title}</div>
                  </div>
                  <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-600 dark:bg-slate-800 dark:text-slate-300">{m.tag}</span>
                </div>
                <p className="mt-2 text-xs leading-relaxed text-slate-600 dark:text-slate-400">{m.desc}</p>
              </Link>
            )
          })}
        </div>
      </section>
    </div>
  )
}
