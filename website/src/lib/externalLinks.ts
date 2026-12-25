import { fetchJson } from './data'

export const PGDD = 'https://chibba.agtec.uga.edu'

export const PGDD_PARTNERS: [string, string][] = [
  ['Sorbi', 'sorghum (Sorghum bicolor)'],
  ['Zmay', 'maize (Zea mays)'],
  ['Triae', 'bread wheat (Triticum aestivum)'],
  ['Sita', 'foxtail millet (Setaria italica)'],
]

interface PgddOsat {
  genome: string
  n: number
  rap_suffix: Record<string, number>
}

let pgddP: Promise<PgddOsat | null> | null = null
let pgddData: PgddOsat | null = null

export function loadPgdd(): Promise<PgddOsat | null> {
  if (!pgddP) {
    pgddP = fetchJson<PgddOsat>('pgdd_osat.json')
      .then((d) => { pgddData = d; return d })
      .catch(() => null)
  }
  return pgddP
}

export function normalizeRapId(raw: string): string | null {
  const s = (raw || '').trim()
  const m = s.match(/^(?:Osat_)?(Os\d{2}g\d{7})(?:\.\d+)?$/i)
  if (m) return `Os${m[1].slice(2, 4)}g${m[1].slice(5)}`
  return null
}

export function pgddOsatGeneUrl(raw: string): string | null {
  const id = normalizeRapId(raw)
  if (!id) return null
  const suf = pgddData?.rap_suffix?.[id]
  return suf ? `${PGDD}/locus/gene/Osat_${id}.${suf}` : `${PGDD}/locus/gene/Osat_${id}`
}

export function pgddDotplotUrl(partner = 'Sorbi'): string {
  return `${PGDD}/dotplot/?sp1=Osat&sp2=${partner}`
}

export function pgddRiparianUrl(partner = 'Sorbi'): string {
  return `${PGDD}/riparian/?sp1=Osat&sp2=${partner}`
}

export function ensemblRiceGeneUrl(rapId: string): string {
  return `https://plants.ensembl.org/Oryza_sativa/Gene/Summary?g=${encodeURIComponent(rapId)}`
}

export function rapDbGeneUrl(rapId: string): string {
  return `https://rapdb.dna.affrc.go.jp/locus/?name=${encodeURIComponent(rapId)}`
}

export function funRiceGeneUrl(symbol: string): string {
  return `https://funricegenes.github.io/geneInfo.table.txt`
}
