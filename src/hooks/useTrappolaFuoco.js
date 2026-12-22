import { useEffect, useRef } from 'react'

const FOCALIZZABILI = 'a[href], button:not([disabled])'

// Un elemento nascosto (visibility: hidden, o senza box) non può ricevere il
// fuoco: va scartato, o la trappola punterebbe a qualcosa che non risponde.
const visibile = (el) =>
  el.getClientRects().length > 0 && getComputedStyle(el).visibility === 'visible'

// Trappola del fuoco per i dialoghi a tutto schermo (age gate, zoom di San
// Florian): finché `attivo`, Tab gira solo dentro `ref`. In cattura sul
// document e non sul contenitore: se il fuoco è ancora fuori (sul <body>) un
// handler locale non vedrebbe mai il Tab per riprenderselo.
//
// La lista si rilegge a ogni pressione, perché la visibilità cambia: nello zoom
// l'indicatore di scroll sparisce appena si scorre.
//
// `primaDiRientrare` gira quando il fuoco è fuori, PRIMA di cercare dove
// portarlo: serve a chi deve concludere un'entrata che tiene i pulsanti nascosti.
export default function useTrappolaFuoco(ref, attivo, primaDiRientrare) {
  const rientro = useRef(primaDiRientrare)
  rientro.current = primaDiRientrare

  useEffect(() => {
    if (!attivo) return
    const suTab = (e) => {
      if (e.key !== 'Tab' || !ref.current) return
      const corrente = document.activeElement
      const fuori = !ref.current.contains(corrente)
      if (fuori) rientro.current?.()

      const fuochi = [...ref.current.querySelectorAll(FOCALIZZABILI)].filter(visibile)
      if (!fuochi.length) return

      // Si interviene solo ai bordi: se nel verso del Tab c'è ancora un
      // elemento, ci pensa il browser. Si guarda la posizione nel documento e
      // non l'indice, perché il fuoco può stare su un nodo che non è in lista
      // (un titolo con tabIndex -1).
      const verso = e.shiftKey
        ? Node.DOCUMENT_POSITION_PRECEDING
        : Node.DOCUMENT_POSITION_FOLLOWING
      const altri = fuochi.some((el) => corrente.compareDocumentPosition(el) & verso)
      if (!fuori && altri) return

      e.preventDefault()
      const bordo = e.shiftKey && !fuori ? fuochi[fuochi.length - 1] : fuochi[0]
      bordo.focus()
    }
    document.addEventListener('keydown', suTab, true)
    return () => document.removeEventListener('keydown', suTab, true)
  }, [ref, attivo])
}
