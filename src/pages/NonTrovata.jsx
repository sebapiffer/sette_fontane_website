import { Link } from 'react-router-dom'
import Cta from '../components/Cta.jsx'
import Footer from '../components/Footer.jsx'
import SplitHeading from '../components/SplitHeading.jsx'
import useReveal from '../hooks/useReveal.js'
import { useContenuti, useLingua } from '../lib/lingua.js'

// Qualunque indirizzo che non sia una pagina del sito.
export default function NonTrovata() {
  const { nonTrovata } = useContenuti()
  const { verso } = useLingua()
  const ref = useReveal()

  return (
    <>
      <main id="contenuto" tabIndex={-1} className="outline-none">
        <section
          ref={ref}
          data-nav-theme="dark"
          className="flex min-h-[80svh] items-center bg-antracite pb-[clamp(4rem,9vw,7rem)] pt-[clamp(8rem,15vw,11rem)]"
        >
          <div className="mx-auto max-w-3xl px-7 text-center sm:px-8">
            <p data-reveal className="eyebrow text-sabbia">
              {nonTrovata.eyebrow}
            </p>
            <SplitHeading
              as="h1"
              data-reveal-words
              className="mt-5 font-display text-[clamp(2.2rem,5vw,3.8rem)] leading-[1.08] text-offwhite"
            >
              {nonTrovata.titolo}
            </SplitHeading>
            <p
              data-reveal
              className="mt-7 font-prose text-[clamp(1.05rem,1.55vw,1.32rem)] leading-relaxed text-offwhite/75"
            >
              {nonTrovata.testo}
            </p>
            <div data-reveal className="mt-10">
              <Cta as={Link} to={verso('/')} className="btn-light">
                {nonTrovata.cta}
              </Cta>
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </>
  )
}
