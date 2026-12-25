import { ExternalLink } from 'lucide-react'
import { PGDD, PGDD_PARTNERS, pgddDotplotUrl, pgddRiparianUrl } from '../lib/externalLinks'

export default function PgddPromo() {
  const logo = `${import.meta.env.BASE_URL}images/logos/pgdd.png`
  return (
    <div className="rounded-2xl border border-indigo-200/80 bg-gradient-to-r from-indigo-950 via-slate-900 to-teal-950 p-5 text-white shadow-md dark:border-indigo-800/60">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <img src={logo} alt="PGDD 2.0" className="h-11 w-11 rounded-xl bg-white p-1.5 shadow" />
          <div>
            <div className="text-[11px] font-semibold uppercase tracking-wider text-teal-300">
              Companion Comparative Genomics &middot; PGDD 2.0 (Osat)
            </div>
            <h3 className="text-base font-bold">Rice Collinear Synteny &amp; Whole-Genome Duplication</h3>
            <p className="text-xs text-slate-300">
              All 35,695 IRGSP-1.0 genes are verified in PGDD 2.0 (<code className="text-teal-300">Osat</code>). Compare rice QTL blocks against sorghum, maize, wheat &amp; millet.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          {PGDD_PARTNERS.map(([code, name]) => (
            <a
              key={code}
              href={pgddDotplotUrl(code)}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 rounded-lg bg-white/10 px-3 py-1.5 text-xs font-medium text-teal-100 hover:bg-white/20"
            >
              Osat vs {code} <ExternalLink className="h-3 w-3" />
            </a>
          ))}
          <a
            href={pgddRiparianUrl('Sorbi')}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 rounded-lg bg-teal-500 px-3 py-1.5 text-xs font-semibold text-slate-950 hover:bg-teal-400"
          >
            Riparian Plot <ExternalLink className="h-3 w-3" />
          </a>
          <a
            href={PGDD}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 rounded-lg border border-white/20 px-3 py-1.5 text-xs text-white hover:bg-white/10"
          >
            PGDD 2.0
          </a>
        </div>
      </div>
    </div>
  )
}
