import gsap from 'gsap'
import { CustomEase } from 'gsap/CustomEase'
import { CURVE } from './curve.js'

// Le curve di lib/curve.js per GSAP e Lenis. Si esportano le FUNZIONI e non i
// nomi: un nome non ancora registrato ricadrebbe in silenzio su quella di default.
gsap.registerPlugin(CustomEase)
const crea = (nome) => CustomEase.create(nome, CURVE[nome].join(','))

export const POSA = crea('posa')
export const PASSAGGIO = crea('passaggio')
export const CONGEDO = crea('congedo')
export const VOLO = crea('volo')

// Per ciò che è agganciato allo SCROLL: lì la curva è nello spazio, non nel
// tempo, e POSA consumerebbe tutto sul bordo basso della finestra, prima che si
// veda. La usa anche l'inchiostro a tempo: è un colore che si spegne, non un
// oggetto che arriva.
export const SCORRE = 'power2.out'
