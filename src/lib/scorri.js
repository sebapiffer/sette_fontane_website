import gsap from 'gsap'
import { getLenis } from './lenis.js'
import { riduciMovimento } from './ambiente.js'
import { PASSAGGIO } from './moto.js'
import { ritmoLimitato } from './ritmo.js'

// Movimenti di scroll "d'autore" (le voci del menu), in un punto solo: li
// usano sia la Navbar (click a pagina già aperta) sia ScrollToTop (arrivo su
// una sezione dopo un cambio rotta), che devono muoversi allo stesso modo.
//
// Con Lenis attivo si guida lui, mai window.scrollTo: il suo ciclo raf
// insegue una propria posizione virtuale e al frame successivo annullerebbe
// qualunque scroll fatto alle sue spalle. Senza Lenis (prefers-reduced-motion:
// SmoothScroll non lo monta nemmeno) si ricade sulle API native.

// Abbastanza lento da leggersi come un viaggio attraverso la pagina — è il
// punto della richiesta: dalla hero si deve *vedere* scendere fino alla
// sezione — senza diventare un'attesa.
const DURATA = 1.6
// Distingue i movimenti nostri dalla coda della rotella (lib/sosta.js).
const GUIDATO = { guidato: true }
// La curva va detta: quella di default di Lenis fa metà strada in 0,2 s.
const VIAGGIO = { duration: DURATA, easing: PASSAGGIO, userData: GUIDATO }

// Con i frame dimezzati (lib/ritmo.js) il movimento passa al browser, che lo
// tiene fluido: durata e curva le decide lui, ed è il prezzo da pagare. Lenis si
// ferma prima, o al frame dopo riporterebbe la pagina sulla sua strada.
function scorriNativo(y) {
  const lenis = getLenis()
  if (lenis.isScrolling === 'smooth') {
    lenis.stop()
    lenis.start()
  }
  window.scrollTo({ top: y, behavior: 'smooth' })
}

export function vaiAllaSezione(hash, { immediato = false } = {}) {
  const target = document.querySelector(hash)
  if (!target) return false

  const secco = immediato || riduciMovimento()
  const lenis = getLenis()

  // Lenis rimisura la pagina con ritardo: dopo un cambio rotta taglierebbe la
  // destinazione sull'altezza di quella vecchia.
  lenis?.resize()
  if (lenis && !secco && ritmoLimitato())
    scorriNativo(target.getBoundingClientRect().top + window.scrollY)
  else if (lenis) lenis.scrollTo(target, secco ? { immediate: true } : VIAGGIO)
  else target.scrollIntoView({ behavior: secco ? 'auto' : 'smooth', block: 'start' })

  return true
}

// Aggancio alla sosta (lib/sosta.js): la pagina, a metà di uno scambio, prosegue
// da sola fino a `y`. Lenta di proposito: deve sembrare che si posi, non che
// scatti. Mai `lock`: chi legge deve poterla interrompere.
const durataPosa = (strada) => gsap.utils.clamp(1.5, 2.1, 1.4 + strada / 850)

// Una curva 0→1 che parte alla velocità `k` che la pagina ha già (in strade per
// durata) e arriva da ferma. È ciò che toglie lo strappo: una ease qualsiasi
// frenerebbe di colpo per ripartire, o scatterebbe subito alla velocità massima.
// Fino a 2,5 è il polinomio di minimo strappo (oltre, supererebbe l'arrivo e
// tornerebbe indietro); più veloce di così resta solo da rallentare.
const curvaPosa = (k) =>
  k > 2.5
    ? (t) => 1 - (1 - t) ** k
    : (t) => t ** 3 * (10 - 15 * t + 6 * t * t) + k * (t - 6 * t ** 3 + 8 * t ** 4 - 3 * t ** 5)

export function posaScroll(y) {
  const lenis = getLenis()
  if (!lenis) return
  if (ritmoLimitato()) return scorriNativo(y)
  // Px al secondo della coda di Lenis: insegue la destinazione a `lerp` per
  // frame da 1/60. Va letta prima di resize(), che la azzera.
  const inMoto = lenis.isScrolling === 'smooth'
  const velocita = inMoto ? (lenis.targetScroll - lenis.animatedScroll) * lenis.options.lerp * 60 : 0
  if (!inMoto) lenis.resize()
  const strada = y - lenis.animatedScroll
  if (!strada) return
  const duration = durataPosa(Math.abs(strada))
  // Sotto: verso opposto (si torna al bordo), si inverte senza andare lontano.
  // Sopra: con molto slancio la strada finirebbe tutta nei primi istanti.
  const k = gsap.utils.clamp(-2, 4, (velocita * duration) / strada)
  lenis.scrollTo(y, { duration, easing: curvaPosa(k), userData: { guidato: true, posa: true } })
}

// Ferma solo l'aggancio: ogni altro scroll azzera userData.
export function interrompiPosa() {
  const lenis = getLenis()
  if (lenis?.isScrolling !== 'smooth' || !lenis.userData.posa) return
  lenis.stop()
  lenis.start()
}

// Ritorno secco a una posizione già vista (tasto Indietro).
export function ripristinaScroll(y) {
  const lenis = getLenis()
  if (lenis) {
    lenis.resize()
    lenis.scrollTo(y, { immediate: true, force: true })
    return
  }
  window.scrollTo({ top: y, left: 0, behavior: 'instant' })
}

export function vaiInCima({ immediato = false } = {}) {
  const secco = immediato || riduciMovimento()
  const lenis = getLenis()

  if (lenis && !secco && ritmoLimitato()) return scorriNativo(0)
  if (lenis) {
    // force: il salto secco è un cambio pagina e deve riuscire anche a scroll
    // bloccato (tasto Indietro col menu aperto).
    lenis.scrollTo(0, secco ? { immediate: true, force: true } : VIAGGIO)
    return
  }
  // scroll-behavior: smooth è dichiarato su html (index.css) e si applica
  // anche a scrollTo() quando behavior è il default: per un salto davvero
  // istantaneo va forzato 'instant', non lasciato 'auto'.
  const root = document.documentElement
  const precedente = root.style.scrollBehavior
  if (secco) root.style.scrollBehavior = 'auto'
  window.scrollTo({ top: 0, left: 0, behavior: secco ? 'instant' : 'smooth' })
  root.style.scrollBehavior = precedente
}
