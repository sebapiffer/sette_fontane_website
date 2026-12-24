import { useContext } from 'react'
import { useLocation } from 'react-router-dom'
import * as it from '../data/content.js'
import * as en from '../data/content.en.js'
import { RottaMostrata } from './rotta.js'

// La lingua sta nell'URL e da nessun'altra parte: l'italiano alla radice,
// l'inglese sotto /en con gli stessi indirizzi (/chi-siamo ↔ /en/chi-siamo).
// Così un link si condivide nella lingua in cui lo si legge, il cambio è un
// normale cambio pagina (sipario compreso) e nel browser non resta una
// preferenza da dichiarare nell'informativa cookie.
export const LINGUE = ['it', 'en']

// '/en/chi-siamo' → { lingua: 'en', percorso: '/chi-siamo' }
export function scomponi(pathname) {
  const inglese = /^\/en(?=\/|$)/.test(pathname)
  const resto = inglese ? pathname.slice(3) : pathname
  return { lingua: inglese ? 'en' : 'it', percorso: resto.replace(/\/+$/, '') || '/' }
}

// L'indirizzo di una pagina in una lingua. `a` è sempre quello italiano, con o
// senza ancora: '/', '/chi-siamo', '/#contatti'.
export const indirizzo = (lingua, a) =>
  lingua === 'it' ? a : `/en${a === '/' ? '' : a}`

// L'inglese contiene solo i testi: immagini, id, ancore e contatti vengono dalla
// base italiana. Una voce non tradotta ricade sull'italiano.
function fondi(base, sopra) {
  if (sopra === undefined) return base
  if (Array.isArray(base)) return base.map((v, i) => fondi(v, sopra[i]))
  if (base && typeof base === 'object')
    return Object.fromEntries(Object.keys(base).map((k) => [k, fondi(base[k], sopra[k])]))
  return sopra
}

const CONTENUTI = { it, en: fondi(it, en) }

// `verso` localizza un indirizzo interno: ogni <Link> deve passare di lì, o
// dalla versione inglese si ricadrebbe in quella italiana.
export function useLingua() {
  // Si segue la rotta MOSTRATA: i testi cambiano a sipario chiuso. Fuori da
  // PageTransition (age gate, banner) non c'è, e vale quella dell'URL.
  const url = useLocation()
  const { pathname } = useContext(RottaMostrata)?.location ?? url
  const { lingua, percorso } = scomponi(pathname)
  return { lingua, percorso, verso: (a) => indirizzo(lingua, a) }
}

export const useContenuti = () => CONTENUTI[useLingua().lingua]
