/**
 * Everything that differs between the species databases built on this framework.
 * The rest of the site reads these constants; a new species is a new copy of this file plus its data.
 *
 * Written by PlantQTLome_shared/parity/port_site.py from species/rice.json - edit that, not this.
 */
export const SPECIES = {
  id: "rice",
  db: "RiceQTLdb",
  dbAccent: ["Rice", "QTL", "db"] as [string, string, string],
  version: "v1.0",
  tagline: "Curated rice QTL",
  latin: "Oryza sativa",
  common: "rice",
  commonPlural: "rice",
  /** Organ the trait-tissue rules call the harvested product. */
  seedOrgan: "grain",
  assembly: {
    "short": "IRGSP-1.0",
    "long": "Nipponbare reference genome, IRGSP-1.0 (GCF_001433935.1)",
    "url": "https://rapdb.dna.affrc.go.jp/"
  },
  chromosomes: ["1", "2", "3", "4", "5", "6", "7", "8", "9", "10", "11", "12"],
  /** Pseudomolecule lengths (bp), from the assembly's NCBI sequence report. */
  lengths: {
    "1": 43270923,
    "2": 35937250,
    "3": 36413819,
    "4": 35502694,
    "5": 29958434,
    "6": 31248787,
    "7": 29697621,
    "8": 28443022,
    "9": 23012720,
    "10": 23207287,
    "11": 29021106,
    "12": 27531856
  } as Record<string, number>,
  centromeres: {

  } as Record<string, number>,
  centromereNote: "",
  subgenomes: [] as string[],
  traitCategories: [
    'Fungal resistance',
    'Bacterial resistance',
    'Viral resistance',
    'Nematode resistance',
    'Insect resistance',
    'Parasitic plant resistance',
    'Drought tolerance',
    'Heat tolerance',
    'Cold tolerance',
    'Salt tolerance',
    'Waterlogging tolerance',
    'Nutrient use efficiency',
    'Lodging resistance',
    'Herbicide tolerance',
    'Yield',
    'Grain and seed morphology',
    'Grain quality and composition',
    'Phenology and maturity',
    'Plant morphology',
    'Root traits',
    'Physiology',
    'Reproductive biology',
    'Other',
  ] as const,
  traitColors: {
    "Yield": "#2e7d32",
    "Grain size and weight": "#c9973f",
    "Grain composition and quality": "#a16207",
    "Plant morphology": "#a05a2c",
    "Phenology and flowering": "#0f9178",
    "Root architecture": "#5d4037",
    "Fungal disease resistance": "#c62828",
    "Viral and bacterial resistance": "#7cb342",
    "Insect and nematode resistance": "#c2185b",
    "Abiotic stress tolerance": "#0e7490",
    "Physiology": "#5e35b1",
    "Other": "#94a3b8"
  } as Record<string, string>,
  traitClasses: {
    'Biotic stress': ['Fungal resistance', 'Bacterial resistance', 'Viral resistance', 'Nematode resistance', 'Insect resistance', 'Parasitic plant resistance'],
    'Abiotic stress': ['Drought tolerance', 'Heat tolerance', 'Cold tolerance', 'Salt tolerance', 'Waterlogging tolerance', 'Nutrient use efficiency', 'Lodging resistance', 'Herbicide tolerance'],
    'Yield and its components': ['Yield', 'Grain and seed morphology'],
    'Quality': ['Grain quality and composition'],
    'Development': ['Phenology and maturity', 'Plant morphology', 'Root traits', 'Physiology', 'Reproductive biology'],
    'Other': ['Other'],
  } as Record<string, string[]>,
  traitTissue: {
    "Yield": "grain",
    "Grain size and weight": "grain",
    "Grain composition and quality": "grain",
    "Plant morphology": "shoot",
    "Phenology and flowering": "shoot",
    "Root architecture": "root",
    "Fungal disease resistance": "leaf",
    "Viral and bacterial resistance": "leaf",
    "Insect and nematode resistance": "leaf",
    "Abiotic stress tolerance": "leaf",
    "Physiology": "leaf",
    "Other": "leaf"
  } as Record<string, string>,
  /** Gene models of the reference annotation. */
  geneId: /^Os\\d{2}g\\d{7}$/,
  pgdd: {
    url: 'https://chibba.agtec.uga.edu',
    code: "Osat",
    /** PGDD 2.0 locus id of a gene of the reference annotation. */
    locus: (gene: string) => `Osat_${gene}`,
    partners: [
      ["Hvul", "barley"],
      ["Sbic", "sorghum"],
      ["Bdis", "Brachypodium distachyon"],
      ["ZmayB735", "maize"],
      ["Orysa", "Kitaake rice"],
    ] as [string, string][],
    pangenome: "Oryza_sativa",
    selfPlot: true,
    /** False while PGDD holds no collinear blocks for this genome; the synteny page says so. */
    hasBlocks: true,
  },
  links: {
    gene: (g: string) => `https://rapdb.dna.affrc.go.jp/locus/?name=${g}`,
    geneLabel: "RAP-DB",
    genomeBrowser: "https://rapdb.dna.affrc.go.jp/viewer/gbrowse/irgsp1",
    community: [
      { name: "RAP-DB", url: "https://rapdb.dna.affrc.go.jp/" },
      { name: "Gramene", url: "https://www.gramene.org/" },
      { name: "funRiceGenes", url: "https://funricegenes.github.io/" },
    ],
  },
  contactEmail: '',
} as const

export type SpeciesTraitCategory = (typeof SPECIES.traitCategories)[number]
