import { useEffect, useState } from 'react'
import { loadPgdd, pgddOsatGeneUrl } from '../lib/externalLinks'

export default function PgddGeneBadge({ geneId }: { geneId: string }) {
  const [url, setUrl] = useState<string | null>(null)
  useEffect(() => {
    let alive = true
    loadPgdd().then(() => {
      if (alive) setUrl(pgddOsatGeneUrl(geneId))
    })
    return () => { alive = false }
  }, [geneId])
  if (!url) return null
  return (
    <a
      href={url}
      target="_blank"
      rel="noreferrer"
      title={`Open ${geneId} in PGDD 2.0 (Osat) synteny & duplication viewer`}
      className="inline-flex items-center rounded bg-indigo-100 px-1.5 py-0.5 text-[10px] font-semibold text-indigo-800 hover:bg-indigo-200 dark:bg-indigo-900/50 dark:text-indigo-200"
    >
      PGDD
    </a>
  )
}
