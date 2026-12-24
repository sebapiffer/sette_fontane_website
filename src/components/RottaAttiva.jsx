import { useEffect, useRef } from 'react'
import { useRottaMostrata } from '../lib/rotta.js'
import { useContenuti, useLingua } from '../lib/lingua.js'

// Quello che un browser fa da sé a ogni caricamento e una SPA deve rifare a
// mano al cambio rotta: titolo della scheda e fuoco sul nuovo contenuto. Senza
// il secondo, chi naviga da tastiera o con uno screen reader resta sul <body> e
// nessuno gli dice che la pagina è cambiata.
export default function RottaAttiva() {
  const { pathname } = useRottaMostrata().location
  const { lingua, percorso } = useLingua()
  const { titoliPagina, titoloNonTrovata, interfaccia } = useContenuti()
  // Confronto col valore precedente, non un flag "primo giro": al caricamento
  // il fuoco non va toccato, e così regge anche il doppio effect di StrictMode.
  const precedente = useRef(percorso)

  useEffect(() => {
    document.documentElement.lang = lingua
    document.querySelector('meta[name="description"]').content = interfaccia.descrizione
    document.title = titoliPagina[percorso] ?? titoloNonTrovata
    // Cambiata solo la lingua: il fuoco resta sul selettore.
    if (precedente.current === percorso) return
    precedente.current = percorso
    document.querySelector('main')?.focus({ preventScroll: true })
  }, [pathname])

  return null
}
