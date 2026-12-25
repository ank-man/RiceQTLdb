import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Legend } from 'recharts'
import { fetchJson } from '../lib/data'
import PgddPromo from '../components/PgddPromo'

interface TraitEntry {
  trait: string; category: string; total_records: number; qtl_count: number; gwas_count: number
  study_count: number; mqtl_count: number; by_chr: Record<string, number>; cloned_genes: string[]
  top_mqtls: { id: string; chr: string; pos_mb: string; ci: string; studies: number; genes: string }[]
}
interface PleioChr { chromosome: string; single_trait_loci: number; pleiotropic_2_3: number; pleiotropic_4plus: number }

export default function TraitAtlasPage() {
  const [atlas, setAtlas] = useState<Record<string, TraitEntry>>({})
  const [pleio, setPleio] = useState<PleioChr[]>([])
  const [cat, setCat] = useState('ALL')
  const [selected, setSelected] = useState('')

  useEffect(() => {
    Promise.all([fetchJson<Record<string, TraitEntry>>('trait_atlas.json'), fetchJson<PleioChr[]>('pleiotropy_chr.json')]).then(([a, p]) => {
      setAtlas(a); setPleio(p)
      const first = Object.keys(a)[0]
      if (first) setSelected(first)
    })
  }, [])

  const traits = useMemo(() => Object.values(atlas).filter((t) => cat === 'ALL' || t.category === cat), [atlas, cat])
  const cats = useMemo(() => ['ALL', ...Array.from(new Set(Object.values(atlas).map((t) => t.category)))], [atlas])
  const cur = atlas[selected] || traits[0]
  const chrBars = cur ? Object.entries(cur.by_chr).map(([chr, count]) => ({ chr, count })) : []

  return (
    <div className="space-y-6">
      <div className="rounded-2xl bg-gradient-to-r from-indigo-950 via-slate-900 to-teal-950 p-5 text-white">
        <h1 className="text-xl font-bold">SSBP-Style Rice Trait-QTL &amp; 500 kb Pleiotropy Atlas</h1>
        <p className="mt-1 text-xs text-slate-300">Explore {Object.keys(atlas).length} major Oryza traits across 10 categories, chromosomal distributions, top Meta-QTLs, and 500 kb pleiotropic hotspots.</p>
      </div>

      <div className="grid gap-5 lg:grid-cols-12">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900 lg:col-span-4">
          <select value={cat} onChange={(e) => setCat(e.target.value)} className="mb-3 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs dark:border-slate-700 dark:bg-slate-800">
            {cats.map((c) => <option key={c} value={c}>{c === 'ALL' ? 'All Trait Categories' : c}</option>)}
          </select>
          <div className="max-h-[460px] space-y-1 overflow-y-auto pr-1">
            {traits.map((t) => (
              <button
                key={t.trait}
                onClick={() => setSelected(t.trait)}
                className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-xs ${
                  cur?.trait === t.trait ? 'bg-teal-500 text-slate-950 font-bold' : 'hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                <span className="truncate">{t.trait}</span>
                <span className="ml-2 shrink-0 rounded bg-black/10 px-1.5 py-0.5 font-mono text-[10px]">{t.total_records}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-5 lg:col-span-8">
          {cur && (
            <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="text-[11px] font-semibold uppercase text-teal-600">{cur.category}</div>
                  <h2 className="text-xl font-bold">{cur.trait}</h2>
                </div>
                <Link to={`/search?q=${encodeURIComponent(cur.trait)}`} className="rounded-lg bg-teal-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-teal-700">
                  Browse All {cur.total_records} Loci
                </Link>
              </div>
              <div className="mt-3 grid grid-cols-4 gap-2 text-center text-xs">
                <div className="rounded-lg bg-slate-50 p-2 dark:bg-slate-800"><div className="text-lg font-bold">{cur.gwas_count}</div>GWAS</div>
                <div className="rounded-lg bg-slate-50 p-2 dark:bg-slate-800"><div className="text-lg font-bold">{cur.qtl_count}</div>QTL</div>
                <div className="rounded-lg bg-slate-50 p-2 dark:bg-slate-800"><div className="text-lg font-bold">{cur.mqtl_count}</div>Meta-QTL</div>
                <div className="rounded-lg bg-slate-50 p-2 dark:bg-slate-800"><div className="text-lg font-bold">{cur.study_count}</div>Studies</div>
              </div>
              <div className="mt-4 h-52">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chrBars}>
                    <XAxis dataKey="chr" tick={{ fontSize: 10 }} />
                    <YAxis tick={{ fontSize: 10 }} />
                    <Tooltip />
                    <Bar dataKey="count" fill="#0d9488" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
              {cur.cloned_genes.length > 0 && (
                <div className="mt-3 flex flex-wrap items-center gap-1.5 text-xs">
                  <span className="font-semibold text-slate-500">Co-localized FunRiceGenes:</span>
                  {cur.cloned_genes.map((g) => (
                    <Link key={g} to={`/search?q=${encodeURIComponent(g)}`} className="rounded-full bg-amber-100 px-2.5 py-0.5 font-semibold text-amber-800 hover:bg-amber-200 dark:bg-amber-900/40 dark:text-amber-300">
                      {g}
                    </Link>
                  ))}
                </div>
              )}
            </div>
          )}

          <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <h3 className="mb-2 text-sm font-bold">500 kb Chromosomal Pleiotropy Distribution (Chr01–Chr12)</h3>
            <div className="h-56">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={pleio}>
                  <XAxis dataKey="chromosome" tick={{ fontSize: 10 }} />
                  <YAxis tick={{ fontSize: 10 }} />
                  <Tooltip />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                  <Bar dataKey="single_trait_loci" name="Single-trait (1)" stackId="a" fill="#94a3b8" />
                  <Bar dataKey="pleiotropic_2_3" name="Pleiotropic (2-3 traits)" stackId="a" fill="#0d9488" />
                  <Bar dataKey="pleiotropic_4plus" name="Highly Pleiotropic (4+ traits)" stackId="a" fill="#4f46e5" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      </div>

      <PgddPromo />
    </div>
  )
}
