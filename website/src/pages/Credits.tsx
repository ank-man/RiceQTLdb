import PageHero from '../components/PageHero'

export default function Credits() {
  return (
    <div>
      <PageHero
        eyebrow="Attribution"
        title="Credits & licences"
        subtitle="Every record carries its source. Please cite the original study and the database it came from when you reuse it."
        variant="side"
      />

      <section className="space-y-3">
        <h2 className="text-xl font-semibold">Data sources</h2>
        <ul className="ml-6 list-disc space-y-2 text-sm text-wheat-800">
          <li>
            <strong>RAP-DB</strong> QTL, GWAS, genetic maps and marker positions, from the LegumeInfo / RAP-DB datastore
            (<a className="underline" href="https://data.legumeinfo.org/Glycine/max/" target="_blank" rel="noreferrer">data.legumeinfo.org/Glycine/max</a>).
            Each record links to its datastore collection.
          </li>
          <li>
            <strong>SoyOmics</strong> QTL and GWAS records (Zhonghuang 13 coordinates).
          </li>
          <li>
            <strong>Genome and annotation</strong>: IRGSP-1.0 assembly 4 and the Nipponbare reference genome, IRGSP-1.0 (GCF_001433935.1) gene models (GCA_000004515.5),
            from the RAP-DB; IRGSP-1.0 and Zhonghuang 13 v2 for coordinate conversion.
          </li>
          <li>
            <strong>Expression</strong>: the IRGSP-1.0 gene expression atlas of Sreedasyam et al. (2023), as distributed by the
            RAP-DB.
          </li>
          <li>
            <strong>Synteny</strong>: collinear blocks and microsynteny from{' '}
            <a className="underline" href="https://chibba.agtec.uga.edu/" target="_blank" rel="noreferrer">PGDD 2.0</a>.
          </li>
        </ul>
      </section>

      <section className="mt-10 space-y-3">
        <h2 className="text-xl font-semibold">How to cite</h2>
        <p className="text-sm text-wheat-700">
          A paper describing RiceQTLdb is in preparation. Until it appears, please cite the original publication of
          each record you use and RAP-DB, and refer to the site as: RiceQTLdb v1.0, part of PlantQTLome on PGDD 2.0
          (https://chibba.agtec.uga.edu/).
        </p>
      </section>

      <section className="mt-10 space-y-3">
        <h2 className="text-xl font-semibold">Imagery</h2>
        <p className="text-sm text-wheat-700">
          Home-page photograph: "Rice field north of Beech Grove, AR" by Brandonrush, Wikimedia Commons, released
          under CC0 (<a className="underline" href="https://commons.wikimedia.org/wiki/File:Rice_field_north_of_Beech_Grove,_AR.jpg" target="_blank" rel="noreferrer">source</a>).
        </p>
      </section>

      <section className="mt-10 space-y-3">
        <h2 className="text-xl font-semibold">Maintenance</h2>
        <p className="text-sm text-wheat-700">
          Maintained by Ankush Sharma (<a className="underline" href="mailto:mr.ank2999@gmail.com?subject=RiceQTLdb">mr.ank2999@gmail.com</a>).
          The site is built on the WheatQTLdb v3.0 framework; its code is MIT-licensed.
        </p>
      </section>
    </div>
  )
}
