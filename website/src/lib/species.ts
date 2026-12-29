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
    "Fungal resistance": "#b02418",
    "Bacterial resistance": "#d4572a",
    "Viral resistance": "#8c2155",
    "Nematode resistance": "#a8336a",
    "Insect resistance": "#c2185b",
    "Parasitic plant resistance": "#7a1f3d",
    "Drought tolerance": "#1f6f8b",
    "Heat tolerance": "#e07b39",
    "Cold tolerance": "#4a90c2",
    "Salt tolerance": "#2a5c8a",
    "Waterlogging tolerance": "#1a7f8e",
    "Nutrient use efficiency": "#5c5ca8",
    "Lodging resistance": "#6b4fa0",
    "Herbicide tolerance": "#8e6fc4",
    "Yield": "#2e7d32",
    "Grain and seed morphology": "#c9973f",
    "Grain quality and composition": "#a16207",
    "Phenology and maturity": "#0f9178",
    "Plant morphology": "#a05a2c",
    "Root traits": "#5d4037",
    "Physiology": "#00796b",
    "Reproductive biology": "#9c6b1f",
    "Other": "#9aa0a6",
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
  geneId: /^Os\d{2}g\d{7}$/,
  pgdd: {
    /** Genomes offered in synteny search, each with an example gene that has a match. */
    syntenyGenomes: [["SbiBtx", "Sorghum", "Sobic.003G379500"], ["Orysa", "Kitaake rice", "OsKitaake07g258500"], ["Oruf", "Wild rice (O. rufipogon)", "Oru_Y476_01G042350"]] as [string, string, string][],
    /** True when the gene pairs are tables on this site (public/data/synteny) instead of live PGDD queries. */
    pairTables: false,
    url: 'https://chibba.agtec.uga.edu',
    code: "Osat",
    /** PGDD 2.0 locus id of a gene of the reference annotation. */
    locus: (gene: string) => `Osat_${gene}`,
    partners: [
      ["Horvu", "barley"],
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
    geneLabel: 'RAP-DB',
    genomeBrowser: 'https://plants.ensembl.org/Oryza_sativa/Info/Index',
    /** Other databases that hold a page for a gene of the reference annotation; shown beside every gene id. */
    partners: [
      { name: 'RAP-DB', url: (g: string) => `https://rapdb.dna.affrc.go.jp/locus/?name=${g}` },
      { name: 'Ensembl', url: (g: string) => `https://plants.ensembl.org/Oryza_sativa/Gene/Summary?g=${g}` },
    ] as { name: string; url: (g: string) => string }[],
    community: [
      { name: 'RAP-DB', url: 'https://rapdb.dna.affrc.go.jp/' },
      { name: 'funRiceGenes', url: 'https://funricegenes.github.io/' },
      { name: 'Oryzabase', url: 'https://shigen.nig.ac.jp/rice/oryzabase/' },
      { name: 'Rice Genome Annotation Project', url: 'https://rice.uga.edu/' },
      { name: 'Ensembl Plants: rice', url: 'https://plants.ensembl.org/Oryza_sativa/Info/Index' },
      { name: 'Gramene', url: 'https://www.gramene.org/' },
      { name: 'GWAS Atlas', url: 'https://ngdc.cncb.ac.cn/gwas/' },
    ],
  },
  contactEmail: '',
} as const

export type SpeciesTraitCategory = (typeof SPECIES.traitCategories)[number]
