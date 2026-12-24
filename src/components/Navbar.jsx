import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import gsap from 'gsap'
import { CONGEDO, POSA } from '../lib/moto.js'
import { useGSAP } from '@gsap/react'
import DropsLogo from './DropsLogo.jsx'
import Wordmark from './Wordmark.jsx'
import TitoloCantina from './TitoloCantina.jsx'
import SceltaLingua from './SceltaLingua.jsx'
import { useContenuti, useLingua } from '../lib/lingua.js'
import useAggancioCantina from '../hooks/useAggancioCantina.js'
import useTrappolaFuoco from '../hooks/useTrappolaFuoco.js'
import { riduciMovimento } from '../lib/ambiente.js'
import { useRottaMostrata } from '../lib/rotta.js'
import { vaiAllaSezione, vaiInCima } from '../lib/scorri.js'
import { bloccaScroll, sbloccaScroll } from '../lib/bloccoScroll.js'

// Navbar globale (montata una sola volta in App.jsx, fuori dalle Routes):
// stessa intestazione fissa e reattiva al tema su Home e su ogni pagina
// dedicata, invece di un header statico separato per le sottopagine.
export default function Navbar() {
  const { site, nav, interfaccia } = useContenuti()
  const { percorso, verso } = useLingua()
  const [theme, setTheme] = useState('dark') // tema della sezione sottostante
  const [scrolled, setScrolled] = useState(false)
  const [open, setOpen] = useState(false)
  // Il menu resta montato anche mentre si dissolve in chiusura.
  const [montato, setMontato] = useState(false)
  if (open && !montato) setMontato(true)
  const radice = useRef(null)
  const menuRef = useRef(null)
  const burger = useRef(null)
  const testata = useRef(null)
  const fascia = useRef(null)
  const inUscita = useRef(false)
  const { pathname } = useRottaMostrata().location
  const inHome = percorso === '/'

  // Nel capitolo dei vini il titolo "La nostra cantina" prende il posto del
  // logo. A menu aperto torna l'intestazione normale.
  const fase = useAggancioCantina({ testata, fascia, burger, pathname })
  const logoVia = fase !== 'fuori' && !open

  // Finché la fascia antracite sta dietro al burger comanda lei, non la sezione.
  const onLight = theme === 'light' && fase !== 'agganciata'

  // La navbar adotta i colori giusti leggendo il tema dichiarato da ogni
  // sezione tramite data-nav-theme. Un listener di scroll diretto (invece
  // di affidarsi al ciclo di ScrollTrigger) resta corretto anche dopo un
  // salto istantaneo della pagina, ad es. cliccando un link del menu.
  // L'effetto riparte ad ogni cambio rotta: il set di sezioni con
  // data-nav-theme è tutto nuovo (pagina diversa) e il DOM è già stato
  // scambiato quando questo effect gira, quindi la prima lettura è già
  // corretta anche se avviene "dietro" il sipario di PageTransition.
  useEffect(() => {
    const sections = Array.from(document.querySelectorAll('[data-nav-theme]'))
    // Il centro della testata, dove stanno logo e burger: più in basso i colori
    // cambierebbero con la sezione vecchia ancora dietro di loro.
    let probe
    // Le sezioni in coordinate di pagina: si rileggono quando cambia
    // l'impaginazione, non a ogni scroll (sarebbe un layout forzato per frame).
    let fasce
    const aggiorna = () => {
      const y = window.scrollY + probe
      setScrolled(window.scrollY > 60)
      const active = fasce.find((f) => f.cima <= y && f.fondo > y)
      if (active) setTheme(active.tema)
    }
    const misura = () => {
      probe = testata.current.offsetHeight / 2
      fasce = sections.map((el) => {
        // La hero pinnata è `fixed`: la sua posizione vera è quella dello spacer.
        const r = (el.closest('.pin-spacer') ?? el).getBoundingClientRect()
        return {
          cima: r.top + window.scrollY,
          fondo: r.bottom + window.scrollY,
          tema: el.dataset.navTheme,
        }
      })
      aggiorna()
    }
    misura()
    window.addEventListener('scroll', aggiorna, { passive: true })
    window.addEventListener('resize', misura)
    const osservatore = new ResizeObserver(misura)
    osservatore.observe(document.body)
    return () => {
      window.removeEventListener('scroll', aggiorna)
      window.removeEventListener('resize', misura)
      osservatore.disconnect()
    }
  }, [pathname])

  // Menu a comparsa: blocco dello scroll + chiusura con Esc
  useEffect(() => {
    if (!open) return
    bloccaScroll('menu')
    const onKey = (e) => {
      if (e.key !== 'Escape') return
      // La voce che aveva il fuoco sta per sparire.
      burger.current?.focus()
      setOpen(false)
    }
    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('keydown', onKey)
      sbloccaScroll('menu')
    }
  }, [open])

  // Il blocco va rilasciato QUI e non aspettando la pulizia dell'effect, che
  // gira dopo il paint: a Lenis fermo scrollTo non fa nulla, quindi né la
  // discesa alla sezione né il ritorno in cima di ScrollToTop partirebbero.
  // La pulizia che arriva dopo trova la chiave già tolta e non fa niente.
  const chiudiMenu = () => {
    sbloccaScroll('menu')
    setOpen(false)
  }

  // Le voci che cambiano pagina non chiudono il menu al click: resta fermo
  // mentre il sipario gli si chiude sopra, e se ne va qui, a pagina scambiata.
  // Chiudendolo subito, per un attimo ricomparirebbe la pagina che si lascia.
  useEffect(() => {
    chiudiMenu()
  }, [pathname])

  // Con il menu aperto Tab gira fra intestazione (burger compreso) e voci.
  useTrappolaFuoco(radice, open)

  useGSAP(
    () => {
      const menu = menuRef.current
      if (!menu) return
      if (riduciMovimento()) {
        if (!open) setMontato(false)
        return
      }
      if (!open) {
        inUscita.current = true
        gsap.to(menu, {
          autoAlpha: 0,
          duration: 0.2,
          ease: CONGEDO,
          overwrite: true,
          onComplete: () => {
            inUscita.current = false
            setMontato(false)
          },
        })
        return
      }
      // Riaperto mentre si stava dissolvendo: riprende da dov'è.
      if (inUscita.current) {
        inUscita.current = false
        gsap.to(menu, { autoAlpha: 1, duration: 0.2, ease: POSA, overwrite: true })
        return
      }
      gsap.fromTo(menu, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.3, ease: POSA })
      gsap.fromTo(
        menu.querySelectorAll('.menu-voce'),
        { opacity: 0, y: 16 },
        {
          opacity: 1,
          y: 0,
          duration: 0.65,
          ease: POSA,
          stagger: 0.04,
          // il colore a riposo e in hover lo decide il CSS
          clearProps: 'opacity,transform',
        }
      )
    },
    { dependencies: [open] }
  )

  // Click su un'ancora a pagina già aperta (siamo in Home): niente salto
  // secco del browser, si scorre in modo animato — su o giù che sia la
  // sezione. L'href resta nel markup: senza JS, o con il tasto centrale, il
  // link continua a funzionare da ancora normale.
  const scorriA = (hash) => (e) => {
    e.preventDefault()
    chiudiMenu()
    vaiAllaSezione(hash)
    // La URL deve comunque riflettere la sezione (link condivisibile, tasto
    // indietro): replaceState e non il router, che rimonterebbe la rotta e
    // rimanderebbe ScrollToTop a rifare da capo il lavoro appena fatto. Lo
    // stato si conserva: ci vive la key con cui ScrollToTop ritrova lo scroll.
    window.history.replaceState(window.history.state, '', hash)
  }

  const tornaInCima = (e) => {
    e.preventDefault()
    chiudiMenu()
    vaiInCima()
    window.history.replaceState(window.history.state, '', window.location.pathname)
  }

  // Esce verso l'alto, nel verso in cui arriva il titolo, e torna da lì.
  // `invisible` e non solo opacity: un logo che non si vede non deve ricevere
  // né click né Tab.
  // Il selettore della lingua fa lo stesso: il titolo agganciato si misura sul
  // burger e gli finirebbe sopra. A menu aperto tornano entrambi.
  const cedeIlPosto = `transition-[opacity,visibility,transform] duration-500 ${
    logoVia ? 'invisible -translate-y-3 opacity-0' : ''
  }`
  const classiLogo = `-my-1 flex items-center gap-3 py-1 ${cedeIlPosto}`

  return (
    <div ref={radice}>
      <header
        ref={testata}
        className={`fixed inset-x-0 top-0 z-50 transition-colors duration-500 ${
          onLight && !open ? 'text-antracite' : 'text-offwhite'}`}
      >
        {/* Strato a parte: backdrop-filter non ha transizione, ma la sua
            opacità sì, e la sfocatura entra sfumando. */}
        <div
          aria-hidden="true"
          className={`absolute inset-0 -z-10 bg-offwhite/5 backdrop-blur-md transition-opacity duration-300 ${
            scrolled && !open && !logoVia ? 'opacity-100' : 'opacity-0'
          }`}
        />
        {/* La fascia della cantina agganciata in alto: posizione, scala e
            visibilità le scrive useAggancioCantina. */}
        <div className={open ? 'hidden' : undefined}>
          <div
            ref={fascia}
            aria-hidden="true"
            style={{ visibility: 'hidden' }}
            className="cantina-fascia pointer-events-none absolute inset-0 -z-10"
          >
            <div className="cantina-fondo absolute inset-0 bg-antracite" />
            <TitoloCantina agganciato className="cantina-copia absolute inset-x-0 top-1/2" />
            <span className="cantina-filo absolute inset-x-0 bottom-0 h-px bg-tortora/60" />
          </div>
        </div>
        <div className="mx-auto flex max-w-7xl items-center justify-between px-7 py-4 sm:px-8">
          {/* In Home il logo risale alla hero in scroll animato; dalle
              sottopagine è un link di rotta verso la Home. */}
          {inHome ? (
            <a
              href="#top"
              onClick={tornaInCima}
              className={classiLogo}
              aria-label={interfaccia.logoInizio}
            >
              <DropsLogo className="h-9 w-auto text-tortora" />
              <span className="sr-only">{site.nameParts.join(' ')}</span>
              <Wordmark className="h-9 w-auto" />
            </a>
          ) : (
            <Link
              to={verso('/')}
              className={classiLogo}
              aria-label={interfaccia.logoHome}
            >
              <DropsLogo className="h-9 w-auto text-tortora" />
              <span className="sr-only">{site.nameParts.join(' ')}</span>
              <Wordmark className="h-9 w-auto" />
            </Link>
          )}
          <SceltaLingua className={`-my-1 ml-auto mr-4 sm:mr-6 ${cedeIlPosto}`} />
          {/* Le tre linee non vengono scambiate con un'icona diversa da aperto
              a chiuso: sono sempre le stesse e si trasformano in croce (la
              prima e la terza ruotano di ±45°, la mediana svanisce). Lo stato
              viaggia su aria-expanded, che il CSS usa come selettore — così
              non serve né una checkbox nascosta né una classe in più. */}
          <button
            ref={burger}
            type="button"
            onClick={() => setOpen(!open)}
            aria-expanded={open}
            aria-label={open ? interfaccia.menuChiudi : interfaccia.menuApri}
            className="burger"
          >
            <span />
            <span />
            <span />
          </button>
        </div>
      </header>

      {montato && (
        <nav
          ref={menuRef}
          // Lenis è fermo e mangerebbe la rotellina anche qui dentro.
          data-lenis-prevent
          className={`fixed inset-0 z-40 flex flex-col items-center overflow-y-auto overscroll-contain bg-antracite/95 backdrop-blur-lg ${
            open ? '' : 'pointer-events-none'
          }`}
          aria-label={interfaccia.menu}
        >
          {/* my-auto e non justify-center: su uno schermo basso il centrato
              taglierebbe le prime voci senza modo di raggiungerle. */}
          <div className="my-auto flex flex-col items-center gap-2 py-20">
            {nav.links.map((link) => {
              const classi =
                'menu-voce font-display text-[clamp(1.9rem,6vw,3.4rem)] text-offwhite/90 transition-colors hover:text-tortora aria-[current=page]:text-tortora'

              // Voce con una pagina dedicata: link di rotta, ovunque ci si trovi.
              if (link.to) {
                return (
                  <Link
                    key={link.to}
                    to={verso(link.to)}
                    // Sulla pagina in cui si è già il router non farebbe nulla:
                    // si torna in cima.
                    onClick={link.to === percorso ? tornaInCima : undefined}
                    aria-current={link.to === percorso ? 'page' : undefined}
                    className={classi}
                  >
                    {link.label}
                  </Link>
                )
              }
              // Voce che vive solo nella home: in home è un'ancora nativa, da una
              // sottopagina è la rotta "/" con l'ancora in coda (ScrollToTop la
              // intercetta e scrolla alla sezione una volta montata).
              return inHome ? (
                <a
                  key={link.href}
                  href={link.href}
                  onClick={scorriA(link.href)}
                  className={classi}
                >
                  {link.label}
                </a>
              ) : (
                <Link
                  key={link.href}
                  to={verso(`/${link.href}`)}
                  className={classi}
                >
                  {link.label}
                </Link>
              )
            })}
            <p className="menu-voce eyebrow mt-10 pl-[0.35em] text-tortora">{site.location}</p>
          </div>
        </nav>
      )}
    </div>
  )
}
