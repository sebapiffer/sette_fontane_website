import { useEffect, useRef } from 'react'
import { useRottaMostrata } from '../lib/rotta.js'
import { titoliPagina, titoloNonTrovata } from '../data/content.js'

// Quello che un browser fa da sé a ogni caricamento e una SPA deve rifare a
// mano al cambio rotta: titolo della scheda e fuoco sul nuovo contenuto. Senza
// il secondo, chi naviga da tastiera o con uno screen reader resta sul <body> e
// nessuno gli dice che la pagina è cambiata.
export default function RottaAttiva() {
  const { pathname } = useRottaMostrata().location
  // Confronto col valore precedente, non un flag "primo giro": al caricamento
  // il fuoco non va toccato, e così regge anche il doppio effect di StrictMode.
  const precedente = useRef(pathname)

  useEffect(() => {
    // Un link esterno può arrivare con la barra finale.
    const percorso = pathname.replace(/\/+$/, '') || '/'
    document.title = titoliPagina[percorso] ?? titoloNonTrovata
    if (precedente.current === pathname) return
    precedente.current = pathname
    document.querySelector('main')?.focus({ preventScroll: true })
  }, [pathname])

  return null
}
