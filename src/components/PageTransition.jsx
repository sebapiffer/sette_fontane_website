import { useLayoutEffect, useRef, useState } from 'react'
import { useLocation, useNavigationType } from 'react-router-dom'
import gsap from 'gsap'
import DropsLogo, { CADUTA_GOCCE } from './DropsLogo.jsx'
import { riduciMovimento, calaSipario, alzaSipario } from '../lib/ambiente.js'
import { RottaMostrata } from '../lib/rotta.js'
import { PASSAGGIO } from '../lib/moto.js'

// Sipario fra una pagina e l'altra, nello stesso linguaggio dell'apertura del
// sito: il fondo antracite si chiude sulla pagina che si lascia, le sette gocce
// cadono in formazione, e si riapre su quella nuova.
//
// La pagina si scambia a sipario CHIUSO: questo componente trattiene la rotta
// mostrata (vedi lib/rotta.js) finché la copertura non è piena. Le gocce partono
// dopo lo scambio e non durante: il montaggio della nuova pagina occupa il main
// thread, e a metà caduta si vedrebbe come uno scatto.
//
// Con movimento ridotto lo scambio è immediato.
const CHIUSURA = 0.35
const APERTURA = 0.5
// Più svelte che nel preloader: lì si aspetta un caricamento, qui no.
const GOCCE = { ...CADUTA_GOCCE, duration: 0.55, stagger: 0.05 }
// Il logo completo resta un istante, o non si farebbe in tempo a leggerlo.
const PAUSA = 0.05

export default function PageTransition({ children }) {
  const location = useLocation()
  const tipo = useNavigationType()
  const [mostrata, setMostrata] = useState({ location, tipo })
  // Se si riparte verso un'altra pagina a sipario ancora in moto, conta l'ultima.
  const ultima = useRef(null)
  ultima.current = { location, tipo }

  const ref = useRef(null)
  const gocce = useRef(null)
  const moto = useRef(null)
  const attesa = useRef(0)

  // Un'unica tween delle gocce, riavvolta ogni volta: ricrearla a metà corsa
  // prenderebbe come arrivo una posizione intermedia.
  useLayoutEffect(() => {
    const ctx = gsap.context(() => {
      gocce.current = gsap.from('.drop', { ...GOCCE, paused: true })
    }, ref)
    return () => ctx.revert()
  }, [])

  const ferma = () => {
    cancelAnimationFrame(attesa.current)
    moto.current?.kill()
    gocce.current.pause()
  }

  const apri = (ritardo = 0) => {
    moto.current = gsap.to(ref.current, {
      autoAlpha: 0,
      duration: APERTURA,
      delay: ritardo,
      ease: PASSAGGIO,
      // Le entrate della pagina partono mentre si scopre, non dietro.
      onStart: alzaSipario,
    })
  }

  useLayoutEffect(() => {
    if (location === mostrata.location) return
    const stessaPagina = location.pathname === mostrata.location.pathname
    ferma()
    if (stessaPagina || riduciMovimento()) {
      setMostrata(ultima.current)
      // Tornati indietro prima che il sipario si chiudesse: si riapre e basta.
      apri()
      return
    }
    calaSipario()
    gocce.current.pause(0)
    moto.current = gsap.to(ref.current, {
      autoAlpha: 1,
      duration: CHIUSURA,
      ease: PASSAGGIO,
      onComplete: () => setMostrata(ultima.current),
    })
  }, [location])

  // Pagina scambiata. Due frame per lasciar finire il montaggio, poi le gocce.
  const precedente = useRef(mostrata.location.pathname)
  useLayoutEffect(() => {
    if (precedente.current === mostrata.location.pathname) return
    precedente.current = mostrata.location.pathname
    if (riduciMovimento()) return
    attesa.current = requestAnimationFrame(() => {
      attesa.current = requestAnimationFrame(() => {
        gocce.current.eventCallback('onComplete', () => apri(PAUSA)).restart()
      })
    })
  }, [mostrata.location.pathname])

  return (
    <RottaMostrata.Provider value={mostrata}>
      {children}
      <div
        ref={ref}
        aria-hidden="true"
        className="pointer-events-none invisible fixed inset-0 z-[90] flex items-center justify-center bg-antracite opacity-0"
      >
        <DropsLogo className="h-[clamp(6rem,14vh,9rem)] w-auto text-tortora" />
      </div>
    </RottaMostrata.Provider>
  )
}
