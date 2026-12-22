import { useEffect, useLayoutEffect, useRef } from 'react'
import { sipario } from '../lib/ambiente.js'
import { useRottaMostrata } from '../lib/rotta.js'
import { ripristinaScroll, vaiAllaSezione, vaiInCima } from '../lib/scorri.js'

// Dove si era arrivati in ogni voce della cronologia (location.key): Indietro e
// Avanti riportano lì. In memoria: a scheda ricaricata si riparte dalla cima.
const posizioni = new Map()

// La sezione è raggiungibile solo a scroll libero: finché Preloader o age gate
// sono a schermo ogni tentativo fallisce in silenzio. Non c'è una scadenza fissa
// da aspettare (il Preloader può restare fino a MAX_ATTESA_MS, l'age gate finché
// non si risponde): si aspetta la CONDIZIONE. E il sipario del
// cambio pagina alzato, perché la discesa si deve vedere.
function pronto(hash) {
  return !sipario() && document.body.style.overflow !== 'hidden' && document.querySelector(hash)
}

// Ad ogni cambio rotta la pagina deve ripartire dall'inizio, senza ereditare
// lo scroll lasciato dalla pagina precedente; se la rotta porta un'ancora
// (una voce del menu cliccata da una sottopagina, es. "/#territorio") la
// pagina parte comunque dalla hero e POI ci scende in scroll animato.
// useLayoutEffect (non useEffect) applica lo scroll PRIMA che il browser
// dipinga il frame: fatto dopo il paint si vede lo scatto e, soprattutto,
// ScrollTrigger calcolerebbe le posizioni iniziali delle sezioni con lo
// scrollY ancora vecchio.
export default function ScrollToTop() {
  const { location, tipo } = useRottaMostrata()
  const { pathname, hash, key } = location
  const chiave = useRef(key)

  // Si registra a ogni scroll e non all'uscita: quando questo componente viene a
  // sapere del cambio rotta il DOM è già quello nuovo, e la posizione persa.
  useEffect(() => {
    const segna = () => posizioni.set(chiave.current, window.scrollY)
    window.addEventListener('scroll', segna, { passive: true })
    return () => window.removeEventListener('scroll', segna)
  }, [])

  useLayoutEffect(() => {
    chiave.current = key
  }, [key])

  useLayoutEffect(() => {
    // Letta subito: il ritorno in cima qui sotto la sovrascriverebbe.
    const salvata = tipo === 'POP' ? posizioni.get(key) : undefined

    // In ogni caso si atterra in cima: senza ancora è la destinazione finale,
    // con l'ancora è il punto di partenza della discesa. Immediato — è un
    // cambio pagina, non deve vedersi.
    vaiInCima({ immediato: true })

    // Indietro/Avanti: si passa comunque dallo 0 (useReveal misura la prima
    // schermata lì) e si torna al punto lasciato nel frame stesso, prima del
    // paint. Vince sull'ancora: conta dove si era, non da dove si era entrati.
    if (salvata !== undefined) {
      const raf = requestAnimationFrame(() => ripristinaScroll(salvata))
      return () => cancelAnimationFrame(raf)
    }

    if (!hash) {
      // Se il click parte mentre la pagina precedente sta ancora scorrendo per
      // inerzia (rotellina/trackpad con momentum, o uno smooth-scroll nativo
      // ancora in volo), quel movimento continua sul thread di compositing e
      // può sovrascrivere il reset di un frame fa. Riaffermo lo 0,0 sul frame
      // successivo per vincere quell'inerzia residua.
      const raf = requestAnimationFrame(() => vaiInCima({ immediato: true }))
      return () => cancelAnimationFrame(raf)
    }

    let annullato = false
    const timers = []
    const attendi = (fn, ms) => timers.push(setTimeout(fn, ms))

    const scendi = () => {
      if (annullato) return
      // Si parte solo ora, a preloader sparito e sipario alzato: la discesa
      // dalla hero alla sezione è il movimento che l'utente deve VEDERE, non
      // qualcosa da consumare dietro una schermata di caricamento.
      //
      // Il ritardo non è cosmetico: sparendo, il Preloader lancia un
      // ScrollTrigger.refresh(), e la Hero è pinnata — il refresh rimisura gli
      // spaziatori del pin e sposta le sezioni. Lenis calcola la destinazione
      // UNA VOLTA, all'avvio del tween: partire prima del refresh significa
      // animare verso una coordinata che un istante dopo non è più quella
      // giusta, e atterrare fuori bersaglio. Si lascia assestare il layout,
      // poi si misura e si parte.
      attendi(() => !annullato && vaiAllaSezione(hash), 260)
    }

    const riprova = () => {
      if (annullato) return
      if (pronto(hash)) scendi()
      else attendi(riprova, 16)
    }

    // Il primo controllo è posticipato di un tick: il Preloader (se sta per
    // montarsi con la Home) applica il proprio overflow:hidden in un effect
    // normale, che gira DOPO questo effect layout — controllando subito lo
    // troveremmo ancora sbloccato e partiremmo a vuoto.
    attendi(riprova, 16)
    return () => {
      annullato = true
      timers.forEach(clearTimeout)
    }
  }, [pathname, hash])

  return null
}
