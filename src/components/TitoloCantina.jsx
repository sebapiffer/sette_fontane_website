import { Fragment } from 'react'
import DropsLogo from './DropsLogo.jsx'
import SplitHeading from './SplitHeading.jsx'
import { useContenuti } from '../lib/lingua.js'

const GAP = 'gap-[clamp(0.75rem,2.5vw,2.25rem)]'

// La riga "LA NOSTRA (gocce) CANTINA", in un punto solo perché esiste due
// volte: nella fascia IntroVini e, `agganciato`, nella testata del sito
// (Navbar), che ne raccoglie il testimone durante lo scroll. Il passaggio è
// invisibile solo se le due geometrie coincidono: ogni ritocco va fatto qui.
//
// La copia agganciata non ha né reveal né .vini-filo: la testata viene PRIMA
// delle sezioni nel DOM, e il Viticcio aggancia quei fili per indice.
export default function TitoloCantina({ agganciato = false, className = '', ...props }) {
  const { vini } = useContenuti()
  const filo = (origine) => (
    <span className={agganciato ? 'flex-1' : `vini-filo h-px flex-1 bg-tortora/60 ${origine}`} />
  )
  // -mr: il tracking lascia uno spazio anche DOPO l'ultima lettera, che
  // sbilancerebbe la distanza dal logo.
  const testo = (parte) => (
    <SplitHeading
      as="p"
      {...(agganciato ? {} : { 'data-reveal-words': true })}
      className="-mr-[0.16em] md:-mr-[0.28em] whitespace-nowrap font-display font-bold text-[clamp(1rem,3.8vw,2.9rem)] uppercase leading-none tracking-[0.16em] md:tracking-[0.28em] text-offwhite"
    >
      {parte}
    </SplitHeading>
  )

  return (
    <div
      aria-hidden="true"
      className={`mx-auto flex max-w-[100rem] items-center px-7 sm:px-8 ${GAP} ${className}`}
      {...props}
    >
      {/* Le due metà sono `flex-1 basis-0`: larghezza identica comunque siano
          lunghi i due tronconi ("LA NOSTRA" è più largo di "CANTINA"), quindi
          il logo resta esattamente al centro dello schermo. Il testo si
          appoggia al logo e il filo prende quel che avanza fino al bordo —
          così il rect di .vini-filo continua a essere il canale libero
          accanto al titolo, che è quello a cui si aggancia il Viticcio. */}
      {vini.titleParts.map((parte, i) => (
        <Fragment key={parte}>
          {i === 1 && (
            <DropsLogo className="vini-logo h-[clamp(2.75rem,6.5vw,4.75rem)] w-auto shrink-0 text-tortora" />
          )}
          <div className={`flex min-w-0 flex-1 basis-0 items-center ${GAP}`}>
            {i === 0 && filo('origin-right')}
            {testo(parte)}
            {i === 1 && filo('origin-left')}
          </div>
        </Fragment>
      ))}
    </div>
  )
}
