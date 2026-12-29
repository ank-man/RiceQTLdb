import { FormEvent, useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { BarChart3, Check, Copy, Dna, Download, GitBranch, Map as MapIcon, Search, Sprout } from 'lucide-react'
import { dataUrl } from '../lib/dataUrl'
import NewsList from '../components/NewsList'
import { useNews } from '../lib/news'

import RicePaddy from '../components/RicePaddy'
import ChromosomeFigure from '../components/ChromosomeFigure'

const BASE = import.meta.env.BASE_URL

// Where to start: worked examples that exist in this database.
const TASKS = [
  { icon: Dna, title: "Does my QTL cover a known gene?", text: "Cloned rice genes with their function, evidence and the QTL that overlap them.", to: "/data/cloned-genes", example: "GS3, Gn1a, DRO1 and others" },
  { icon: Sprout, title: "Plant height and sd1", text: "What maps around the semi-dwarf gene of the Green Revolution.", to: "/search?q=1%3A38.2-38.6%20Mb", example: "1:38.2-38.6 Mb" },
  { icon: BarChart3, title: "Grain quality at Waxy", text: "Genes around Waxy ranked by expression in the developing grain.", to: "/expression?region=6%3A1700000-1830000&label=Waxy%20locus&trait=Grain%20composition%20and%20quality", example: "chromosome 6, 1.7-1.8 Mb" },
  { icon: MapIcon, title: "Stem strength and lodging", text: "Stem thickness and diameter are the most often placed rice traits here.", to: "/search?q=Stem%20thickness", example: "stem thickness loci" },
  { icon: GitBranch, title: "Rice family trees", text: "Pedigrees from Sri Lankan breeding and other published rice crosses.", to: "/pedigree", example: "1,269 lines" },
  { icon: Download, title: "Work offline", text: "Loci, cloned genes and expression QTL as plain CSV.", to: "/downloads", example: "all rice tables" },
]

const EXAMPLES = ["Heading date", "Plant height", "Stem thickness", "Os01g0100100", "1:2.9-10.8 Mb"]

const CITATION = 'RiceQTLdb v1.0: a curated database of rice QTL, GWAS associations and meta-QTL on the IRGSP-1.0 genome, part of the PlantQTLdb consortium. https://chibba.agtec.uga.edu/PlantQTLdb (manuscript in preparation; until it appears, please cite the original studies and RAP-DB).'

type Stats = { qtl: number; gwas: number; mqtl: number; placed: number; studies: number; traits: [string, number][]; cloned: number; pubs: number }
const EMPTY: Stats = { qtl: 0, gwas: 0, mqtl: 0, placed: 0, studies: 0, traits: [], cloned: 0, pubs: 0 }

export default function Home() {
  const news = useNews()
  const [loaded, setStats] = useState<Stats | null>(null)
  const stats = loaded ?? EMPTY
  const navigate = useNavigate()
  const [q, setQ] = useState('')
  const [copied, setCopied] = useState(false)
  const [hs, setHs] = useState<{ n_hotspots: number; by_chromosome: Record<string, number> } | null>(null)
  const [ped, setPed] = useState<{ n_lines: number; n_edges: number; n_founders_labelled: number;
    max_generations: number; top_founders: { founder: string; lines: number }[] } | null>(null)
  useEffect(() => { fetch(dataUrl('home_stats.json')).then((r) => r.json()).then(setStats).catch(() => {}) }, [])
  useEffect(() => { fetch(`${BASE}data/hotspots_summary.json`).then((r) => r.json()).then(setHs).catch(() => {}) }, [])
  useEffect(() => { fetch(`${BASE}data/pedigree_summary.json`).then((r) => r.json()).then(setPed).catch(() => {}) }, [])

  const onSearch = (e: FormEvent) => {
    e.preventDefault()
    navigate(q.trim() ? `/search?q=${encodeURIComponent(q.trim())}` : '/search')
  }
  const copyCitation = async () => {
    try { await navigator.clipboard.writeText(CITATION); setCopied(true); setTimeout(() => setCopied(false), 1800) } catch {}
  }
  const n = (v: number) => (!loaded ? '…' : v.toLocaleString())

  const sceneCounts = Object.fromEntries(stats.traits)
  const below = (<><dl className="grid grid-cols-2 gap-x-6 gap-y-4 xl:grid-cols-[repeat(4,auto)]">
        {([['QTL', stats.qtl, '/search?type=QTL'], ['GWAS loci', stats.gwas, '/search?type=GWAS'], ['Meta-QTL', stats.mqtl, '/data/metaqtl'], ['Cloned genes', stats.cloned, '/data/cloned-genes']] as [string, number | undefined, string][]).map(([l, v, to]) => (
          <Link key={l} to={to} className="group"><dd className="font-serif text-3xl font-bold tabular-nums">{n(v as number)}</dd><dt className="text-[15px] opacity-85 group-hover:underline">{l}</dt></Link>
        ))}
      </dl>
      <p className="flex flex-wrap items-center gap-x-4 text-[15px]"><span className="opacity-80">Try</span>
        {EXAMPLES.map((t) => <button key={t} onClick={() => navigate(`/search?q=${encodeURIComponent(t)}`)} className="py-1.5 underline decoration-current/40 underline-offset-4 hover:decoration-current">{t}</button>)}
      </p></>)

  return (
    <div className="-mx-4 -mt-6 sm:-mx-6 lg:-mx-10 lg:-mt-8 2xl:-mx-14">
      <section className="relative">
        <div className="relative z-10 bg-[#fdf6df] px-5 pb-6 pt-10 sm:px-8 lg:absolute lg:left-12 lg:top-10 lg:w-[36%] lg:max-w-xl lg:bg-transparent lg:p-0">
              <h1 className="font-serif text-4xl font-normal leading-[1.06] text-wheat-900 sm:text-5xl xl:text-[3.7rem]">Rice loci, from water to grain</h1>
              <p className="mt-4 max-w-xl text-lg text-wheat-800">{`Search ${n(stats.qtl + stats.gwas)} published loci on Nipponbare, beside ${n(stats.cloned)} genes whose function is known.`}</p>
              <form onSubmit={onSearch} className="mt-6 flex max-w-xl overflow-hidden rounded-md bg-white shadow-[0_2px_0_rgba(0,0,0,.25)]">
                <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Trait, gene, marker or region" aria-label="Search RiceQTLdb" className="h-14 min-w-0 flex-1 bg-transparent px-4 text-lg text-wheat-900 outline-none" />
                <button type="submit" className="flex w-16 items-center justify-center bg-[#0c3b3a] text-white" aria-label="Search"><Search className="h-6 w-6" /></button>
              </form>
        </div>
        <RicePaddy counts={sceneCounts} />
        <div className="space-y-4 bg-[#0c3b3a] px-5 py-8 text-white sm:px-8 lg:px-12"><div className="grid gap-6 lg:grid-cols-2 lg:items-end">{below}</div></div>
      </section>
      <div className="mx-auto max-w-[1600px] space-y-16 px-5 py-14 sm:px-8 lg:px-12">
      <section>
        <h2 className="font-serif text-3xl font-bold text-wheat-900">Twelve chromosomes, terraced</h2>
        <p className="mb-6 mt-2 max-w-3xl text-lg text-wheat-600">The higher the terrace wall, the more independent studies mapped a trait to that megabase. Select a stretch to open its loci.</p>
        <ChromosomeFigure kind="terrace" />
      </section>
      <section>
        <h2 className="font-serif text-3xl font-bold text-wheat-900">Start with a question</h2>
        <div className="mt-6 grid gap-x-12 gap-y-9 md:grid-cols-2 xl:grid-cols-3">
          {TASKS.map(({ title, text, to, example }) => (
            <div key={title} className="border-t-[3px] border-wheat-900 pt-3"><h3 className="font-serif text-xl font-bold text-wheat-900">{title}</h3><p className="mt-1 text-wheat-700">{text}</p><Link to={to} className="mt-2 inline-block py-1 font-semibold text-green-700 underline underline-offset-4 hover:text-green-900">{example}</Link></div>
          ))}
        </div>
      </section>

      <section>
        <h2 className="font-serif text-3xl font-bold text-wheat-900">All trait groups</h2>
        <ul className="mt-4 columns-1 gap-12 sm:columns-2 xl:columns-3">
          {stats.traits.map(([name, count]) => (
            <li key={name} className="break-inside-avoid border-b border-wheat-200"><Link to={`/search?trait=${encodeURIComponent(name)}`} className="flex justify-between gap-4 py-2 hover:underline"><span>{name}</span><span className="tabular-nums text-wheat-600">{count.toLocaleString()}</span></Link></li>
          ))}
        </ul>
      </section>

      {/* PGDD */}
      <section className="flex flex-col items-start gap-5 rounded-2xl border border-green-200 bg-green-50 p-6 sm:flex-row sm:items-center">
        <img src={`${BASE}images/logos/pgdd.png`} alt="PGDD 2.0" className="h-14 w-auto rounded-lg bg-white p-2" loading="lazy" />
        <div className="flex-1">
          <h2 className="text-lg font-bold text-wheat-900">Rice as the reference grass</h2>
          <p className="mt-1 text-sm leading-relaxed text-wheat-700">
            Rice kept much of the gene order that the grasses inherited, which makes it a good starting point for finding the matching gene in sorghum, maize or Brachypodium. Gene cards load those matches from PGDD 2.0.
          </p>
        </div>
        <a className="btn" href="https://chibba.agtec.uga.edu/" target="_blank" rel="noreferrer">Visit PGDD 2.0</a>
      </section>

      {/* WHAT IS IN HERE */}
      <section>
        <div className="flex items-end justify-between">
          <h2 className="text-2xl font-bold text-wheat-900">Inside RiceQTLdb</h2>
          <Link to="/downloads" className="text-sm font-semibold text-green-700 hover:underline">Every table as CSV</Link>
        </div>
        <div className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {([
            ['Mapped loci', `${n(stats.qtl + stats.gwas)} QTL and GWAS associations from ${n(stats.pubs)} publications, each with its trait as published, population, method, and interval on IRGSP-1.0`, '/data/qtl'],
            ['Meta-QTL', `${n(stats.mqtl)} loci agreed on by several independent studies, fitted from the records themselves, with the genes inside each one`, '/data/metaqtl'],
            ['Hotspots', `${hs ? n(hs.n_hotspots) : '—'} regions carrying more independent studies than chance allows, tested by permutation`, '/hotspots'],
            ['Pedigree', ped && ped.n_lines > 0
              ? `${n(ped.n_lines)} cultivars and breeding lines, ${n(ped.n_edges)} parent links, up to ${ped.max_generations} generations deep, with ${n(ped.n_founders_labelled)} lines whose own parents are unrecorded`
              : 'Who every cultivar descends from, and how related two lines are', '/pedigree'],
            ['Synteny and duplication', 'Every gene placed in sorghum, maize, Brachypodium and other grasses through PGDD 2.0', '/synteny'],
          ] as [string, string, string][]).map(([title, text, to]) => (
            <Link key={title} to={to} className="card card-hover">
              <h3 className="font-bold text-wheat-900">{title}</h3>
              <p className="mt-1 text-sm leading-relaxed text-wheat-600">{text}</p>
            </Link>
          ))}
        </div>
        {ped && ped.top_founders?.length > 1 && (
          <p className="mt-4 text-sm text-wheat-600">
            {ped.top_founders[0].founder} and {ped.top_founders[1].founder} recur most often, behind {n(ped.top_founders[0].lines)} and {n(ped.top_founders[1].lines)} lines.{' '}
            <Link className="font-semibold text-green-700 hover:underline" to="/pedigree">Open the rice pedigrees</Link>
          </p>
        )}
      </section>

      <div className="grid gap-8 lg:grid-cols-2">
        {news.items.length > 0 && (
          <section>
            <h2 className="text-xl font-bold text-wheat-900">News</h2>
            <div className="card mt-4 px-5 py-1"><NewsList items={news.items.slice(0, 3)} /></div>
          </section>
        )}
        <section>
          <h2 className="text-xl font-bold text-wheat-900">How to cite</h2>
          <div className="card mt-4">
            <p className="text-sm leading-relaxed text-wheat-700">{CITATION}</p>
            <button className="btn-primary mt-4" onClick={copyCitation}>
              {copied ? <><Check className="h-4 w-4" /> Copied</> : <><Copy className="h-4 w-4" /> Copy citation</>}
            </button>
          </div>
        </section>
      </div>
      </div>
    </div>
  )
}
