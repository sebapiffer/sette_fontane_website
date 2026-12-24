import Footer from '../components/Footer.jsx'
import MappaTerritorio from '../components/MappaTerritorio.jsx'
import SfondoSezione from '../components/SfondoSezione.jsx'
import SplitHeading from '../components/SplitHeading.jsx'
import useReveal from '../hooks/useReveal.js'
import { ChevronDown } from 'lucide-react'
import { useContenuti } from '../lib/lingua.js'

// Il box mappa non è un embed (chiave API, iframe e cookie di terze parti): è una
// mappa disegnata e servita in locale, che si trascina (MappaTerritorio). Il link
// a Google Maps, sul punto esatto del maso, sta solo nella didascalia.
function BoxMappa({ mappa }) {
  return (
    <figure className="w-full">
      <MappaTerritorio mappa={mappa} />

      {/* Didascalia fuori dall'immagine, sul fondo creta della sezione. */}
      <figcaption className="mt-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between md:flex-col md:items-start lg:flex-row lg:items-end">
        <div>
          <p className="font-display text-lg text-antracite">{mappa.label}</p>
          <p className="mt-1 font-prose text-sm text-antracite/70 md:text-[0.95rem]">{mappa.sublabel}</p>
          {/* I crediti per esteso stanno nella tendina, ma "© OpenStreetMap" resta
              sempre in vista: lo chiede la licenza. Da lg il testo si apre in
              assoluto, o la colonna centrata sposterebbe la mappa; sotto resta nel
              flusso, o coprirebbe il link a Google Maps. */}
          <details className="group relative mt-1 font-prose text-xs text-antracite/70">
            <summary className="inline-flex min-h-8 cursor-pointer list-none items-center gap-1.5 [&::-webkit-details-marker]:hidden">
              {mappa.crediti}
              <ChevronDown size={13} strokeWidth={1.5} aria-hidden="true" className="transition-transform group-open:rotate-180" />
            </summary>
            <p className="pt-1 leading-relaxed lg:absolute lg:left-0 lg:top-full lg:z-10 lg:w-80 lg:bg-creta lg:pb-2">
              {mappa.attribuzione}{' '}
              <a
                href="https://www.openstreetmap.org/copyright"
                target="_blank"
                rel="noreferrer"
                className="underline underline-offset-2"
              >
                {mappa.licenza}
              </a>
            </p>
          </details>
        </div>
        <a
          href={mappa.href}
          target="_blank"
          rel="noreferrer"
          className="eyebrow inline-flex min-h-11 items-center whitespace-nowrap sm:-mb-3 text-moro underline-offset-4 hover:underline"
        >
          {mappa.cta}
        </a>
      </figcaption>
    </figure>
  )
}

export default function ScopriTerritorio() {
  const { scopriTerritorioPage } = useContenuti()
  const introRef = useReveal()
  const mappaRef = useReveal()
  const newsRef = useReveal()
  const { mappa, news } = scopriTerritorioPage

  return (
    <>
      <main id="contenuto" tabIndex={-1} className="outline-none">
        {/* pt maggiorato: la navbar è fissa e qui non c'è una hero full-bleed
            a farle da sfondo — il contenuto deve iniziare sotto di lei. */}
        <section
          ref={introRef}
          data-nav-theme="light"
          className="relative overflow-hidden bg-offwhite pb-[clamp(5rem,12vw,9rem)] pt-[clamp(8rem,15vw,11rem)]"
        >
          <SfondoSezione src={scopriTerritorioPage.background.src} opacita={0.5}>
            <div className="absolute inset-0 bg-gradient-to-b from-offwhite via-offwhite/[0.88] to-offwhite/[0.72]" />
          </SfondoSezione>
          <div className="relative mx-auto max-w-7xl px-7 sm:px-8">
            <div className="mx-auto max-w-3xl text-center">
              <p data-reveal className="eyebrow text-moro">
                {scopriTerritorioPage.eyebrow}
              </p>
              <SplitHeading
                as="h1"
                data-reveal-words
                className="mt-5 font-display text-[clamp(2.4rem,5.5vw,4rem)] leading-[1.08] text-antracite"
              >
                {scopriTerritorioPage.title}
              </SplitHeading>
            </div>

            {/* Immagine d'impatto ma non full-screen: max-w-5xl dentro il
                contenitore di pagina, scoperta dalla stessa tendina clip-path
                (useReveal) usata da ogni immagine del sito. */}
            <figure className="mx-auto mt-[clamp(3rem,7vw,5rem)] w-full max-w-5xl">
              <div className="aspect-[16/9] w-full overflow-hidden">
                <img
                  data-reveal-img
                  src={scopriTerritorioPage.image.src}
                  srcSet={scopriTerritorioPage.image.srcSet}
                  sizes="(min-width: 1088px) 1024px, calc(100vw - 3.5rem)"
                  alt={scopriTerritorioPage.image.alt}
                  fetchpriority="high"
                  decoding="async"
                  width="1800"
                  height="1013"
                  className="h-full w-full object-cover"
                />
              </div>
              <figcaption
                data-reveal
                className="mt-5 text-center font-prose text-sm leading-relaxed md:text-[0.95rem] text-antracite/70"
              >
                {scopriTerritorioPage.image.caption}
              </figcaption>
            </figure>
          </div>
        </section>

        {/* Testo a sinistra, mappa a destra. */}
        <section
          ref={mappaRef}
          data-nav-theme="light"
          className="bg-creta py-[clamp(5rem,12vw,9rem)]"
        >
          <div className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-12 px-7 sm:px-8 md:grid-cols-2 md:gap-16 lg:grid-cols-[1fr_1.2fr] lg:gap-20">
            <div>
              <p data-reveal className="eyebrow text-moro">
                {scopriTerritorioPage.paragraphsEyebrow}
              </p>
              <SplitHeading
                as="h2"
                data-reveal-words
                className="mt-5 max-w-prose font-display text-[clamp(1.8rem,3.4vw,2.6rem)] leading-[1.12] text-antracite"
              >
                {scopriTerritorioPage.paragraphsTitle}
              </SplitHeading>
              <div className="mt-7 space-y-5">
                {scopriTerritorioPage.paragraphs.map((p, i) => (
                  <p
                    key={i}
                    data-reveal
                    className="max-w-prose font-prose text-[clamp(1.05rem,1.55vw,1.32rem)] leading-relaxed text-antracite/75"
                  >
                    {p}
                  </p>
                ))}
              </div>
            </div>
            <div data-reveal className="mx-auto w-full max-w-lg md:max-w-none">
              <BoxMappa mappa={mappa} />
            </div>
          </div>
        </section>

        {/* Altre news: immagine a sinistra, testo a destra. Su mobile il testo
            precede l'immagine (ordine del DOM = ordine di lettura). */}
        <section
          ref={newsRef}
          data-nav-theme="light"
          className="relative overflow-hidden bg-offwhite py-[clamp(5rem,12vw,9rem)]"
        >
          <SfondoSezione src={scopriTerritorioPage.newsBackground.src} opacita={0.55}>
            <div className="absolute inset-0 bg-gradient-to-b from-offwhite/95 via-offwhite/85 to-offwhite/80 md:bg-gradient-to-r md:from-offwhite/[0.28] md:via-offwhite/80 md:to-offwhite" />
          </SfondoSezione>
          <div className="relative mx-auto grid max-w-7xl grid-cols-1 items-center gap-12 px-7 sm:px-8 md:grid-cols-2 md:gap-16 lg:gap-24">
            <div className="md:order-2">
              <p data-reveal className="eyebrow text-moro">
                {news.eyebrow}
              </p>
              <SplitHeading
                as="h2"
                data-reveal-words
                className="mt-5 max-w-prose font-display text-[clamp(1.8rem,3.4vw,2.6rem)] leading-[1.12] text-antracite"
              >
                {news.titolo}
              </SplitHeading>
              <div className="mt-7 space-y-5">
                {news.paragrafi.map((p, i) => (
                  <p
                    key={i}
                    data-reveal
                    className="max-w-prose font-prose text-[clamp(1rem,1.45vw,1.24rem)] leading-relaxed text-antracite/75"
                  >
                    {p}
                  </p>
                ))}
              </div>
            </div>

            <figure className="mx-auto w-full max-w-md md:order-1 md:max-w-none">
              <div className="aspect-[4/5] w-full overflow-hidden">
                <img
                  data-reveal-img
                  src={news.image.src}
                  alt={news.image.alt}
                  loading="lazy"
                  decoding="async"
                  width="1200"
                  height="1500"
                  className="h-full w-full object-cover"
                />
              </div>
            </figure>
          </div>
        </section>
      </main>
      <Footer />
    </>
  )
}
