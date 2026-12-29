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
          <li><strong>GWAS Atlas</strong>, association records curated from published rice studies.</li>
          <li><strong>Q-TARO</strong>, QTL collected from published rice mapping studies.</li>
          <li><strong>Gramene QTL archive</strong>, linkage-mapping QTL on named genetic maps.</li>
          <li><strong>Published papers</strong>, loci read from the tables and supplements of open-access studies.</li>
          <li><strong>Genome and gene models</strong>: IRGSP-1.0 (Nipponbare), from Ensembl Plants. Positions published on the earlier MSU release 6 and IRGSP builds are converted with the Ensembl Plants assembly chain files.</li>
          <li><strong>Expression</strong>: the EMBL-EBI Expression Atlas experiment named on the Expression page.</li>
          <li><strong>Synteny, duplication and pangenome</strong>: <a className="underline" href="https://chibba.agtec.uga.edu/" target="_blank" rel="noreferrer">PGDD 2.0</a>.</li>
        </ul>
      </section>

      <section className="mt-10 space-y-3">
        <h2 className="text-xl font-semibold">How to cite</h2>
        <p className="text-sm text-wheat-700">
          A paper describing RiceQTLdb is in preparation. Until it appears, please cite the original publication of
          each record you use, and refer to the site as: RiceQTLdb v1.0, part of the PlantQTLdb consortium
          (https://chibba.agtec.uga.edu/).
        </p>
      </section>

      <section className="mt-10 space-y-3">
        <h2 className="text-xl font-semibold">Imagery</h2>
        <p className="text-sm text-wheat-700">
          Home-page photograph: "Blond and green rice fields.jpg" by Basile Morin, Wikimedia Commons, under CC BY-SA 4.0 (<a className="underline" href="https://commons.wikimedia.org/wiki/File:Blond_and_green_rice_fields.jpg" target="_blank" rel="noreferrer">source</a>).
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
