// Oryza sativa reference assembly. Chromosome lengths are those of Nipponbare reference genome, IRGSP-1.0 (GCF_001433935.1).
//
// Every position on the site is shown on this assembly; each record also keeps the position its study
// published, in the column beside it, so nothing is lost to the projection.

export interface Assembly {
  accession: string
  name: string
  cultivar: string
  year: number
  /** The reference everything is shown on. */
  primary: boolean
  lengths: Record<string, number>
}

export const ASSEMBLIES: Record<string, Assembly> = {
  'IRGSP-1.0': {
    accession: 'GCF_001433935.1',
    name: 'IRGSP-1.0',
    cultivar: 'IRGSP-1.0',
    year: 0,
    primary: true,
    lengths: {
      '1': 43270923,
      '2': 35937250,
      '3': 36413819,
      '4': 35502694,
      '5': 29958434,
      '6': 31248787,
      '7': 29697621,
      '8': 28443022,
      '9': 23012720,
      '10': 23207287,
      '11': 29021106,
      '12': 27531856
    },
  },
}

/** The assembly every position on the site is on. */
export const DEFAULT_ASSEMBLY = 'IRGSP-1.0'

export function assemblyFor(name?: string | null): Assembly | null {
  if (!name) return ASSEMBLIES[DEFAULT_ASSEMBLY] ?? null
  return ASSEMBLIES[name.trim()] ?? null
}

/** How far the same coordinate sits apart on two assemblies, when both are known. */
export function lengthDelta(a: string, b: string, chromosome: string): number | null {
  const x = assemblyFor(a), y = assemblyFor(b)
  if (!x || !y) return null
  const la = x.lengths[chromosome], lb = y.lengths[chromosome]
  return la && lb ? lb - la : null
}

export function sameAssembly(a?: string | null, b?: string | null): boolean {
  if (!a || !b) return true
  return a.trim() === b.trim()
}
