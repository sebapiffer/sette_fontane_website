import { useRef, useState } from 'react'
import { Pause, Play } from 'lucide-react'
import gsap from 'gsap'
import { useGSAP } from '@gsap/react'
import DropsLogo, { CADUTA_GOCCE } from './DropsLogo.jsx'
import Wordmark from './Wordmark.jsx'
import { site, hero } from '../data/content.js'
import { quandoInScena, riduciMovimento } from '../lib/ambiente.js'
import { vaiAllaSezione } from '../lib/scorri.js'

export default function Hero() {
  const sectionRef = useRef(null)
  const video = useRef(null)
  // Con movimento ridotto il video non parte (e non si scarica): resta il
  // fotogramma, e chi vuole lo avvia dal pulsante.
  const [fermo] = useState(riduciMovimento)
  // Segue gli eventi del video e non il click: l'autoplay può essere rifiutato
  // dal browser (risparmio energetico su iPhone), e il pulsante deve dire il vero.
  const [inMoto, setInMoto] = useState(false)

  const alternaVideo = () => {
    if (video.current.paused) video.current.play().catch(() => {})
    else video.current.pause()
  }

  useGSAP(
    () => {
      const mm = gsap.matchMedia()
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        // Sequenza di apertura: le sette gocce cadono in formazione,
        // poi il nome del maso emerge. Parte solo quando il preloader ha
        // finito (`sf:ready`), o si è alzato il sipario se si arriva da
        // un'altra pagina: altrimenti suonerebbe a sipario chiuso.
        const tl = gsap.timeline({ paused: true, defaults: { ease: 'power2.out' } })
        tl.from('.drop', { ...CADUTA_GOCCE })
          .from('.hero-word', { autoAlpha: 0, y: 26, duration: 0.9, stagger: 0.15 }, '-=0.3')
          .from('.hero-rule', { scaleX: 0, duration: 0.7 }, '-=0.4')
          .from('.hero-sub', { autoAlpha: 0, duration: 0.8 }, '-=0.3')

        const annulla = quandoInScena(() => tl.play())

        // Allo scroll la hero sfuma verso il fondo chiaro della sezione
        // successiva. `pinSpacing: false` è il cuore del fix alla "schermata
        // bianca": senza spacer, mentre l'hero resta pinnata la pagina sotto
        // continua a salire e le copre il bordo inferiore come un sipario —
        // allo sblocco (end 50%) la metà bassa del viewport è già Azienda,
        // quindi non esiste mai un fotogramma di solo colore. Il "salto" di
        // 50vh che l'hero fa rientrando nel flusso allo sblocco è invisibile:
        // a quel punto contenuto e video sono sfumati e lo sfondo è creta
        // uniforme, identica prima e dopo. I tempi sotto restano relativi a
        // 0–1 sul pin.
        gsap
          .timeline({
            scrollTrigger: {
              trigger: sectionRef.current,
              start: 'top top',
              end: '+=50%',
              pin: true,
              pinSpacing: false,
              scrub: true,
            },
          })
          // il contenuto resta visibile fino a fine pin: sfuma mentre il
          // sipario sale, così c'è sempre qualcosa a schermo
          .to('.hero-content', { autoAlpha: 0, y: -70, ease: 'none', duration: 1 }, 0)
          // il video si dissolve per lasciar emergere il colore di fondo animato
          .to('.hero-media', { autoAlpha: 0, ease: 'none', duration: 0.45 }, 0.05)
          // passa per il tortora del brand per non attraversare grigi spenti
          .to(sectionRef.current, { backgroundColor: '#A48A7B', ease: 'none', duration: 0.55 }, 0.15)
          .to(sectionRef.current, { backgroundColor: '#F5F1EC', ease: 'none', duration: 0.3 }, 0.7)

        return annulla
      })
    },
    { scope: sectionRef }
  )

  return (
    <section
      id="top"
      ref={sectionRef}
      data-nav-theme="dark"
      className="relative flex min-h-[100svh] items-center justify-center overflow-hidden bg-antracite"
    >
      {/* Video di sfondo con velo scuro per la leggibilità; sotto resta il
          bg-antracite della sezione, che fa da fallback (e da destinazione
          della dissolvenza allo scroll). */}
      <div className="hero-media absolute inset-0" aria-hidden="true">
        <video
          className="h-full w-full object-cover"
          src={hero.video.src}
          ref={video}
          poster={hero.video.poster}
          autoPlay={!fermo}
          onPlay={() => setInMoto(true)}
          onPause={() => setInMoto(false)}
          muted
          loop
          playsInline
          preload={fermo ? 'none' : 'metadata'}
          disablePictureInPicture
        />
        <div className="absolute inset-0 bg-gradient-to-b from-antracite/45 via-antracite/55 to-antracite/75" />
      </div>

      <div className="hero-content relative flex flex-col items-center px-7 text-center">
        <DropsLogo
          title="Logo Sette Fontane: sette gocce d'acqua"
          className="h-[clamp(7rem,16vh,10.5rem)] w-auto text-tortora"
        />
        <h1 className="mt-8 text-offwhite">
          <span className="sr-only">{site.nameParts.join(' ')}</span>
          <Wordmark className="hero-word w-[clamp(13rem,42vw,26rem)]" />
        </h1>
        <span className="hero-rule mt-8 block h-px w-16 bg-tortora" aria-hidden="true" />
        {/* Un gradino sopra la misura standard di .eyebrow (0,7rem): è la
            prima riga di testo del sito, sotto un wordmark grande, e a 0,7
            spariva. La riga del luogo resta alla misura di sistema, altrimenti
            crescerebbe per ereditarietà e le due righe peserebbero uguale. */}
        <p className="hero-sub eyebrow mt-6 text-[0.8rem] text-tortora">
          {hero.eyebrow}
          <span className="mt-2 block text-[0.7rem] font-light normal-case tracking-[0.25em] text-offwhite/60">
            {hero.location}
          </span>
        </p>
      </div>

      <a
        href="#azienda"
        // Non l'ancora nativa: il nuovo hash passerebbe dal router, e
        // ScrollToTop riporterebbe in cima prima di scendere.
        onClick={(e) => {
          e.preventDefault()
          vaiAllaSezione('#azienda')
        }}
        className="hero-content absolute bottom-8 left-1/2 flex -translate-x-1/2 flex-col items-center gap-3 text-offwhite/50 transition-colors hover:text-offwhite"
      >
        <span className="pl-[0.3em] text-[0.7rem] uppercase tracking-[0.3em]">{hero.scrollHint}</span>
        <span className="block h-10 w-px animate-pulse bg-current" aria-hidden="true" />
      </a>

      <button
        type="button"
        onClick={alternaVideo}
        aria-label={inMoto ? hero.video.pausa : hero.video.riproduci}
        className="hero-content absolute bottom-6 right-4 flex h-11 w-11 items-center justify-center text-offwhite/60 transition-colors hover:text-offwhite sm:right-6"
      >
        {inMoto ? (
          <Pause className="h-4 w-4" aria-hidden="true" />
        ) : (
          <Play className="h-4 w-4" aria-hidden="true" />
        )}
      </button>
    </section>
  )
}
