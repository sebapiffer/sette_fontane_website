import { sipario } from './ambiente.js'
import { interrompiPosa, posaScroll } from './scorri.js'

// Che cosa succede quando la pagina si ferma. Le animazioni agganciate allo
// scroll restano dove ci si ferma, e alcune a metà sono brutte. Due rimedi:
//
// - ZONE: tratti in cui è l'impaginazione a essere a metà di uno scambio (la
//   hero che sfuma, il titolo della cantina che sale in testata). La pagina
//   prosegue da sola fino al bordo della zona.
// - REVEAL: testi e foto. Sono troppi per spostare la pagina a ogni sosta: si
//   completano a tempo, sul posto.
//
// Non si usa lenis/snap (tira anche da fuori zona, e ascolta solo rotella e
// tocco) né lo `snap` di ScrollTrigger (scrive lo scroll alle spalle di Lenis).
const zone = new Set()
const reveal = new Set()

// Chi è entrato in una zona di così poco torna da dove veniva.
const SOGLIA = 0.1
// Px oltre il bordo a cui si atterra: sul valore esatto lo scroll arrotondato
// può restare un soffio prima dello scambio.
const FRANCO = 2
// Ms di silenzio dopo i quali il gesto è finito.
const QUIETE = 140
// I reveal aspettano di più: fra uno scatto di rotella e l'altro devono restare
// in mano a chi scorre.
const QUIETE_REVEAL = 350

const registra = (insieme) => (fn) => {
  insieme.add(fn)
  return () => insieme.delete(fn)
}

// `leggi` ritorna { inizio, fine, su?, giu? } in px di scroll, misurati al
// momento della sosta. su/giu sono le destinazioni, se diverse dai bordi.
export const registraZona = registra(zone)
// `completa(y)` gira a ogni sosta in cui nessuna zona si aggancia; y è dove la
// pagina si ferma (o si sta per fermare).
export const registraReveal = registra(reveal)

function destinazione(y, verso) {
  for (const leggi of zone) {
    const { inizio, fine, su = inizio - FRANCO, giu = fine + FRANCO } = leggi()
    if (y <= inizio || y >= fine) continue
    const parte = (y - inizio) / (fine - inizio)
    // Decide il verso, non il bordo più vicino: chi scende a piccoli scatti di
    // rotella verrebbe riportato indietro a ogni pausa.
    // Chi c'è entrato appena torna al bordo, non alla destinazione: quella della
    // hero è lontana, e chi risale si vedrebbe rispedito in giù.
    if (verso > 0) return parte < SOGLIA ? inizio - FRANCO : giu
    if (verso < 0) return parte > 1 - SOGLIA ? fine + FRANCO : su
    return parte < 0.5 ? su : giu
  }
  return null
}

// Avviata da SmoothScroll insieme a Lenis: con movimento ridotto non esiste.
//
// Con la rotella non si aspetta che la pagina sia ferma: la coda di Lenis dura
// circa un secondo, e per tutto quel tempo si vedrebbe lo stato a metà. Lenis sa
// già dove si fermerà (targetScroll), quindi si decide a gesto finito e si devia
// il movimento in corso. Tocco, tastiera e barra scorrono per conto del browser:
// lì si aspetta il silenzio degli eventi scroll.
export function avviaSosta(lenis) {
  let ultimo = window.scrollY
  let verso = 0
  let premuto = false
  let timer
  let timerReveal

  const libera = () =>
    !lenis.isStopped && !premuto && !sipario() && !document.documentElement.dataset.sfZoom

  // Ritorna true se la pagina si aggancia a una zona.
  const aggancia = (y) => {
    const meta = destinazione(y, verso)
    if (meta !== null) posaScroll(meta)
    return meta !== null
  }
  const completa = (y) => reveal.forEach((fn) => fn(y))

  const ferma = () => {
    if (!libera()) return
    // Uno scroll animato ancora in volo (menu, aggancio, coda): si ripassa dopo.
    if (lenis.isScrolling === 'smooth') return attendi()
    if (!aggancia(window.scrollY)) completa(window.scrollY)
  }
  const attendi = () => {
    clearTimeout(timer)
    timer = setTimeout(ferma, QUIETE)
  }

  const suScroll = () => {
    const y = window.scrollY
    if (y !== ultimo) verso = Math.sign(y - ultimo)
    ultimo = y
    attendi()
  }

  let timerRotella
  const togliRotella = lenis.on('virtual-scroll', ({ deltaY, event }) => {
    if (event.type !== 'wheel' || event.ctrlKey || !deltaY) return
    clearTimeout(timerRotella)
    clearTimeout(timerReveal)
    // Vale solo finché a muovere la pagina è ancora la rotella: una voce di menu
    // o un aggancio partiti nel frattempo hanno la loro destinazione.
    const inCoda = () => libera() && lenis.isScrolling === 'smooth' && !lenis.userData.guidato
    timerRotella = setTimeout(() => {
      if (!inCoda()) return
      verso = Math.sign(deltaY)
      aggancia(lenis.targetScroll)
    }, QUIETE)
    timerReveal = setTimeout(() => inCoda() && completa(lenis.targetScroll), QUIETE_REVEAL)
  })

  // Dito o mouse giù (anche sulla barra): nessun aggancio finché non si lascia.
  const giu = () => {
    premuto = true
    interrompiPosa()
  }
  const su = () => {
    if (!premuto) return
    premuto = false
    attendi()
  }
  // Dopo un trascinamento, o sulla barra, mouseup può non arrivare mai.
  const muove = (e) => e.buttons === 0 && su()

  const ascolti = [
    ['scroll', suScroll],
    ['keydown', interrompiPosa],
    ['touchstart', giu],
    ['touchend', su],
    ['touchcancel', su],
    ['mousedown', giu],
    ['mouseup', su],
    ['mousemove', muove],
  ]
  ascolti.forEach(([tipo, fn]) => window.addEventListener(tipo, fn, { passive: true }))
  return () => {
    togliRotella()
    ;[timer, timerRotella, timerReveal].forEach(clearTimeout)
    ascolti.forEach(([tipo, fn]) => window.removeEventListener(tipo, fn))
  }
}
