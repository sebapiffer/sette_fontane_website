import { useEffect, useRef } from 'react'
import { Routes, Route, useLocation } from 'react-router-dom'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { Flip } from 'gsap/Flip'
import { SplitText } from 'gsap/SplitText'
import { useGSAP } from '@gsap/react'

import RottaAttiva from './components/RottaAttiva.jsx'
import ScrollToTop from './components/ScrollToTop.jsx'
import SmoothScroll from './components/SmoothScroll.jsx'
import Cursore from './components/Cursore.jsx'
import Navbar from './components/Navbar.jsx'
import PageTransition from './components/PageTransition.jsx'
import VerificaEta from './components/VerificaEta.jsx'
import BannerCookie from './components/BannerCookie.jsx'
import Home from './pages/Home.jsx'
import ScopriAzienda from './pages/ScopriAzienda.jsx'
// Alias: il nome ChiSiamo è già preso dalla sezione della Home
// (components/ChiSiamo.jsx), questa è la pagina dedicata.
import ChiSiamoPage from './pages/ChiSiamo.jsx'
import ScopriTerritorio from './pages/ScopriTerritorio.jsx'
import NonTrovata from './pages/NonTrovata.jsx'
import { scomponi, useContenuti, useLingua } from './lib/lingua.js'
import { segnalaCaricato, segnalaPronto } from './lib/ambiente.js'
import { useRottaMostrata } from './lib/rotta.js'
import { attendiEta } from './lib/consensi.js'

gsap.registerPlugin(ScrollTrigger, Flip, SplitText, useGSAP)

export default function App() {
  const { nav } = useContenuti()
  // Il segnale `sf:ready` lo emette il Preloader, che però vive solo sulla
  // Home: atterrando direttamente su una sottopagina nessuno lo emetterebbe e
  // chi lo aspetta (SmoothScroll, il viticcio, l'apertura dei reveal)
  // resterebbe fermo per sempre. Qui la pagina si dichiara pronta da sé
  // appena i font sono arrivati — solo per l'atterraggio iniziale fuori dalla
  // Home: segnalaPronto è idempotente, i cambi rotta successivi non lo
  // riemettono.
  const rottaIniziale = useRef(scomponi(useLocation().pathname).percorso)
  useEffect(() => {
    if (rottaIniziale.current === '/') return
    // Qui non c'è schermata di caricamento da guardare: l'age gate può comporsi
    // subito, invece di aspettare un preloader che su questa rotta non esiste.
    segnalaCaricato()
    const font = document.fonts?.ready ?? Promise.resolve()
    // Come sulla Home: pronto significa anche "l'age gate è passato", altrimenti
    // scroll fluido e reveal partirebbero sotto l'overlay ancora chiuso.
    font.then(attendiEta).then(segnalaPronto)
  }, [])

  return (
    <>
      {/* Primo elemento del giro di Tab, visibile solo quando ha il fuoco.
          preventDefault: un hash nativo passerebbe dal router (vedi Hero). */}
      <a
        href="#contenuto"
        onClick={(e) => {
          e.preventDefault()
          document.querySelector('main')?.focus({ preventScroll: true })
        }}
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[56] focus:rounded-full focus:bg-offwhite focus:px-6 focus:py-3 focus:text-sm focus:text-antracite"
      >
        {nav.saltaAlContenuto}
      </a>
      <SmoothScroll />
      {/* Cursore custom: sostituisce la freccia di sistema su puntatore fine,
          si smarca da solo su touch e con movimento ridotto. */}
      <Cursore />
      <PageTransition>
        {/* Montata qui, fuori dalle Routes, così resta la stessa intestazione
            fissa e reattiva al tema su Home e su ogni sottopagina, invece di
            smontarsi/rimontarsi (e perdere lo stato) ad ogni cambio rotta. */}
        <Navbar />
        <ScrollToTop />
        <RottaAttiva />
        <Pagine />
      </PageTransition>
      {/* Popup d'ingresso, fuori dalle Routes: valgono per tutto il sito e non
          devono smontarsi al cambio pagina. L'age gate (z-95) copre tutto
          tranne il preloader (z-100), che lo precede e lo scopre sfumando. */}
      <BannerCookie />
      <VerificaEta />
    </>
  )
}

// Le rotte leggono quella MOSTRATA, non l'URL: cambiano a sipario chiuso. Il
// prefisso della lingua è già tolto: ogni pagina ha una rotta sola.
//
// key: cambiando lingua la pagina va rimontata, non aggiornata. SplitText ha
// riscritto i nodi di testo e React non può più toccarli.
function Pagine() {
  const { location } = useRottaMostrata()
  const { lingua, percorso } = useLingua()
  return (
    <Routes key={lingua} location={{ ...location, pathname: percorso }}>
      <Route path="/" element={<Home />} />
      <Route path="/scopri-azienda" element={<ScopriAzienda />} />
      <Route path="/chi-siamo" element={<ChiSiamoPage />} />
      <Route path="/scopri-territorio" element={<ScopriTerritorio />} />
      <Route path="*" element={<NonTrovata />} />
    </Routes>
  )
}
