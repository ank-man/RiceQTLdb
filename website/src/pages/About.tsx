import { SPECIES } from '../lib/species'
import { Link } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import PageHero from '../components/PageHero'

export default function About() {
  return (
    <div>
      <PageHero
        eyebrow="About"
        title="A curated QTL and GWAS database for rice"
        subtitle="RiceQTLdb brings published rice QTL, GWAS associations and meta-QTL onto one reference genome, IRGSP-1.0 a4, and connects each interval to its genes, their expression and their synteny in PGDD 2.0."
        image="rice-field.jpg"
        variant="side"
      />

      <div className="grid gap-8 lg:grid-cols-3">
        <div className="space-y-6 text-wheat-800 lg:col-span-2">
          <section>
            <h2 className="text-xl font-semibold text-wheat-900">Scope</h2>
            <p className="mt-2 text-sm leading-relaxed">
              RiceQTLdb holds QTL from linkage mapping in biparental populations, marker–trait associations from
              genome-wide association studies (GWAS), and published meta-QTL of <em>Oryza sativa</em>. Records come
              from public rice genetics resources and from a curated literature catalogue; a record's own source
              is given on the record, and the full list is on the Credits page. Where the same QTL appears in more
              than one source, it is kept once.
              Candidate genes are included where the original study named one.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-wheat-900">One coordinate system</h2>
            <p className="mt-2 text-sm leading-relaxed">
              Studies report rice loci on genetic maps in cM, on the earlier MSU release 6 and IRGSP builds and on the current reference.
              Physical positions are given on <strong>IRGSP-1.0 (Nipponbare)</strong>. A position published on an older assembly is
              converted with the Ensembl Plants chain files, and the published position and its assembly are kept beside
              it. A record whose assembly the study does not state is listed without a physical position.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-wheat-900">Trait coverage</h2>
            <p className="mt-2 text-sm leading-relaxed">
              Records keep the trait name used by the study and are grouped into {SPECIES.traitCategories.length} categories,
              listed with their record counts on the <Link className="underline" to="/statistics">Statistics</Link> page.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-wheat-900">From interval to gene</h2>
            <p className="mt-2 text-sm leading-relaxed">
              An interval of up to 5 Mb lists its IRGSP-1.0 genes, ranked by expression in the tissues where the trait
              forms, by annotation and by earlier candidate reports. Rice carries the genome duplication shared by all grasses, so some genes have a second copy in a matching block. Each gene links to PGDD 2.0,
              RAP-DB and Ensembl.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-wheat-900">Data availability</h2>
            <p className="mt-2 text-sm leading-relaxed">
              Every table is plain CSV on the <Link className="underline" to="/downloads">Downloads</Link> page, and
              every record names its source, so it can be checked against the original study and reused without
              this site. RiceQTLdb is part of PlantQTLome on PGDD 2.0, alongside WheatQTLdb and the databases
              for other crops.
            </p>
          </section>

          <div className="flex flex-wrap gap-3 pt-2">
            <Link to="/faq" className="btn text-sm">Curation methods &amp; FAQ <ArrowRight className="h-3.5 w-3.5" /></Link>
            <Link to="/credits" className="btn text-sm">How to cite these data <ArrowRight className="h-3.5 w-3.5" /></Link>
            <Link to="/tutorial" className="btn text-sm">Tutorial <ArrowRight className="h-3.5 w-3.5" /></Link>
          </div>
        </div>

        <aside className="card h-fit space-y-3 text-sm">
          <h3 className="font-semibold text-wheat-900">At a glance</h3>
          <dl className="space-y-2">
            <div>
              <dt className="text-xs font-medium uppercase tracking-wide text-wheat-600">Record types</dt>
              <dd>QTL, GWAS associations, meta-QTL, candidate genes</dd>
            </div>
            <div>
              <dt className="text-xs font-medium uppercase tracking-wide text-wheat-600">Species</dt>
              <dd><em>Oryza sativa</em> (rice)</dd>
            </div>
            <div>
              <dt className="text-xs font-medium uppercase tracking-wide text-wheat-600">Genome reference</dt>
              <dd>IRGSP-1.0 (Nipponbare)</dd>
            </div>
            <div>
              <dt className="text-xs font-medium uppercase tracking-wide text-wheat-600">Data format</dt>
              <dd>Plain CSV, versioned in Git</dd>
            </div>
            <div>
              <dt className="text-xs font-medium uppercase tracking-wide text-wheat-600">Licence</dt>
              <dd>MIT (code) · see <Link className="underline" to="/credits">Credits</Link> for data attribution</dd>
            </div>
            <div>
              <dt className="text-xs font-medium uppercase tracking-wide text-wheat-600">Companion resource</dt>
              <dd><a className="underline" href="https://chibba.agtec.uga.edu/" target="_blank" rel="noreferrer">PGDD 2.0</a>: synteny and gene duplication; every rice gene here links to its PGDD locus page</dd>
            </div>
          </dl>
        </aside>
      </div>
    </div>
  )
}
