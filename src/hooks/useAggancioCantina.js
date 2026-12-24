import { useLayoutEffect, useState } from 'react'
import gsap from 'gsap'
import { riduciMovimento } from '../lib/ambiente.js'
import { registraZona } from '../lib/sosta.js'
import { sanFlorian, vini } from '../data/content.js'

// Px di scroll, prima dell'aggancio, in cui il titolo si stringe fino alla
// misura della testata. 70 è dove il titolo sfiora la testata: prima si
// stringerebbe a mezz'aria, dopo passerebbe sul logo ancora in scena.
const AVVICINAMENTO = 70
// Curve nello scroll, non nel tempo: più dolci di quelle di lib/moto.js. inOut
// per ciò che cambia misura, out per ciò
// che se ne va.
const CURVA_MISURA = gsap.parseEase('power2.inOut')
const CURVA_USCITA = gsap.parseEase('power2.out')
// La posata: quanta strada resta (0–1) a schermo, data quella che resta nello
// scroll. Parte alla velocità della pagina (pendenza 1) e arriva da ferma
// (pendenza 0): il titolo rallenta fino a posarsi, senza strappi ai due capi.
const posata = (t) => t * t * (2 - t)
const ALTEZZA_GOCCE = 40
const ARIA_BURGER = 14

// Il titolo "La nostra cantina" prende il posto della testata finché si è nel
// capitolo dei vini. La fascia NON diventa sticky né pinnata: resta nel flusso,
// perché il Viticcio ne misura i fili via offsetTop. Il titolo vero si
// rimpicciolisce mentre sale e, quando il suo centro tocca quello della
// testata, passa il testimone alla copia fissa, identica in quel punto. A fine
// San Florian la fascia fissa viene spinta fuori dal bordo della sezione.
//
// Lo scambio e le misure si scrivono direttamente sul DOM, nello stesso frame:
// via stato React arriverebbero in ritardo e si vedrebbe uno sfarfallio. Lo
// stato (`fase`) governa solo ciò che ha una transizione sua.
//   fuori → arrivo (il logo del sito cede il posto) → agganciata → uscita
export default function useAggancioCantina({ testata, fascia, burger, pathname }) {
  const [fase, setFase] = useState('fuori')

  useLayoutEffect(() => {
    const sezione = document.getElementById(vini.id)
    const riga = sezione?.querySelector('.vini-riga')
    const capitolo = document.getElementById(sanFlorian.id)
    const barra = fascia.current
    const copia = barra.querySelector('.cantina-copia')
    const fondo = barra.querySelector('.cantina-fondo')
    const filo = barra.querySelector('.cantina-filo')
    const filiRiga = riga?.querySelectorAll('.vini-filo')

    const smonta = () => {
      barra.style.visibility = 'hidden'
      setFase('fuori')
    }
    if (!riga || !capitolo) {
      smonta()
      return
    }

    // Tutto ciò che si legge dal layout, in coordinate di pagina: lo scroll non
    // lo cambia, quindi si rilegge solo quando cambia l'impaginazione. Leggerlo a
    // ogni evento di scroll, dopo le scritture di GSAP, farebbe rifare il layout
    // a ogni frame per tutta la pagina.
    let quote
    const leggiQuote = () => {
      const altezza = testata.current.offsetHeight
      const y = window.scrollY
      const { top, bottom } = sezione.getBoundingClientRect()
      // offsetLeft/offsetWidth ignorano i transform: la misura non risente
      // della scala che si sta applicando.
      // La metà più larga dipende dalla lingua: "La nostra" a sinistra,
      // "cellar" a destra.
      const [sinistra, destra] = riga.querySelectorAll('p')
      const mezzaRiga = riga.offsetWidth / 2
      const mezzoTitolo = Math.max(
        mezzaRiga - sinistra.offsetLeft,
        destra.offsetLeft + destra.offsetWidth - mezzaRiga
      )
      const spazio =
        burger.current.getBoundingClientRect().left - riga.offsetWidth / 2 - ARIA_BURGER
      quote = {
        altezza,
        centro: altezza / 2,
        // Il centro della riga nel flusso, letto dalla sezione: il rect della
        // riga comprenderebbe lo spostamento scritto qui sotto.
        centroRiga: top + y + riga.offsetTop + riga.offsetHeight / 2,
        fondoSezione: bottom + y,
        fondoCapitolo: capitolo.getBoundingClientRect().bottom + y,
        altezzaPagina: document.documentElement.scrollHeight,
        minima: Math.min(1, ALTEZZA_GOCCE / riga.offsetHeight, spazio / mezzoTitolo),
      }
    }

    // `distanza`: px all'aggancio. `fine`: px a cui la copia è uscita del tutto.
    const misura = () => {
      const { altezza, centro } = quote
      const y = window.scrollY
      const distanza = quote.centroRiga - y - centro
      const fondoSezione = quote.fondoSezione - y
      const fondoCapitolo = quote.fondoCapitolo - y
      // Su uno schermo alto la pagina finisce prima che San Florian sia uscito:
      // si anticipa l'uscita di quanto manca, o davanti ai contatti resterebbe
      // il titolo della cantina, magari a metà della spinta.
      const scrollMassimo = quote.altezzaPagina - window.innerHeight
      const alFondo = quote.fondoCapitolo - scrollMassimo
      const fine = fondoCapitolo - Math.max(0, alFondo + 24)
      return { altezza, centro, fondoSezione, distanza, fine }
    }

    let fermoA = null
    const aggiorna = () => {
      const { altezza, centro, fondoSezione, distanza, fine } = misura()
      const { minima } = quote
      // Prima e dopo il capitolo non c'è niente da muovere: lo stato di riposo si
      // scrive una volta sola.
      const riposo = distanza > AVVICINAMENTO ? 'prima' : fine <= 0 ? 'dopo' : null
      if (riposo && riposo === fermoA) return
      fermoA = riposo

      const avanzamento = Math.min(1, Math.max(0, 1 - distanza / AVVICINAMENTO))
      const fermo = riduciMovimento() || avanzamento === 0
      const scala = 1 - (1 - minima) * CURVA_MISURA(avanzamento)
      const resto = 1 - avanzamento
      const anticipo = (posata(resto) - resto) * AVVICINAMENTO

      const agganciata = distanza <= 0
      const visibile = agganciata && fine > 0
      riga.style.transform = fermo ? '' : `translateY(${anticipo}px) scale(${scala})`
      riga.style.visibility = agganciata ? 'hidden' : ''
      // I fili laterali la copia non li ha: se ne vanno prima del passaggio.
      filiRiga.forEach((f) => (f.style.opacity = 1 - CURVA_USCITA(avanzamento)))
      copia.style.transform = `translateY(-50%) scale(${minima})`
      barra.style.visibility = visibile ? 'visible' : 'hidden'
      barra.style.transform = `translateY(${Math.min(0, fine - altezza)}px)`
      // Dietro la copia c'è ancora la fascia vera: il fondo si chiude via via che
      // questa esce, così il Viticcio che le passa sopra sfuma e non è troncato.
      // Quando il filo di chiusura arriva sotto la testata, si ferma lì.
      const corsa = fondoSezione - distanza - altezza
      const chiusura = Math.min(1, Math.max(0, -distanza / Math.max(1, corsa)))
      fondo.style.opacity = chiusura
      filo.style.opacity = chiusura === 1 ? 1 : 0

      if (distanza > AVVICINAMENTO || fine <= 8) setFase('fuori')
      else if (!agganciata) setFase('arrivo')
      else setFase(fine > centro ? 'agganciata' : 'uscita')
    }

    const rimisura = () => {
      leggiQuote()
      fermoA = null
      aggiorna()
    }
    rimisura()
    // Né a mezz'aria in arrivo né tagliato dal bordo in uscita: fermandosi lì
    // la pagina prosegue fino a scambio concluso (lib/sosta.js).
    const annullaArrivo = registraZona(() => {
      const fine = window.scrollY + misura().distanza
      return { inizio: fine - AVVICINAMENTO, fine }
    })
    const annullaUscita = registraZona(() => {
      const { altezza, fine } = misura()
      return { inizio: window.scrollY + fine - altezza, fine: window.scrollY + fine }
    })
    // Niente requestAnimationFrame: gli eventi scroll arrivano già una volta
    // per frame, e un giro in più farebbe saltare il passaggio di testimone.
    window.addEventListener('scroll', aggiorna, { passive: true })
    window.addEventListener('resize', rimisura)
    // Font e immagini in arrivo spostano le sezioni senza alcuno scroll.
    const osservatore = new ResizeObserver(rimisura)
    osservatore.observe(document.body)
    osservatore.observe(riga)
    return () => {
      annullaArrivo()
      annullaUscita()
      window.removeEventListener('scroll', aggiorna)
      window.removeEventListener('resize', rimisura)
      osservatore.disconnect()
      riga.style.transform = ''
      riga.style.visibility = ''
      filiRiga.forEach((f) => (f.style.opacity = ''))
    }
  }, [pathname, testata, fascia, burger])

  return fase
}
