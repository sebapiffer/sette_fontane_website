import gsap from 'gsap'
import { useGSAP } from '@gsap/react'
import useReveal from '../hooks/useReveal.js'
import { CADUTA_GOCCE } from './DropsLogo.jsx'
import TitoloCantina from './TitoloCantina.jsx'
import { POSA } from '../lib/moto.js'
import { useContenuti } from '../lib/lingua.js'

// Frontespizio del capitolo dei vini: una fascia a tutta larghezza, lunga e
// bassa, in antracite — è l'APERTURA del capitolo scuro, non una striscia a
// sé: taglia netto contro l'offwhite del territorio sopra, mentre sotto il
// fondo prosegue in San Florian, quindi la fine della fascia la segna il filo
// tortora di .vini-chiusura, non il colore. Niente foto, niente velo, niente
// colonne: solo il titolo, steso in orizzontale da un tracking largo e da due
// fili che corrono fino ai bordi dello schermo.
//
// Il logo a gocce sta DENTRO il titolo, tra "La nostra" e "cantina": è l'unico
// elemento verticale della fascia e ne fissa l'altezza. Le gocce cadono in
// formazione con la stessa cadenza di preloader e hero (CADUTA_GOCCE).
//
// Sotto md il corpo, il tracking e il gap si stringono: a 360px il titolo per
// intero non ci sta, e a farne le spese sarebbero i fili — che si azzererebbero
// portandosi dietro il canale del Viticcio (vedi sotto). Misurato, non a occhio.
export default function IntroVini() {
  const { vini } = useContenuti()
  const ref = useReveal()

  useGSAP(
    () => {
      const mm = gsap.matchMedia()
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        const trigger = { trigger: ref.current, start: 'top 80%' }
        // I fili si allungano verso i bordi dalle estremità del titolo:
        // origin opposte, così il gesto si apre dal centro.
        gsap.from('.vini-filo', {
          scaleX: 0,
          duration: 1.3,
          ease: POSA,
          scrollTrigger: trigger,
        })
        // Il filo di chiusura parte dal centro come i due laterali, ma dopo:
        // prima si apre il titolo, poi si chiude la fascia.
        gsap.from('.vini-chiusura', {
          scaleX: 0,
          duration: 1.3,
          ease: POSA,
          delay: 0.35,
          scrollTrigger: trigger,
        })
        gsap.from('.vini-logo .drop', {
          ...CADUTA_GOCCE,
          delay: 0.25,
          scrollTrigger: trigger,
        })
      })
    },
    { scope: ref }
  )

  return (
    <section
      id={vini.id}
      ref={ref}
      data-nav-theme="dark"
      // z-10: il viticcio passa DIETRO la fascia. Salendo, il titolo si aggancia
      // alla testata, che gli sta sopra: se nel flusso stesse sotto, allo
      // scambio la linea salterebbe da davanti a dietro.
      className="relative z-10 overflow-hidden bg-antracite py-[clamp(2.5rem,4.5vw,3.5rem)]"
    >
      {/* Il titolo vero per gli screen reader: a schermo è spezzato in due
          tronconi attorno al logo, che da solo non si legge. */}
      <h2 className="sr-only">{vini.title}</h2>

      {/* .vini-riga: salendo si stringe e passa il posto alla copia nella
          testata del sito (useAggancioCantina). */}
      <TitoloCantina className="vini-riga relative" />

      {/* La cesura in basso. Il fondo antracite prosegue in San Florian, quindi
          il colore da solo non stacca più: a segnare la fine della fascia è
          questo filo, in tortora come la riga sotto il titolo dell'hero. NON
          può avere la classe .vini-filo: il Viticcio aggancia i suoi nodi di
          attraversamento a quegli elementi per indice. */}
      <span
        aria-hidden="true"
        className="vini-chiusura absolute inset-x-0 bottom-0 h-px bg-tortora/60"
      />
    </section>
  )
}
