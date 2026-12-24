import { useRef, useState } from 'react'
import gsap from 'gsap'
import { useGSAP } from '@gsap/react'
import { Move } from 'lucide-react'
import DropsLogo, { CADUTA_GOCCE } from './DropsLogo.jsx'
import { fiumi, luoghi, PASSO } from '../data/mappa.js'
import { riduciMovimento } from '../lib/ambiente.js'
import { disegnaCorrente } from '../lib/corrente.js'
import { PASSAGGIO, POSA } from '../lib/moto.js'

// La mappa disegnata: rilievo (webp), fiumi (canvas, lib/corrente.js) e nomi (HTML, così restano
// leggibili a ogni larghezza e si traducono) su un unico FOGLIO 4/3, più grande
// del riquadro, che si trascina. I tre strati condividono la proiezione di
// references/mappa/genera.mjs: si sposta il foglio, mai uno strato da solo.

const NOME = 'whitespace-nowrap font-sans text-[0.72rem] leading-none text-moro lg:text-[0.8rem]'
const posto = ([x, y]) => ({ left: `${x}%`, top: `${y}%` })

// Che cosa sta al centro del riquadro, in % del foglio: all'apertura il maso,
// con l'Adige e la Paganella ancora in vista.
const CENTRO = { x: 54.2, y: 50 }
// Da dove il foglio arriva scivolando: dice da sé che la mappa si muove.
const PARTENZA = { x: 62, y: 54 }
const PASSO_TASTI = 6
// Quanto prosegue il foglio al rilascio, dalla velocità in % al secondo.
const slancio = (v) => gsap.utils.clamp(-10, 10, v * 0.2)
const FRECCE = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }

const SPESSORE = { adige: 2.2, avisio: 1.4, noce: 1.4 }

// Gli affluenti per primi: l'Adige passa sopra le confluenze.
const CORSI = ['noce', 'avisio', 'adige'].map((nome) => ({
  nome,
  punti: fiumi[nome].split(',').map((p) => p.split(' ').map(Number)),
  passo: PASSO,
  spessore: SPESSORE[nome],
}))
// Oltre 2 la differenza non si vede e i pixel raddoppiano.
const DENSITA_MASSIMA = 2

function Luogo({ dove, nome, lato, cima = false, className = '' }) {
  return (
    <span className={`mappa-nome absolute ${className}`} style={posto(dove)}>
      {cima ? (
        <svg viewBox="0 0 10 8" className="absolute -left-[5px] -top-1 h-2 w-2.5 fill-moro">
          <path d="M5 0 10 8H0Z" />
        </svg>
      ) : (
        <span className="absolute -left-[2.5px] -top-[2.5px] h-[5px] w-[5px] rounded-full bg-moro" />
      )}
      <span className={`absolute ${NOME} ${lato}`}>{nome}</span>
    </span>
  )
}

export default function MappaTerritorio({ mappa }) {
  const ref = useRef(null)
  const foglio = useRef(null)
  const centro = useRef({ ...CENTRO })
  const presa = useRef(null)
  const tela = useRef(null)
  // Quanto di ogni fiume è arrivato e quanto brilla la corrente: lo stato
  // finale, che l'entrata riporta a zero.
  const acqua = useRef({ noce: 1, avisio: 1, adige: 1, forza: 1, t: 0 })
  const [toccata, setToccata] = useState(false)
  const { nomi } = mappa

  const limita = ({ x, y }) => {
    const f = misure.current
    return {
      x: gsap.utils.clamp(f.x / 2, 100 - f.x / 2, x),
      y: gsap.utils.clamp(f.y / 2, 100 - f.y / 2, y),
    }
  }
  // Le misure si leggono qui e solo quando cambiano, non a ogni frame.
  const misure = useRef(null)
  const misura = () => {
    const [w, h] = [ref.current.offsetWidth, ref.current.offsetHeight]
    const [W, H] = [foglio.current.offsetWidth, foglio.current.offsetHeight]
    const densita = Math.min(window.devicePixelRatio || 1, DENSITA_MASSIMA)
    misure.current = { w, h, W, H, densita, x: (w / W) * 100, y: (h / H) * 100 }
    Object.assign(tela.current, { width: Math.round(w * densita), height: Math.round(h * densita) })
    Object.assign(tela.current.style, { width: `${w}px`, height: `${h}px` })
    disegna()
  }
  const disegnaFiumi = () => {
    const { w, h, W, densita, x, y } = misure.current
    const { x: cx, y: cy } = centro.current
    const unita = W / 400
    disegnaCorrente(
      tela.current.getContext('2d'),
      CORSI.map((c) => ({ ...c, quota: acqua.current[c.nome] })),
      { x: (cx - x / 2) * 4, y: (cy - y / 2) * 3, w: w / unita, h: h / unita, scala: unita * densita },
      acqua.current,
    )
  }
  const disegna = () => {
    const { x, y, W, H } = misure.current
    const c = Object.assign(centro.current, limita(centro.current))
    const [sx, sy] = [c.x - x / 2, c.y - y / 2]
    foglio.current.style.transform = `translate3d(${-sx}%, ${-sy}%, 0)`
    // La tela sta fra rilievo e nomi, dentro il foglio, ma copre solo il
    // riquadro: si sposta al contrario e resta ferma.
    tela.current.style.transform = `translate3d(${(sx * W) / 100}px, ${(sy * H) / 100}px, 0)`
    disegnaFiumi()
  }
  const vaiA = (meta, duration) =>
    gsap.to(centro.current, {
      ...limita(meta),
      duration: riduciMovimento() ? 0 : duration,
      ease: POSA,
      overwrite: true,
      onUpdate: disegna,
    })

  useGSAP(
    () => {
      misura()
      const taglia = new ResizeObserver(misura)
      taglia.observe(ref.current)
      let viva = false
      const vista = new IntersectionObserver(([e]) => {
        viva = e.isIntersecting
      })
      vista.observe(ref.current)

      // L'entrata, a tempo e una volta sola: il foglio scivola al suo posto,
      // Noce e Avisio scendono dalle loro valli e confluiscono nell'Adige che
      // passa, poi l'acqua comincia a brillare e le gocce cadono sul maso. Con
      // movimento ridotto resta lo stato finale, fermo. Mai clearProps sulle
      // gocce (vedi ComingSoon).
      const mm = gsap.matchMedia()
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        Object.assign(centro.current, PARTENZA)
        const entrata = gsap
          .timeline({
            scrollTrigger: {
              trigger: ref.current,
              start: 'clamp(top 60%)',
              // Chi l'ha già presa in mano non se la vede portare via.
              onEnter: () => !presa.current && vaiA(CENTRO, 3.4),
            },
          })
          .from(acqua.current, { adige: 0, duration: 3.4, ease: PASSAGGIO }, 0)
          .from(acqua.current, { noce: 0, avisio: 0, duration: 2, ease: PASSAGGIO }, 0)
          .from(acqua.current, { forza: 0, duration: 1.6, ease: PASSAGGIO }, 1.8)
          .from('.drop', CADUTA_GOCCE, 1.3)
          .from('.mappa-punto', { scale: 0, duration: 0.6, ease: POSA }, 2.1)
          .from('.mappa-nome', { opacity: 0, duration: 0.8, stagger: 0.07, ease: POSA }, 2)
          .from('.mappa-invito', { opacity: 0, duration: 0.8, ease: POSA }, 3.2)
        disegna()

        // La corrente è lenta: a regime basta un frame su due. Fuori schermo si
        // ferma; mentre il foglio si muove ridisegna già `disegna`.
        let pari = false
        const scorri = (_, delta) => {
          if (!viva) return
          acqua.current.t += Math.min(delta, 100) / 1000
          pari = !pari
          if (pari || entrata.isActive()) disegnaFiumi()
        }
        gsap.ticker.add(scorri)
        return () => gsap.ticker.remove(scorri)
      })
      return () => {
        taglia.disconnect()
        vista.disconnect()
        gsap.killTweensOf(centro.current)
      }
    },
    { scope: ref },
  )

  // Trascinamento. `touch-pan-y` nel markup: col dito un gesto verticale resta
  // lo scroll della pagina (la mappa non deve intrappolare chi legge), uno che
  // parte di lato prende il foglio e da lì lo muove in tutte le direzioni.
  const prendi = (e) => {
    if (e.button !== 0 || presa.current?.attiva) return
    gsap.killTweensOf(centro.current)
    e.currentTarget.setPointerCapture(e.pointerId)
    presa.current = { attiva: true, id: e.pointerId, x: e.clientX, y: e.clientY, t: e.timeStamp, vx: 0, vy: 0 }
  }
  const trascina = (e) => {
    const p = presa.current
    if (!p?.attiva || e.pointerId !== p.id) return
    // Col dito si aspetta di sapere se il gesto va di lato: in verticale è lo
    // scroll, e la mappa non deve sussultare prima che il browser se lo prenda.
    if (e.pointerType === 'touch' && !p.mossa) {
      const lato = Math.abs(e.clientX - p.x)
      if (lato < 6 || lato < Math.abs(e.clientY - p.y)) return
      Object.assign(p, { x: e.clientX, y: e.clientY, t: e.timeStamp, mossa: true })
      return
    }
    const dx = (-(e.clientX - p.x) / misure.current.W) * 100
    const dy = (-(e.clientY - p.y) / misure.current.H) * 100
    const dt = Math.max(1, e.timeStamp - p.t)
    // Velocità in % al secondo, ammorbidita: l'ultimo evento da solo è rumore.
    p.vx += ((dx / dt) * 1000 - p.vx) * 0.4
    p.vy += ((dy / dt) * 1000 - p.vy) * 0.4
    Object.assign(p, { x: e.clientX, y: e.clientY, t: e.timeStamp })
    centro.current.x += dx
    centro.current.y += dy
    disegna()
    if (!toccata) setToccata(true)
  }
  const lascia = (e) => {
    const p = presa.current
    if (!p?.attiva || e.pointerId !== p.id) return
    p.attiva = false
    // Lo slancio, se la mano era ancora in moto al rilascio.
    if (e.type === 'pointerup' && e.timeStamp - p.t < 80 && Math.hypot(p.vx, p.vy) > 4)
      vaiA({ x: centro.current.x + slancio(p.vx), y: centro.current.y + slancio(p.vy) }, 1.1)
  }
  const tasti = (e) => {
    const verso = FRECCE[e.key]
    if (!verso || e.altKey || e.ctrlKey || e.metaKey) return
    e.preventDefault()
    presa.current ??= { attiva: false }
    vaiA({ x: centro.current.x + verso[0] * PASSO_TASTI, y: centro.current.y + verso[1] * PASSO_TASTI }, 0.6)
    setToccata(true)
  }

  return (
    <div
      ref={ref}
      role="group"
      tabIndex={0}
      aria-label={mappa.istruzioni}
      data-cursore
      onPointerDown={prendi}
      onPointerMove={trascina}
      onPointerUp={lascia}
      onPointerCancel={lascia}
      onKeyDown={tasti}
      className="relative aspect-square w-full cursor-grab touch-pan-y select-none overflow-hidden active:cursor-grabbing lg:aspect-[8/7]"
    >
      <div
        ref={foglio}
        className="absolute left-0 top-0 aspect-[4/3] w-[205%] will-change-transform sm:w-[180%] md:w-[205%] lg:w-[175%]"
      >
        <img
          src={mappa.src}
          alt={mappa.alt}
          draggable={false}
          loading="lazy"
          decoding="async"
          width="2000"
          height="1500"
          className="absolute inset-0 h-full w-full max-w-none"
        />
        <div aria-hidden="true" className="absolute inset-0 [text-shadow:0_0_3px_#F5F1EC,0_0_6px_#F5F1EC]">
          <canvas ref={tela} className="absolute left-0 top-0 max-w-none" />

          <span className={`mappa-nome absolute ${NOME}`} style={posto([49.5, 70])}>{nomi.adige}</span>
          <span className={`mappa-nome absolute ${NOME}`} style={posto([66, 59.5])}>{nomi.avisio}</span>
          <span className={`mappa-nome absolute ${NOME}`} style={posto([42.5, 22])}>{nomi.noce}</span>

          {/* Sotto lg le gocce del segnaposto coprono il punto di San Michele. */}
          <Luogo dove={luoghi.sanMichele} nome={nomi.sanMichele} lato="left-2 bottom-1" className="hidden lg:block" />
          <Luogo dove={luoghi.giovo} nome={nomi.giovo} lato="bottom-2 -translate-x-1/2" />
          <Luogo dove={luoghi.cembra} nome={nomi.cembra} lato="right-2.5 -top-[0.4rem]" />
          <Luogo dove={luoghi.lavis} nome={nomi.lavis} lato="right-2.5 -top-[0.4rem]" />
          <Luogo dove={luoghi.mezzocorona} nome={nomi.mezzocorona} lato="bottom-2 -translate-x-1/2" />
          <Luogo dove={luoghi.trento} nome={nomi.trento} lato="left-2.5 -top-[0.4rem]" />
          <Luogo dove={luoghi.paganella} nome={nomi.paganella} lato="bottom-2.5 -translate-x-1/2" cima />
          <Luogo dove={luoghi.brenta} nome={nomi.brenta} lato="left-3 -top-[0.35rem]" cima />

          <span className="absolute" style={posto(luoghi.maso)}>
            <span className="mappa-punto absolute -left-1 -top-1 h-2 w-2 rounded-full bg-antracite" />
            <DropsLogo className="absolute bottom-2 left-0 h-9 w-auto max-w-none -translate-x-1/2 text-antracite xl:h-12" />
            <span className="mappa-nome absolute bottom-3 left-[1.1rem] whitespace-nowrap font-display text-[0.72rem] font-bold leading-none text-antracite sm:text-[0.8rem] lg:text-base xl:bottom-4 xl:left-7">
              {nomi.maso}
            </span>
          </span>
        </div>
      </div>

      {/* L'invito se ne va al primo gesto. */}
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute bottom-3 left-3 transition-opacity duration-500 ${toccata ? 'opacity-0' : ''}`}
      >
        <span className="mappa-invito flex items-center gap-2 rounded-full bg-creta/90 px-3 py-2 font-sans text-[0.72rem] leading-none text-moro">
          <Move size={13} strokeWidth={1.5} />
          {mappa.invito}
        </span>
      </span>
    </div>
  )
}
