import React, { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import {
  Compass, Search, Layers, Share2, Disc, Map, Flame, ArrowLeftRight,
  Database, Dna, BookOpen, BarChart3, Download, ExternalLink, Moon, Sun, Menu, X, Wheat,
} from 'lucide-react'

const SECTIONS = [
  {
    title: 'Explore',
    items: [
      { to: '/', label: 'Overview', icon: Compass },
      { to: '/search', label: 'Multi-Facet Search', icon: Search },
      { to: '/expression', label: 'RNA-seq Expression', icon: Flame },
      { to: '/convert', label: 'Assembly & ID Convert', icon: ArrowLeftRight },
    ],
  },
  {
    title: 'Visualizations',
    items: [
      { to: '/circos', label: '12-Chr Circos', icon: Disc },
      { to: '/manhattan', label: 'Manhattan Plot', icon: BarChart3 },
      { to: '/trait-atlas', label: 'Trait-QTL Atlas', icon: Layers },
      { to: '/multi-trait', label: 'Multi-Trait QTLs', icon: Layers },
      { to: '/network', label: 'Pleiotropy Network', icon: Share2 },
      { to: '/map', label: 'Genome Map', icon: Map },
    ],
  },
  {
    title: 'Genomics & Pedigree',
    items: [
      { to: '/pedigree', label: 'Global Pedigree (76)', icon: Share2 },
      { to: '/pangenome', label: 'PGDD Pangenome', icon: Layers },
      { to: '/synteny', label: 'Synteny Search', icon: ExternalLink },
      { to: '/linkage-maps', label: 'Linkage Maps (cM)', icon: Map },
    ],
  },
  {
    title: 'Curated Records',
    items: [
      { to: '/gwas', label: 'GWAS Atlas (34.7k)', icon: Database },
      { to: '/qtl', label: 'Linkage QTLs', icon: Database },
      { to: '/metaqtl', label: 'Meta-QTLs (1,442)', icon: Flame },
      { to: '/hotspots', label: 'Hotspots (67)', icon: Flame },
      { to: '/genes', label: 'FunRiceGenes (4,363)', icon: Dna },
      { to: '/literature', label: 'Literature (1,950)', icon: BookOpen },
    ],
  },
  {
    title: 'Resources',
    items: [
      { to: '/statistics', label: 'Statistics', icon: BarChart3 },
      { to: '/downloads', label: 'Downloads & SQLite', icon: Download },
      { to: '/links', label: 'Useful Links & PGDD', icon: ExternalLink },
    ],
  },
]

export default function Layout({ children }: { children: React.ReactNode }) {
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const [dark, setDark] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)
  const [quickQ, setQuickQ] = useState('')

  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark)
  }, [dark])

  const onSearch = (e: React.FormEvent) => {
    e.preventDefault()
    if (quickQ.trim()) navigate(`/search?q=${encodeURIComponent(quickQ.trim())}`)
  }

  return (
    <div className="flex min-h-screen bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      {/* Persistent Left Sidebar (Distinct Workspace Architecture) */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-64 flex-col border-r border-slate-800 bg-slate-950 text-slate-200 transition-transform lg:static lg:translate-x-0 ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex items-center justify-between border-b border-slate-800 px-4 py-4">
          <Link to="/" className="flex items-center gap-2.5" onClick={() => setMobileOpen(false)}>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-teal-400 to-indigo-500 text-slate-950 shadow">
              <Wheat className="h-5 w-5" />
            </div>
            <div>
              <div className="text-base font-extrabold tracking-tight text-white">RiceQTLdb</div>
              <div className="text-[10px] font-medium uppercase tracking-wider text-teal-400">
                Oryza Genus &middot; IRGSP-1.0
              </div>
            </div>
          </Link>
          <button onClick={() => setMobileOpen(false)} className="rounded-lg p-1 text-slate-400 hover:bg-slate-800 lg:hidden">
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
          {SECTIONS.map((sec) => (
            <div key={sec.title}>
              <div className="mb-1.5 px-2.5 text-[10px] font-bold uppercase tracking-widest text-slate-500">
                {sec.title}
              </div>
              <div className="space-y-0.5">
                {sec.items.map((item) => {
                  const Icon = item.icon
                  const active = pathname === item.to
                  return (
                    <Link
                      key={item.to}
                      to={item.to}
                      onClick={() => setMobileOpen(false)}
                      className={`flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs font-medium transition-colors ${
                        active
                          ? 'bg-teal-500/20 text-teal-300 ring-1 ring-inset ring-teal-500/40'
                          : 'text-slate-300 hover:bg-slate-800/80 hover:text-white'
                      }`}
                    >
                      <Icon className="h-4 w-4 shrink-0 opacity-80" />
                      <span className="truncate">{item.label}</span>
                    </Link>
                  )
                })}
              </div>
            </div>
          ))}
        </nav>

        <div className="border-t border-slate-800 p-3 text-[11px] text-slate-400">
          <div className="flex items-center justify-between">
            <span>PGDD 2.0 (Osat)</span>
            <span className="rounded bg-teal-500/20 px-1.5 py-0.5 text-[10px] font-semibold text-teal-300">35,695</span>
          </div>
          <div className="mt-1 text-[10px] text-slate-500">IRGSP-1.0 &middot; FunRiceGenes &middot; EBI RNA-seq</div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex items-center justify-between gap-3 border-b border-slate-200 bg-white/90 px-4 py-2.5 backdrop-blur dark:border-slate-800 dark:bg-slate-900/90">
          <div className="flex flex-1 items-center gap-3">
            <button onClick={() => setMobileOpen(true)} className="rounded-lg p-1.5 text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800 lg:hidden">
              <Menu className="h-5 w-5" />
            </button>
            <form onSubmit={onSearch} className="relative w-full max-w-md">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                value={quickQ}
                onChange={(e) => setQuickQ(e.target.value)}
                placeholder="Search Chr03:16-18 Mb, Os03g0407400, GS3, sd1, Grain length..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-1.5 pl-9 pr-3 text-xs focus:border-teal-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800"
              />
            </form>
          </div>
          <button
            onClick={() => setDark((d) => !d)}
            className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
            title="Toggle dark mode"
          >
            {dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>
        </header>

        <main className="mx-auto w-full max-w-[1400px] flex-1 p-5">{children}</main>
      </div>
    </div>
  )
}
