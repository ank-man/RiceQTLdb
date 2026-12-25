import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Search, Disc, Flame, ArrowLeftRight, Dna, Layers, Share2, Database, BookOpen } from 'lucide-react'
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

export default function HomePage() {
  const [sum, setSum] = useState<Summary | null>(null)
  const [q, setQ] = useState('')
  const navigate = useNavigate()
  const heroImg = `${import.meta.env.BASE_URL}images/rice-hero.jpg`

  useEffect(() => {
    fetchJson<Summary>('summary.json').then(setSum)
  }, [])

  const c = sum?.counts || {}
  const kpis = [
    { label: 'Curated Loci', value: (c.total_records || 35126).toLocaleString(), sub: 'GWAS Atlas + OA QTL', tone: 'from-teal-500 to-emerald-600' },
    { label: 'Physical Meta-QTLs', value: (c.mqtl || 1442).toLocaleString(), sub: `${c.mqtl_high_conf || 380} High Confidence`, tone: 'from-indigo-500 to-blue-600' },
    { label: 'FunRiceGenes Cloned', value: (c.cloned_genes || 4363).toLocaleString(), sub: 'RAP-DB + MSU verified', tone: 'from-amber-500 to-orange-600' },
    { label: 'RNA-seq Expression', value: '35,627', sub: 'EBI E-MTAB-2039 (9 tissues)', tone: 'from-rose-500 to-pink-600' },
    { label: 'Genomic Hotspots', value: (c.hotspots || 67).toLocaleString(), sub: '1 Mb multi-study windows', tone: 'from-violet-500 to-purple-600' },
    { label: 'Indexed Literature', value: (c.papers_indexed || 1950).toLocaleString(), sub: 'Oryza genus studies', tone: 'from-cyan-500 to-sky-600' },
  ]

  const modules = [
    { to: '/search', title: 'Multi-Facet Search', desc: 'Filter by Chr:Mb interval, RAP/MSU ID, gene symbol, trait, category, min -log10(P) & CSV export.', icon: Search },
    { to: '/expression', title: 'RNA-seq Expression Atlas', desc: 'Real EBI E-MTAB-2039 developmental TPM heatmap across 9 tissues + Yanai τ specificity.', icon: Flame },
    { to: '/circos', title: '12-Chromosome Circos', desc: 'Interactive circular rice genome with QTL, GWAS, Meta-QTL, hotspot & shared-trait chords.', icon: Disc },
    { to: '/convert', title: 'Assembly & ID Converter', desc: 'Convert IRGSP-1.0, MSU7, MH63, ZS97 & R498 coordinates plus RAP ↔ MSU ↔ PGDD IDs.', icon: ArrowLeftRight },
    { to: '/trait-atlas', title: 'SSBP Trait-QTL Atlas', desc: 'Category tree, trait cards, 12-chr distribution & 500 kb pleiotropy profiles.', icon: Layers },
    { to: '/network', title: 'Trait–Meta-QTL–Gene Network', desc: 'Interactive circular & clustered network connecting high-confidence Meta-QTLs to cloned genes.', icon: Share2 },
    { to: '/genes', title: 'FunRiceGenes Cloned Genes', desc: '4,363 functionally characterized rice genes with RAP-DB, MSU, Ensembl & PGDD badges.', icon: Dna },
    { to: '/gwas', title: 'GWAS & Linkage QTL Browsers', desc: 'Searchable, sortable tables of 35,126 loci across 569 traits and 248 studies.', icon: Database },
    { to: '/literature', title: 'Oryza Genus Literature', desc: '1,950 indexed Oryza sativa, O. rufipogon, O. glaberrima & O. nivara QTL/GWAS papers.', icon: BookOpen },
  ]

  return (
    <div className="space-y-6">
      {/* Real Oryza sativa Panicle Hero */}
      <section className="relative overflow-hidden rounded-3xl bg-slate-950 text-white shadow-xl">
        <img
          src={heroImg}
          alt="Harvested Oryza sativa rice panicles"
          className="absolute inset-0 h-full w-full object-cover opacity-40"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-slate-950/95 via-indigo-950/80 to-teal-950/60" />
        <div className="relative z-10 p-7 md:p-10">
          <div className="inline-flex items-center gap-2 rounded-full bg-teal-400/20 px-3 py-1 text-xs font-semibold text-teal-300 ring-1 ring-teal-400/40">
            Oryza Genus QTLome &middot; IRGSP-1.0 Nipponbare &middot; PGDD 2.0 (Osat) &middot; EBI Expression Atlas
          </div>
          <h1 className="mt-3 max-w-3xl text-3xl font-extrabold tracking-tight md:text-4xl">
            RiceQTLdb: Integrated Rice QTL, GWAS, FunRiceGenes &amp; Expression Atlas
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-slate-200">
            Harmonizing <strong>35,126</strong> NGDC GWAS Atlas &amp; Europe PMC open-access loci,{' '}
            <strong>1,442</strong> Goffinet &amp; Gerber Physical Meta-QTLs, <strong>4,363</strong> FunRiceGenes cloned genes,{' '}
            <strong>35,627</strong> developmental RNA-seq expression profiles, and 100% verified PGDD 2.0 synteny links.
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
                placeholder="Try Chr03:16.5-17.0 Mb, Os03g0407400, GS3, sd1, Grain length..."
                className="w-full rounded-xl bg-white py-3 pl-10 pr-4 text-sm text-slate-900 shadow-lg focus:outline-none focus:ring-2 focus:ring-teal-400"
              />
            </div>
            <button type="submit" className="rounded-xl bg-teal-400 px-6 py-3 text-sm font-bold text-slate-950 shadow-lg hover:bg-teal-300">
              Search RiceQTLdb
            </button>
          </form>

          <div className="mt-3 flex flex-wrap gap-2">
            {CHIPS.map((ch) => (
              <button
                key={ch.q}
                onClick={() => navigate(`/search?q=${encodeURIComponent(ch.q)}`)}
                className="rounded-full bg-white/10 px-3 py-1 text-xs text-slate-100 backdrop-blur hover:bg-white/20"
              >
                {ch.label}
              </button>
            ))}
          </div>
          <div className="mt-4 text-[10px] text-slate-400">
            Photo: Wikimedia Commons (<em>File:Abgeerntete Reispflanzen mit Reis-Rispen.jpg</em>)
          </div>
        </div>
      </section>

      {/* KPI Deck */}
      <section className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-6">
        {kpis.map((k) => (
          <div key={k.label} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <div className={`inline-block h-1.5 w-10 rounded-full bg-gradient-to-r ${k.tone}`} />
            <div className="mt-2 text-2xl font-extrabold tracking-tight">{k.value}</div>
            <div className="text-xs font-semibold text-slate-700 dark:text-slate-200">{k.label}</div>
            <div className="mt-0.5 text-[11px] text-slate-500">{k.sub}</div>
          </div>
        ))}
      </section>

      {/* PGDD 2.0 Banner */}
      <PgddPromo />

      {/* Module Grid */}
      <section>
        <h2 className="mb-3 text-sm font-bold uppercase tracking-wider text-slate-500">Analysis &amp; Exploration Modules</h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {modules.map((m) => {
            const Icon = m.icon
            return (
              <Link
                key={m.to}
                to={m.to}
                className="group rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition hover:-translate-y-0.5 hover:border-teal-400 hover:shadow-md dark:border-slate-800 dark:bg-slate-900"
              >
                <div className="flex items-center gap-3">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-50 text-teal-700 group-hover:bg-teal-500 group-hover:text-white dark:bg-teal-950 dark:text-teal-300">
                    <Icon className="h-4 w-4" />
                  </div>
                  <div className="font-bold text-slate-900 dark:text-white">{m.title}</div>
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
