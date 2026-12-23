import { useEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import { POSA } from '../lib/moto.js'
import { useGSAP } from '@gsap/react'
import { riduciMovimento, quandoPronto, BREAKPOINT_MD, BREAKPOINT_LG } from '../lib/ambiente.js'

// Un viticcio stilizzato: una sola linea sottile color tortora (il colore del
// logo) che nasce sotto la hero e si intreccia con i contenuti: passa DIETRO
// gli elementi che dichiarano z-10 (foto del maso, i due ritratti, "Conoscici",
// panorama del territorio, bottiglia) e DAVANTI al resto, senza mai toccare
// il testo. Termina sulla prima goccia del logo di "Coming soon".
//
// Il tracciato non è una stringa fissa: viene GENERATO a ogni misura del
// layout da una lista di nodi ancorati agli elementi reali della pagina
// (frazioni del rettangolo di ogni ancora), così segue da solo i cambi di
// larghezza e le variazioni di altezza delle sezioni. La pipeline:
//
//   nodi [{x, y, asola?, ramo?, foglia?}] ──► generaViticcio ──►
//   { mainBranch, tratti, subBranches, leaves }
//
//   1. i nodi vengono uniti con una spline Catmull-Rom convertita in Bézier
//      cubiche: la linea passa ESATTAMENTE per ogni nodo, sempre con curve
//      morbide e fluide, senza gomiti;
//   2. dove un nodo dichiara `asola` un cappio auto-intersecante (5 punti,
//      vedi PUNTI_CAPPIO/costruisciCappio — un nodo scorsoio, come una "e"
//      corsiva) si accoda ai nodi PRIMA dell'unica spline che disegna tutta
//      la linea madre — nessuna giunzione, la stessa identica curva
//      Catmull-Rom dal primo nodo all'ultimo, asole comprese. Il vertice
//      d'ingresso è il nodo stesso, tangente alla direzione di marcia —
//      stimata dai nodi vicini, o imposta; da lì la spline sale, si
//      incurva sopra sé stessa e RIATTRAVERSA il primo tratto prima di
//      uscire: quel riattraversamento è l'unico incrocio, voluto;
//   3. dove un nodo dichiara `ramo` si genera un path separato: una semplice
//      BIFORCAZIONE della spline principale, non più una curva parametrica.
//      Nasce dal punto d'innesto TANGENTE alla linea madre (stessa saldatura
//      C1 usata dalle asole) e da lì il tracciato si autora come un proprio
//      array di `punti`, uniti dalla STESSA spline Catmull-Rom centripeta
//      della linea madre. `punti` usa la STESSA struttura ancorata alla
//      pagina dei nodi principali: coordinate assolute prodotte da
//      `p(ancora, fx, fy, …)`, frazioni del rettangolo di un elemento reale
//      (di norma la stessa ancora del nodo d'innesto) — non più offset
//      locali rispetto alla tangente. I rami sono CORTI e lisci: vivono solo
//      negli spazi larghi, così abbracciano il layout con eleganza senza
//      toccare il testo né sovrapporsi. Un ramo può ancora BIFORCARSI
//      (`figli`): ogni figlio innesta tangente a un punto interno del gambo
//      padre (indice `da`), con un proprio array di `punti` (stessa
//      struttura ancorata alla pagina), ricorsivamente. Sono tutti path
//      separati (i subBranches): la linea madre resta comunque una. In punta
//      un ramo (a qualunque
//      livello: anche un figlio, sotto-ramo secondario o terziario) può
//      portare un `ricciolo` a induttore — PUNTI campionati, accodati al
//      gambo prima della stessa unica spline, niente giunzioni: una fila di
//      cappi auto-intersecanti in sequenza, ciascuno un nodo scorsoio come
//      una "e" corsiva ripetuta (non un anello pulito: il simbolo della
//      bobina in elettrotecnica ne ricorda solo il ritmo), con propria
//      ampiezza, spaziatura da quella prima e inclinazione (vedi
//      puntiRiccioloInduttore/costruisciCappio).
//   4. dove un nodo dichiara `foglia` si genera un RAMOSCELLO — stessa logica
//      di crescita dei `ramo` maggiori (`catenaGambo`, tangente all'innesto,
//      poi svolta verso `lato`), ma corto e senza ricciolo finale — e in punta
//      viene innestata una foglia di vite (FOGLIA_D,
//      piena e sfumata): il suo punto di attacco (il picciolo, non
//      il centro della forma) è ancorato ESATTAMENTE sulla punta del
//      ramoscello, poi ruotata così che l'asse picciolo→punta prosegua la
//      tangente lì — la foglia continua il moto del ramoscello. Anche un
//      ramo o un suo figlio può finire in una `foglia` (vedi generaRamo).
//      Lato/scala/rotazione cambiano da foglia a foglia per un effetto
//      organico, non un timbro ripetuto.
//
// Due configurazioni: desktop (≥ lg, due colonne) e mobile (< md, colonna
// singola); nella fascia 768–1023 il viticcio resta nascosto (layout misti,
// nessun insieme di nodi è sicuro). Le frazioni dei nodi sono tarate sulle
// misure DOM reali: se una sezione cambia struttura vanno ritarate misurando
// il DOM, non a occhio.

// ---------------------------------------------------------------------------
// Geometria generativa
// ---------------------------------------------------------------------------

const arrotonda = (n) => Math.round(n * 10) / 10

const normalizza = (x, y) => {
  const l = Math.hypot(x, y) || 1
  return { x: x / l, y: y / l }
}

// Tangente ESATTA della Catmull-Rom centripeta in `q`, dati i punti vicini: la
// somma dei due versori, non la corda prima→dopo. Con spaziature irregolari le
// due divergono, e un ramo innestato sulla corda si stacca con un gomito.
const tangenteSpline = (prima, q, dopo) => {
  const a = prima ? normalizza(q.x - prima.x, q.y - prima.y) : { x: 0, y: 0 }
  const b = dopo ? normalizza(dopo.x - q.x, dopo.y - q.y) : { x: 0, y: 0 }
  return normalizza(a.x + b.x, a.y + b.y)
}

const ruota = (v, angolo) => {
  const cos = Math.cos(angolo)
  const sin = Math.sin(angolo)
  return { x: v.x * cos - v.y * sin, y: v.x * sin + v.y * cos }
}

// Punto di una cubica di Bézier a parametro t: serve al campionatore della
// linea madre (vedi generaViticcio) per stimare le lunghezze in pura
// aritmetica, senza mai interrogare il DOM.
function puntoCubica(p1, c1x, c1y, c2x, c2y, p2, t) {
  const u = 1 - t
  return {
    x: u * u * u * p1.x + 3 * u * u * t * c1x + 3 * u * t * t * c2x + t * t * t * p2.x,
    y: u * u * u * p1.y + 3 * u * u * t * c1y + 3 * u * t * t * c2y + t * t * t * p2.y,
  }
}

// Tratta di spline Catmull-Rom CENTRIPETA (α = 0,5) convertita in Bézier
// cubiche: passa per tutti i punti con tangenti continue; la variante
// centripeta — maniglie pesate sulla radice della distanza tra i punti — è
// priva di cuspidi anche con spaziature molto irregolari. Emette solo la
// catena di comandi `C` (il punto corrente del path deve già essere
// punti[0]), così più tratte e archi si concatenano in un unico tracciato.
// `tIn`/`tOut` impongono ESATTAMENTE la tangente al primo/ultimo punto:
// servono a saldare la tratta agli archi delle asole senza gomiti.
// `campiona`, se presente, riceve punti intermedi di ogni cubica: è il
// campionatore della linea madre.
function splineSegmento(punti, tIn, tOut, campiona) {
  if (punti.length < 2) return ''
  const passo = (a, b) => Math.max(Math.sqrt(Math.hypot(b.x - a.x, b.y - a.y)), 0.01)
  let d = ''
  for (let i = 0; i < punti.length - 1; i++) {
    const p0 = punti[i - 1] ?? punti[i]
    const p1 = punti[i]
    const p2 = punti[i + 1]
    const p3 = punti[i + 2] ?? p2
    const d1 = passo(p0, p1)
    const d2 = passo(p1, p2)
    const d3 = passo(p2, p3)
    const a1 = 2 * d1 * d1 + 3 * d1 * d2 + d2 * d2
    const b1 = 3 * d1 * (d1 + d2)
    let c1x = (d1 * d1 * p2.x - d2 * d2 * p0.x + a1 * p1.x) / b1
    let c1y = (d1 * d1 * p2.y - d2 * d2 * p0.y + a1 * p1.y) / b1
    const a2 = 2 * d3 * d3 + 3 * d3 * d2 + d2 * d2
    const b2 = 3 * d3 * (d3 + d2)
    let c2x = (d3 * d3 * p1.x - d2 * d2 * p3.x + a2 * p2.x) / b2
    let c2y = (d3 * d3 * p1.y - d2 * d2 * p3.y + a2 * p2.y) / b2
    const maniglia = Math.hypot(p2.x - p1.x, p2.y - p1.y) / 3
    if (i === 0 && tIn) {
      c1x = p1.x + tIn.x * maniglia
      c1y = p1.y + tIn.y * maniglia
    }
    if (i === punti.length - 2 && tOut) {
      c2x = p2.x - tOut.x * maniglia
      c2y = p2.y - tOut.y * maniglia
    }
    if (campiona) {
      for (let k = 1; k <= 8; k++) campiona(puntoCubica(p1, c1x, c1y, c2x, c2y, p2, k / 8))
    }
    d += ` C ${arrotonda(c1x)} ${arrotonda(c1y)} ${arrotonda(c2x)} ${arrotonda(c2y)} ${arrotonda(p2.x)} ${arrotonda(p2.y)}`
  }
  return d
}

const spline = (punti) =>
  punti.length < 2 ? '' : `M ${arrotonda(punti[0].x)} ${arrotonda(punti[0].y)}${splineSegmento(punti)}`

// L'occhiello — usato sia dalle asole della linea madre sia da ogni spira
// di un ricciolo a induttore — non è un anello che si limita a toccare il
// proprio punto d'ingresso (tangente d'entrata e d'uscita coincidenti, come
// un cerchio chiuso: si sfiora ma non si incrocia mai) né un anello che si
// incrocia solo se il tratto SUCCESSIVO, per come capita, gli ripassa
// sopra: deve annodarsi DA SÉ, sempre, a prescindere da cosa viene dopo —
// come il gesto di una "e" corsiva o di un nodo scorsoio. PUNTI_CAPPIO è
// quel gesto in coordinate LOCALI (`u` avanti lungo la tangente d'ingresso,
// `v` laterale verso `lato`, la stessa convenzione di puntoLocale):
// dall'origine (il nodo stesso, tangente alla direzione di marcia) sale e
// si incurva sopra sé stesso, poi ridiscende e RIATTRAVERSA il primo tratto
// (fra l'origine e il primo punto) prima di uscire — quel riattraversamento
// è l'unico incrocio, verificato a tavolino campionando la spline
// risultante. CAPPIO_USCITA_LOCALE stima la tangente d'uscita dall'ultimo
// lato, per onestà dell'API (nessun chiamante la usa oggi: generaViticcio e
// puntiRiccioloInduttore accodano solo `.punti`, tranne quest'ultimo che la
// riusa per incatenare la spira successiva).
const PUNTI_CAPPIO = [
  [0.62, 0.95],
  [0.15, 1.6],
  [-0.55, 1.1],
  [-0.25, 0.15], // qui inizia il tratto che riattraversa l'ingresso
  [0.55, -0.15], // uscita, oltre l'incrocio
]

const CAPPIO_USCITA_LOCALE = normalizza(0.55 - -0.25, -0.15 - 0.15)

// Un cappio auto-intersecante (vedi PUNTI_CAPPIO), scalato per `raggio` e
// piazzato in (punto, direzione) tramite la trasformazione locale→assoluta
// puntoLocale. Ritorna l'array di `punti` (da accodare
// al punto di partenza, che NON è incluso, per coerenza con
// puntiRiccioloInduttore) più punto e tangente d'uscita. Usato dalle asole
// della linea madre (arcoAsola) e da ogni spira di un ricciolo a induttore
// (puntiRiccioloInduttore).
function costruisciCappio(punto, direzione, raggio, lato) {
  const punti = PUNTI_CAPPIO.map(([u, v]) => puntoLocale(punto, direzione, lato, u * raggio, v * raggio))
  const tangente = puntoLocale({ x: 0, y: 0 }, direzione, lato, CAPPIO_USCITA_LOCALE.x, CAPPIO_USCITA_LOCALE.y)
  return { punti, uscita: punti[punti.length - 1], tangente }
}

// Arco di un'asola sulla linea madre: un singolo cappio (vedi
// costruisciCappio) col raggio e il lato scelti dal nodo. Ritorna anche
// punto e tangente d'uscita, dove la spline riprende.
function arcoAsola(nodo, direzione, { raggio, lato = 'destra' }) {
  return costruisciCappio(nodo, direzione, raggio, lato)
}

// Ricciolo "a induttore" (o "a solenoide"): una fila di cappi auto-
// intersecanti (vedi costruisciCappio) in sequenza, come il simbolo della
// bobina in elettrotecnica ma con ogni spira annodata su di sé come una "e"
// corsiva ripetuta, anziché un anello pulito — non una spirale continua
// che si stringe da sé, ma spire distinte descritte una per una
// dall'array `spire`. Ogni
// spira è `{ampiezza, spaziatura?, inclinazione?, lato?}`:
//   - `ampiezza` è il suo raggio;
//   - `spaziatura` è il tratto rettilineo — ma TANGENTE, quindi senza
//     gomiti — percorso PRIMA di disegnarla; default 0,9×la propria
//     ampiezza (la stessa proporzione con cui nasceva, quando non era
//     ancora configurabile);
//   - `inclinazione` (gradi) ruota la tangente corrente PRIMA di percorrere
//     quel tratto: 0 mantiene la bobina dritta sul proprio asse (il
//     comportamento di partenza), un valore diverso la fa aprire a
//     ventaglio o ondeggiare, spira dopo spira — il tratto di `spaziatura`
//     e la spira che segue ereditano la nuova direzione;
//   - `lato` (default quello del ramo) permette di alternare il verso di
//     avvolgimento da una spira all'altra.
// Ritorna un array di PUNTI (non un path): tutte
// le spire e i tratti di spaziatura fra loro finiscono, campionati, nella
// STESSA passata di splineSegmento del gambo che le porta — un'unica curva
// continua, niente giunzioni fra "gambo Bézier" e "ricciolo ad arco".
function puntiRiccioloInduttore(punto, direzione, spire, lato) {
  let q = { x: punto.x, y: punto.y }
  let t = direzione
  const punti = []
  for (const spira of spire) {
    const { ampiezza, spaziatura = 0.9 * ampiezza, inclinazione = 0 } = spira
    t = ruota(t, (inclinazione * Math.PI) / 180)
    q = { x: q.x + t.x * spaziatura, y: q.y + t.y * spaziatura }
    punti.push(q)
    const giro = costruisciCappio(q, t, ampiezza, spira.lato ?? lato)
    punti.push(...giro.punti)
    q = giro.uscita
    t = giro.tangente
  }
  return punti
}

// Quota della timeline scrubbata (durata totale 1 = la linea madre) spesa a
// disegnare un ramo e una foglia. Serve anche in generazione: il ritardo di
// un sotto-ramo è una frazione della durata di disegno del padre.
const DURATA_RAMO = 0.05
// Un ramo che porta una foglia (o che ha un figlio che la porta) va molto più
// svelto: a 0.05 anche un gambo di 40 px costa ~300 px di scroll, e la foglia
// si apriva quando era già in cima allo schermo, o fuori.
const DURATA_RAMO_FOGLIA = 0.012
// La foglia non è scrubbata: quando il gambo arriva si apre da sola, in secondi,
// così si vede sempre aprirsi intera a qualunque velocità si scorra.
const APERTURA_FOGLIA = 0.9
// Tornando indietro invece segue il tralcio: si richiude in questo tratto di
// timeline, finito PRIMA che il gambo cominci a ritirarsi. A tempo resterebbe
// sospesa nel vuoto, col gambo già sparito.
const CHIUSURA_FOGLIA = 0.04

// Quota di disegno su cui la linea madre "emerge" (vedi il commento sulla
// timeline): sul 3% la linea ha già percorso qualche centinaio di px, quindi
// quando è del tutto opaca è una linea, non un punto.
const EMERSIONE_LINEA = 0.03

// Stato "tutto da disegnare" di un tratto. Il classico `dasharray: l,
// offset: l` non basta e nemmeno lo spostamento del solo offset: servono
// entrambi i confini del tratteggio fuori dal path, di un margine, e serve che
// il pattern non si ripeta prima della fine.
//   - confine sullo 0 del path (`offset: l`): con `stroke-linecap: round`
//     Chrome disegna lo stesso la cappuccia tonda del pieno che finisce lì —
//     il puntino sulla partenza della linea, in mezzo alla hero;
//   - solo offset spostato (`dasharray: l`, `offset: l + m`): il pattern ha
//     periodo 2l e SI RIPETE, quindi il vuoto finisce prima del capo opposto e
//     riaffiora la coda del pieno — un trattino staccato in punta a ogni ramo
//     e un pezzo di contorno di ogni foglia (misurato rasterizzando i path in
//     un canvas: ~35 px per ramo, 3-4,5 mila per foglia, che vive in un
//     sistema scalato dove il margine è enorme).
// Vuoto più lungo del pieno (l + 2m) e offset che lo centra sul path: nessun
// confine tocca i capi e il periodo non ci sta due volte. Il margine è in
// multipli dello spessore proprio per la foglia, dove "3 px" non vorrebbe dire
// nulla. A offset 0 il pieno copre esattamente [0, l]: il tween di arrivo non
// cambia.
const MARGINE_TRATTEGGIO = 3
const nascondiTratto = (el, lunghezza) => {
  const margine = MARGINE_TRATTEGGIO * (Number(el.getAttribute('stroke-width')) || 1)
  gsap.set(el, {
    strokeDasharray: `${lunghezza} ${lunghezza + 2 * margine}`,
    strokeDashoffset: lunghezza + margine,
  })
}

// La linea madre si disegna a TRATTI, un <path> ogni ALTEZZA_TRATTO px circa di
// pagina. Con un path solo, alto quanto la pagina, ogni passo di
// `stroke-dashoffset` ne farebbe ridipingere tutto l'ingombro: a ogni frame,
// ogni riquadro visibile. Così si ridipinge solo il tratto dove sta la punta. Le
// giunte non si vedono: stessi punti, stessa tangente, opacità sul gruppo.
const ALTEZZA_TRATTO = 400
function dividiInTratti(d) {
  const [partenza, ...curve] = d.split(/ (?=C )/)
  const tratti = []
  let inizio = partenza.slice(2) // senza "M "
  let corrente = []
  let alto = Number(inizio.split(' ')[1])
  let basso = alto
  const chiudi = () => {
    if (!corrente.length) return
    tratti.push(`M ${inizio} ${corrente.join(' ')}`)
    inizio = corrente[corrente.length - 1].split(' ').slice(-2).join(' ')
    corrente = []
    alto = basso = Number(inizio.split(' ')[1])
  }
  for (const curva of curve) {
    const [, , y1, , y2, , y] = curva.split(' ').map(Number)
    if (Math.max(basso, y1, y2, y) - Math.min(alto, y1, y2, y) > ALTEZZA_TRATTO) chiudi()
    corrente.push(curva)
    alto = Math.min(alto, y1, y2, y)
    basso = Math.max(basso, y1, y2, y)
  }
  chiudi()
  return tratti
}

// Catena di punti di un gambo, integrando la curvatura passo-passo. Usata
// solo dal ramoscello che porta la foglia (i rami maggiori sono ora
// biforcazioni a punti espliciti, vedi generaRamo più sotto). La direzione
// parte ESATTAMENTE tangente alla linea madre (innesto invisibile), poi
// ruota rapidamente di `svolta` radianti verso il lato scelto — con il
// profilo f(t)=1−(1−t)² la rotazione è quasi tutta nel primo tratto — e da lì
// PROSEGUE DRITTA nella nuova direzione fino in fondo: il ramoscello si
// stacca SUBITO dalla linea (niente tratti paralleli) e poi tira dritto,
// come un vero tralcio.
function catenaGambo(innesto, tangente, L, svolta, senso, punti) {
  const catena = [{ x: innesto.x, y: innesto.y }]
  const ds = L / punti
  let pos = { x: innesto.x, y: innesto.y }
  for (let k = 1; k <= punti; k++) {
    const t = k / punti
    const theta = senso * svolta * (1 - (1 - t) * (1 - t))
    const dir = ruota(tangente, theta)
    pos = { x: pos.x + dir.x * ds, y: pos.y + dir.y * ds }
    catena.push({ ...pos })
  }
  return catena
}

// Converte un punto in coordinate LOCALI — `u` lungo una tangente d'ingresso,
// `v` perpendicolare, positivo verso `lato` — in coordinate assolute di
// pagina. Oggi la usano solo i cappi (PUNTI_CAPPIO/costruisciCappio, sia le
// asole della linea madre sia le spire di un ricciolo a induttore): un
// gesto fisso e piccolo, che ha senso restare relativo al suo innesto
// qualunque direzione punti lì la linea. I rami maggiori non la usano più —
// i loro `punti` sono ancorati alla pagina come i nodi principali, vedi
// generaRamo.
function puntoLocale(innesto, tangente, lato, u, v) {
  const senso = lato === 'destra' ? 1 : -1
  const perp = { x: -tangente.y, y: tangente.x }
  return {
    x: innesto.x + tangente.x * u + perp.x * senso * v,
    y: innesto.y + tangente.y * u + perp.y * senso * v,
  }
}

// L'arco di un ramo: parte tangente alla linea, piega sempre dalla stessa parte
// e si distende verso la punta. Una curva senza flessi è ciò che distingue un
// tralcio da un tratto fatto a mano, quindi il ramo non si disegna punto per
// punto: `angolo` (gradi) è quanto la corda si scosta dalla direzione della
// linea, `lunghezza` è la corda in px.
const PASSI_ARCO = 8
function puntiArco(innesto, tangente, { lato = 'destra', lunghezza, angolo = 32 }) {
  const a = ((lato === 'destra' ? 1 : -1) * angolo * Math.PI) / 180
  const corda = ruota(tangente, a)
  const uscita = ruota(corda, a * 0.65)
  const m = lunghezza * 0.36
  const fine = { x: innesto.x + corda.x * lunghezza, y: innesto.y + corda.y * lunghezza }
  return Array.from({ length: PASSI_ARCO }, (_, k) =>
    puntoCubica(
      innesto,
      innesto.x + tangente.x * m,
      innesto.y + tangente.y * m,
      fine.x - uscita.x * m,
      fine.y - uscita.y * m,
      fine,
      (k + 1) / PASSI_ARCO
    )
  )
}

// Ramo secondario: una semplice BIFORCAZIONE della spline principale, non
// più una curva parametrica. Nasce dal punto d'innesto TANGENTE alla linea
// madre (o al gambo padre, per i sotto-rami) — stessa saldatura C1 usata
// dalle asole, la maniglia di Bézier è imposta sulla tangente — e da lì il
// tracciato si autora come un proprio array di `punti`, uniti dalla STESSA
// spline Catmull-Rom centripeta della linea madre. Da quando i rami si sono
// allineati alla linea principale, `punti` non è più una lista di offset
// locali (u/v rispetto all'innesto) ma la STESSA identica struttura dei nodi
// della linea madre: coordinate assolute di pagina prodotte da `p(ancora, fx,
// fy, …)` nella config, frazioni del rettangolo di un elemento reale — così
// un ramo resta ancorato a un elemento della pagina (tipicamente la stessa
// ancora del suo innesto) esattamente come i nodi principali, e segue da solo
// i cambi di layout invece di scostarsi per un vettore fisso; modificare il
// ramo significa modificare quelle frazioni, misurate sul DOM come tutte le
// altre, non un angolo/lunghezza/raggio di una formula.
//
// Un ramo può ancora BIFORCARSI (`figli`): ogni figlio innesta tangente a un
// punto interno del gambo padre — indice `da` nel gambo risultante (0 =
// l'innesto stesso, 1 = primo punto di `punti`, …) — con la tangente stimata
// dai punti vicini (stesso criterio della linea madre), e ha il proprio
// array `punti` (stessa struttura ancorata alla pagina), ricorsivamente. La
// ricorsione produce un ARRAY di path separati (il tronco più ogni
// discendente): la linea madre resta comunque una sola. Ogni path porta con
// sé il proprio `inizio` (il punto d'innesto): serve a calcolare, già in
// generazione, la frazione della linea madre a cui il ramo deve comparire —
// senza mai rimisurare i path dal DOM.
//
// In punta si può innestare un `ricciolo` — vedi puntiRiccioloInduttore:
// `{spire}`, una fila di giri distinti, come il simbolo della bobina in
// elettrotecnica. Ritorna semplici PUNTI: si accodano al gambo e finiscono
// nella STESSA, unica passata di splineSegmento che disegna l'intero ramo —
// non c'è alcuna giunzione fra "gambo" e "ricciolo", è tutta una spline sola
// (coerente con la fluidità della linea madre, vedi costruisciCappio). La
// tangente d'uscita del gambo, usata per seminare la geometria del
// ricciolo, è stimata dagli ultimi due punti (stesso criterio di `figli`).
// Funziona su qualunque ramo, compresi i `figli` (sotto-rami
// secondari/terziari), perché passano per questa stessa funzione,
// ricorsivamente.
//
// Con `foglia: {scala, rotazione}` il ramo (o un figlio) finisce invece in una
// foglia, agganciata col picciolo alla punta e disegnata quando il ramo la
// raggiunge. `livello` è la profondità: i figli hanno il tratto più sottile.
//
// Un ramo si descrive in due modi: con `punti` ancorati alla pagina, oppure —
// la norma — con `{lato, lunghezza, angolo}`: un arco solo (vedi puntiArco),
// corto e senza ripensamenti. `da` dei figli è allora in ottavi dell'arco.
function generaRamo(innesto, tangente, opzioni, ritardo = 0, livello = 0) {
  const { lato = 'destra', figli = [], ricciolo, foglia, altezzaFoglia } = opzioni
  const durata = foglia || figli.some((f) => f.foglia) ? DURATA_RAMO_FOGLIA : DURATA_RAMO
  const punti = opzioni.punti ?? puntiArco(innesto, tangente, opzioni)
  const gambo = [{ x: innesto.x, y: innesto.y }, ...punti]
  let coda = []
  if (ricciolo) {
    const ultimo = gambo[gambo.length - 1]
    const direzioneUscita =
      gambo.length > 1
        ? normalizza(ultimo.x - gambo[gambo.length - 2].x, ultimo.y - gambo[gambo.length - 2].y)
        : tangente
    coda = puntiRiccioloInduttore(ultimo, direzioneUscita, ricciolo.spire, ricciolo.lato ?? lato)
  }
  const d = `M ${arrotonda(innesto.x)} ${arrotonda(innesto.y)}${splineSegmento([...gambo, ...coda], tangente, null)}`
  const paths = [
    { d, inizio: innesto, ritardo, durata, livello, da: innesto, a: [...gambo, ...coda].at(-1) },
  ]
  if (foglia) {
    const punta = gambo[gambo.length - 1]
    const prima = gambo[gambo.length - 2] ?? { x: punta.x - tangente.x, y: punta.y - tangente.y }
    paths[0].foglia = generaFoglia(punta, normalizza(punta.x - prima.x, punta.y - prima.y), {
      scala: 1,
      rotazione: 0,
      altezza: altezzaFoglia,
      ...foglia,
    })
  }
  // Lunghezze cumulate della spezzata del ramo: bastano a dire A CHE PUNTO
  // del proprio disegno il ramo padre arriva sull'innesto di ogni figlio
  // (la spline ci passa dentro, quindi la spezzata la approssima bene).
  const percorsoRamo = [...gambo, ...coda]
  const cumulate = [0]
  for (let i = 1; i < percorsoRamo.length; i++) {
    cumulate[i] =
      cumulate[i - 1] +
      Math.hypot(percorsoRamo[i].x - percorsoRamo[i - 1].x, percorsoRamo[i].y - percorsoRamo[i - 1].y)
  }
  const totale = cumulate[cumulate.length - 1] || 1
  for (const figlio of figli) {
    const idx = Math.min(gambo.length - 1, Math.max(0, figlio.da ?? gambo.length - 1))
    const punto = gambo[idx]
    const tang = idx === 0 ? tangente : tangenteSpline(percorsoRamo[idx - 1], punto, percorsoRamo[idx + 1])
    // Il figlio non parte con il padre: parte quando il TRATTO del padre gli
    // arriva addosso, cioè dopo la frazione `u` della durata di disegno del
    // padre. I ritardi si sommano lungo la ricorsione, così un terziario
    // aspetta il secondario che aspetta la linea madre.
    const u = cumulate[idx] / totale
    const figliPaths = generaRamo(
      punto,
      tang,
      { altezzaFoglia, ...figlio },
      ritardo + u * durata,
      livello + 1
    )
    // La frazione di comparsa si misura sempre sulla linea madre, e i figli
    // non la toccano: il loro innesto sta sul padre, non sulla madre, e
    // cercarne il punto più vicino sulla madre darebbe un istante a caso.
    // Ereditano l'innesto del padre e ci aggiungono solo il ritardo.
    figliPaths.forEach((p) => {
      p.inizio = innesto
    })
    paths.push(...figliPaths)
  }
  return paths
}

// Giro attorno all'estremità destra arrotondata di un pulsante a pillola:
// la stessa asola ad archi esatti degli altri occhielli (profilo standard),
// centrata sul cap destro e imboccata in cima verso destra. Il tratto che
// attraversa il corpo del pulsante sparisce dietro di esso (z-10): l'anello
// resta visibile solo attorno al cap tondo, dove il contorno visibile
// coincide col box. (Restituisce un singolo nodo con asola a direzione fissa.)
function nodoAvvolgimento({ x, y, w, h }) {
  const raggio = 0.85 * h
  return {
    x: x + w - h / 2,
    y: y + h / 2 - raggio,
    asola: {
      raggio,
      lato: 'destra',
      direzione: { x: 1, y: 0 },
    },
  }
}

// Foglia di vite, piena e senza nervature (provate e scartate). È la sagoma di
// references/leaf-wireframe.svg ricalcata con meno punti: stessi lobi e stesse
// punte, senza il tremolio che a ~50 px sporcava il bordo, e con l'incavo
// aperto a V. Nell'originale era un canale stretto e storto, col picciolo
// agganciato nell'angolo: il gambo tagliava il lobo.
// Origine = picciolo, in fondo all'incavo; asse = +y, verso la punta. Il
// riempimento è pieno sul picciolo, dove arriva il gambo, e sfuma in linea retta
// verso la punta, come i rami.
const FOGLIA_D =
  'M0 0C4 -19 7 -37 12 -56C17 -77 23 -103 32 -123C41 -142 50 -162 64 -176C78 -189 98 -199 116 -204C134 -209 153 -207 171 -209C190 -212 209 -216 228 -219C235 -209 244 -201 250 -190C256 -178 257 -160 264 -148C270 -137 278 -128 288 -118C299 -106 317 -96 328 -83C338 -71 348 -57 354 -45C359 -35 359 -26 362 -16C347 -13 331 -12 316 -8C302 -4 286 -1 276 6C268 11 258 18 257 26C256 34 265 45 271 54C277 64 290 71 294 82C298 94 295 108 292 122C289 137 280 152 276 167C272 181 272 194 268 207C264 220 256 232 250 245C239 237 228 227 216 221C204 215 189 210 176 208C164 206 149 202 141 206C134 209 130 216 128 224C125 234 134 249 133 262C131 277 125 293 116 308C105 326 83 346 66 362C51 377 35 388 21 402C8 415 -3 429 -15 442C-28 429 -42 417 -54 404C-65 391 -76 378 -84 364C-92 351 -97 335 -104 322C-110 311 -114 300 -122 292C-131 284 -144 281 -155 275C-150 263 -144 251 -141 240C-138 230 -132 217 -135 210C-137 205 -144 199 -150 199C-158 199 -169 211 -178 218C-188 226 -197 236 -206 245C-217 229 -229 213 -238 196C-247 180 -257 163 -262 147C-266 133 -268 120 -266 107C-264 93 -251 77 -250 64C-249 54 -251 45 -256 38C-262 30 -275 25 -286 21C-299 17 -317 18 -332 16C-330 5 -331 -6 -327 -16C-323 -27 -318 -37 -310 -47C-301 -58 -286 -68 -276 -78C-267 -87 -257 -96 -254 -106C-251 -115 -251 -125 -254 -133C-257 -142 -265 -149 -271 -157C-249 -160 -224 -160 -206 -167C-192 -172 -182 -183 -170 -190C-158 -197 -145 -209 -132 -210C-118 -211 -102 -203 -89 -195C-76 -187 -64 -176 -54 -164C-43 -151 -35 -133 -28 -116C-20 -97 -15 -76 -10 -56C-6 -37 -3 -19 0 0Z'
const FOGLIA_ALTEZZA = 660 // nelle unità di FOGLIA_D

// Da un punto d'innesto e una tangente produce il piazzamento di UNA foglia:
// si aggancia col picciolo esattamente sul punto (mai un offset — è lì che si
// stacca dal ramoscello) e ruota finché il proprio asse (+y) non è allineato
// alla tangente data: la foglia prosegue il moto del ramoscello. `specchio`
// ribalta la sagoma, perché le foglie non sembrino un timbro. `rotazione` aggiunge un piccolo scarto (varietà
// organica), `scala` moltiplica `altezza` (px) foglia per foglia.
function generaFoglia(punto, tangente, opzioni) {
  const { rotazione, scala, altezza, specchio = false } = opzioni
  const angoloVoluto = Math.atan2(tangente.y, tangente.x) + (rotazione * Math.PI) / 180
  const rotazioneGradi = (angoloVoluto * 180) / Math.PI - 90
  return {
    x: punto.x,
    y: punto.y,
    specchio,
    rotazione: arrotonda(rotazioneGradi),
    // tre decimali: arrotonda (uno solo) cancellerebbe la variazione voluta
    // tra le foglie
    scala: Math.round(((altezza * scala) / FOGLIA_ALTEZZA) * 1000) / 1000,
  }
}

// Il ramoscello che porta la foglia: STESSA logica di crescita dei rami
// maggiori (`catenaGambo`, tangente all'innesto, poi svolta verso `lato` col
// profilo 1−(1−t)²) ma corto e senza ricciolo finale — la foglia stessa ne è
// la conclusione, agganciata tangente alla PUNTA del ramoscello.
function generaRamoscello(nodo, tangenteLinea, opzioni) {
  const { lato, lunghezza, scala, rotazione, altezza, specchio } = opzioni
  const L = lunghezza * scala
  const senso = lato === 'destra' ? 1 : -1
  const M = Math.max(3, Math.round(L / 12))
  const gambo = catenaGambo(nodo, tangenteLinea, L, 1.1, senso, M)
  const punta = gambo[M]
  const tangentePunta = normalizza(punta.x - gambo[M - 1].x, punta.y - gambo[M - 1].y)
  return {
    stelo: spline(gambo),
    foglia: generaFoglia(punta, tangentePunta, { scala, rotazione, altezza, specchio }),
  }
}

// La funzione centrale: dall'array di nodi [{x, y, asola?, ramo?, foglia?}]
// produce { mainBranch, subBranches, leaves }. Il path principale è tutti i
// nodi PIÙ i punti campionati di ogni asola incontrata, accodati in un unico
// array e affidati a UNA sola passata di splineSegmento: nessuna giunzione
// fra "tratta" e "asola", tutta la linea è la stessa spline Catmull-Rom da
// un capo all'altro (vedi costruisciCappio).
//
// Mentre il path viene emesso, un campionatore accumula punti e lunghezza
// cumulata della linea madre (pura aritmetica): da lì escono le frazioni
// `progresso` a cui ogni ramo e ogni foglia devono comparire. In passato le
// stesse frazioni venivano ricavate a valle con ~600 getPointAtLength sul
// path già montato: un long task da oltre un secondo che congelava il main
// thread (e il preloader) a ogni rigenerazione.
function generaViticcio(nodi, { ramo: opzioniRamo = {}, foglia: opzioniFoglia = {} } = {}) {
  // direzione di marcia al nodo: la stessa tangente (Catmull-Rom) che la
  // spline avrebbe lì, stimata dai nodi vicini
  const marcia = (i) => {
    const prima = nodi[Math.max(i - 1, 0)]
    const dopo = nodi[Math.min(i + 1, nodi.length - 1)]
    return normalizza(dopo.x - prima.x, dopo.y - prima.y)
  }
  // campionatore della linea madre: punti in ordine di percorrenza, ognuno
  // con la lunghezza cumulata fin lì
  const campioni = [{ x: nodi[0].x, y: nodi[0].y, l: 0 }]
  let lunghezza = 0
  const campiona = (p) => {
    const u = campioni[campioni.length - 1]
    lunghezza += Math.hypot(p.x - u.x, p.y - u.y)
    campioni.push({ x: p.x, y: p.y, l: lunghezza })
  }
  const rami = []
  const foglie = []
  const percorso = [{ x: nodi[0].x, y: nodi[0].y }] // l'intera linea madre, un solo array di punti
  for (let i = 0; i < nodi.length; i++) {
    const nodo = nodi[i]
    if (i > 0) percorso.push({ x: nodo.x, y: nodo.y })
    // l'innesto segue la tangente vera della linea; il punto precedente è
    // quello del percorso (dopo un'asola è la sua uscita, non il nodo)
    const tangente = tangenteSpline(percorso[percorso.length - 2], nodo, nodi[i + 1])
    // un nodo può portare più rami (array), per esempio uno sotto e uno sopra
    for (const ramo of [nodo.ramo ?? []].flat()) {
      const paths = generaRamo(nodo, tangente, {
        altezzaFoglia: opzioniFoglia.altezza,
        ...opzioniRamo,
        ...ramo,
      }).map((r) => ({ ...r, sopra: ramo.sopra }))
      rami.push(...paths)
      for (const r of paths) {
        if (r.foglia) foglie.push({ ...r.foglia, innesto: r.inizio, ritardo: r.ritardo + r.durata })
      }
    }
    if (nodo.foglia) {
      const { stelo, foglia } = generaRamoscello(nodo, tangente, { ...opzioniFoglia, ...nodo.foglia })
      rami.push({ d: stelo, inizio: nodo, durata: DURATA_RAMO_FOGLIA })
      // la foglia sta in punta al ramoscello: compare quando il ramoscello
      // l'ha raggiunta, non quando la linea madre passa sull'innesto
      foglie.push({ ...foglia, innesto: nodo, ritardo: DURATA_RAMO_FOGLIA })
    }
    if (nodo.asola) {
      const direzione = nodo.asola.direzione ?? marcia(i)
      percorso.push(...arcoAsola(nodo, direzione, nodo.asola).punti)
    }
  }
  const d = `M ${arrotonda(nodi[0].x)} ${arrotonda(nodi[0].y)}${splineSegmento(percorso, null, null, campiona)}`
  // frazione della linea madre più vicina a un punto: allinea la comparsa di
  // rami e foglie al passaggio della punta sul loro innesto
  const frazione = (p) => {
    let migliore = 0
    let minimo = Infinity
    for (const c of campioni) {
      const distanza = (c.x - p.x) ** 2 + (c.y - p.y) ** 2
      if (distanza < minimo) {
        minimo = distanza
        migliore = c.l
      }
    }
    return Math.round((migliore / (lunghezza || 1)) * 10000) / 10000
  }
  // il nodo a cui il giro della bottiglia è compiuto (vedi `anticipa`)
  const giro = nodi.find((n) => n.giroCompiuto)
  return {
    giro: giro ? frazione(giro) : null,
    mainBranch: d,
    tratti: dividiInTratti(d),
    subBranches: rami.map((r) => ({
      d: r.d,
      livello: r.livello || 0,
      sopra: r.sopra,
      // estremi della sfumatura; assenti dove in punta c'è una foglia
      sfuma: r.a && !r.foglia ? { da: r.da, a: r.a } : null,
      progresso: frazione(r.inizio) + (r.ritardo || 0),
      durata: r.durata,
    })),
    leaves: foglie.map(({ innesto, ritardo, ...f }) => ({
      ...f,
      progresso: frazione(innesto) + ritardo,
    })),
  }
}

// ---------------------------------------------------------------------------
// Ancoraggio al layout
// ---------------------------------------------------------------------------

// Posizione di layout via catena offsetTop/offsetLeft: immune ai transform
// inline che le reveal GSAP lasciano sugli elementi non ancora rivelati.
function rettangoloHTML(el, avvolgente) {
  let x = 0
  let y = 0
  for (let n = el; n && n !== avvolgente; n = n.offsetParent) {
    x += n.offsetLeft
    y += n.offsetTop
  }
  return { x, y, w: el.offsetWidth, h: el.offsetHeight }
}

function rettangolo(el, avvolgente) {
  if (!el) return null
  if (el instanceof SVGElement) {
    // gli <svg> non hanno offsetTop: si parte dal genitore HTML (misurato in
    // coordinate di layout) e si aggiunge il delta dei bounding rect, che
    // elide le traslazioni comuni degli antenati; l'eventuale transform della
    // reveal sull'svg stesso viene neutralizzato leggendolo da GSAP.
    const genitore = rettangoloHTML(el.parentElement, avvolgente)
    const b = el.getBoundingClientRect()
    const pb = el.parentElement.getBoundingClientRect()
    return {
      x: genitore.x + (b.left - pb.left) - (Number(gsap.getProperty(el, 'x')) || 0),
      y: genitore.y + (b.top - pb.top) - (Number(gsap.getProperty(el, 'y')) || 0),
      w: b.width,
      h: b.height,
    }
  }
  return rettangoloHTML(el, avvolgente)
}

// Le frazioni fx/fy sono relative al rettangolo dell'ancora (possono uscire
// da [0,1] per punti oltre i bordi); dx/dy sono scostamenti in pixel.
// asola/ramo passano al generatore. Tarate sul layout reale: se una sezione
// cambia, rimisurare col DOM, non a occhio.
// Corsa dello scrub (start/end del ScrollTrigger che disegna la linea). È per
// configurazione perché decide DOVE, nella finestra, si trova la punta mentre
// disegna: la linea avanza in lunghezza mentre la pagina avanza in pixel, e se
// il tracciato scende più in fretta di quanto si scrolli, la punta finisce
// sotto la piega e non si vede più nascere niente — resta solo linea già
// fatta. Allungare la corsa (fine più tardi) rallenta il disegno rispetto allo
// scroll e fa risalire la punta nella finestra.
const CORSA_PREDEFINITA = { inizio: 'top 75%', fine: 'bottom bottom' }

const CONFIGURAZIONI = [
  {
    // desktop ≥ lg: layout a due colonne
    nome: 'desktop',
    attivo: (larghezza) => larghezza >= BREAKPOINT_LG,
    // Corsa dello scrub: qui la punta resta ben dentro la finestra per tutto
    // il disegno (misurata a 1440×900: 434–916 px dal bordo alto), quindi il
    // valore di default va bene. Vedi la nota sul mobile.
    corsa: CORSA_PREDEFINITA,
    spessoreLinea: 3,
    spessoreRamo: 2,
    foglia: { altezza: 68, lunghezza: 40 },
    // Il viticcio accompagna la pagina, non la decora: la linea passa dietro
    // foto e bottiglia e lascia, alternando i lati, rami corti a un solo arco.
    // I riccioli stanno solo al ramo della bottiglia, le foglie sono poche e
    // piccole. Riccioli e foglie a ogni ramo sono stati provati e tolti: il
    // tralcio diventava un disegno sopra la pagina.
    nodi: ({ p, r, area }) => {
      const davide = r('#chi-siamo .ritratto', 0)
      const andrea = r('#chi-siamo .ritratto', 1)
      const bordoAndrea = andrea.x + andrea.w
      const margineDx = { x: bordoAndrea, y: andrea.y, w: area.w - bordoAndrea, h: andrea.h }
      const maso = r('#azienda figure')
      const lungoMaso = { x: maso.x + maso.w, y: maso.y, w: area.w - maso.x - maso.w, h: maso.h }
      // a 1024 px accanto ai ritratti restano strisce di ~70 px
      const ampio = margineDx.w > 150

      return [
        p(area, 0.5, 0, { ramo: { lato: 'destra', lunghezza: 95, angolo: 30 } }),
        // scavalca la foto del maso
        p('#azienda figure', 0.27, 0, {
          dy: -49,
          ramo: [
            {
              lato: 'sinistra',
              lunghezza: 165,
              angolo: 30,
              figli: [{ da: 3, lato: 'sinistra', lunghezza: 60, angolo: 26 }],
            },
            {
              sopra: 'chiaro',
              lato: 'destra',
              lunghezza: 135,
              angolo: 26,
              figli: [{ da: 4, lato: 'sinistra', lunghezza: 55, angolo: 26 }],
            },
          ],
        }),
        p('#azienda figure', 0.46, 0.085),
        // sporge a destra della foto restando nella pagina
        p(lungoMaso, 0.45, 0.43),
        p(lungoMaso, 0.45, 0.51, {
          ramo: { sopra: 'chiaro', lato: 'sinistra', lunghezza: 100, angolo: 24 },
        }),
        p('#azienda figure', -0.083, 0.637),
        p('#azienda figure', -0.102, 0.948, {
          ramo: {
            lato: 'sinistra',
            lunghezza: 175,
            angolo: 42,
            figli: [{ da: 3, lato: 'destra', lunghezza: 70, angolo: 24 }],
          },
        }),
        // ampia ansa a sinistra tra Azienda e Chi Siamo
        p('#chi-siamo', 0.3, -0.01, {
          // tiene la foglia staccata dal bordo della sezione, più vicino a 1024 px
          dy: ampio ? -10 : -22,
          foglia: { lato: 'destra', scala: 1, rotazione: 22, lunghezza: 66 },
          ramo: { lato: 'sinistra', lunghezza: 115, angolo: 30 },
        }),
        p('#chi-siamo', 0.18, 0.048, {
          ramo: { lato: 'destra', lunghezza: 100, angolo: 26 },
        }),
        // dal fondo dell'ansa il ramo più lungo scende nel margine di Davide
        p('#chi-siamo', 0.118, 0.123, {
          ramo: {
            lato: 'destra',
            lunghezza: ampio ? 270 : 150,
            angolo: ampio ? 14 : 18,
            figli: ampio
              ? [
                  { da: 3, lato: 'sinistra', lunghezza: 130, angolo: 24, foglia: { scala: 0.9, rotazione: -12 } },
                  { da: 5, lato: 'destra', lunghezza: 70, angolo: 28 },
                ]
              : [],
          },
        }),
        // il ramo sale sulla foto solo se cade di lato alla testa di Davide: sulle
        // finestre strette le finirebbe sopra, sulle larghe fuori dalla foto
        p('#chi-siamo', 0.236, 0.219, {
          ramo:
            0.236 * area.w > davide.x && 0.236 * area.w < davide.x + davide.w * 0.18
              ? { sopra: 'chiaro', lato: 'destra', lunghezza: 85, angolo: 56 }
              : undefined,
        }),
        // passa dietro la testata dei due ritratti e riemerge a destra di Andrea
        p('#chi-siamo .ritratto', 0.6, 0.03),
        p('#chi-siamo .ritratto', -0.1, 0.038, {
          ramo: { sopra: 'chiaro', lato: 'destra', lunghezza: 95, angolo: 34 },
        }, 1),
        p('#chi-siamo .ritratto', 0.5, 0.05, {}, 1),
        p(margineDx, ampio ? 52 / margineDx.w : 0.45, 0.22, {
          ramo: ampio
            ? {
                lato: 'sinistra',
                lunghezza: 150,
                angolo: 26,
                figli: [
                  { da: 3, lato: 'destra', lunghezza: 160, angolo: 30, foglia: { specchio: true, scala: 1, rotazione: 8 } },
                ],
              }
            : undefined,
        }),
        p(margineDx, ampio ? 52 / margineDx.w : 0.45, 0.56, {
          ramo: ampio ? { lato: 'sinistra', lunghezza: 95, angolo: 30 } : undefined,
        }),
        // rientra dietro Andrea ed esce nel canale: mai fra foto e didascalia
        p('#chi-siamo .ritratto', 0.75, 0.86, {}, 1),
        p('#chi-siamo .ritratto', 0.1, 0.84, {}, 1),
        p('#chi-siamo figure', -0.139, 0.82, {}, 1),
        p('#chi-siamo .btn-light', 0.598, -1.29),
        // svolta dietro "Conoscici"
        p('#chi-siamo .btn-light', 1.2, 0.29, {
          ramo: {
            lato: 'sinistra',
            lunghezza: 210,
            angolo: 50,
            figli: [{ da: 5, lato: 'destra', lunghezza: 70, angolo: 28 }],
          },
        }),
        p('#territorio figure', -0.117, -0.27, {
          ramo: {
            lato: 'destra',
            lunghezza: 170,
            angolo: 42,
            foglia: { specchio: true, scala: 0.95, rotazione: 10 },
            figli: [{ da: 4, lato: 'sinistra', lunghezza: 75, angolo: 28 }],
          },
        }),
        p('#territorio figure', 0.693, -0.066, {
          ramo: {
            sopra: 'scuro',
            lato: 'destra',
            lunghezza: 135,
            angolo: 20,
            figli: [{ da: 4, lato: 'sinistra', lunghezza: 55, angolo: 26 }],
          },
        }),
        p('#territorio figure', 0.305, 0.138),
        p('#territorio figure', 0, 0.372),
        p('#territorio figure', -0.027, 0.468, {
          ramo: { lato: 'destra', lunghezza: 85, angolo: 14 },
        }),
        p('#territorio figure', -0.014, 0.561),
        p('#territorio figure', -0.083, 0.774),
        p('#territorio figure', -0.083, 0.88, {
          ramo: [
            {
              lato: 'destra',
              // più corto a 1024 px: la foglia toccherebbe la fascia sotto
              lunghezza: ampio ? 180 : 130,
              angolo: 48,
              foglia: { scala: 1.05, rotazione: -8 },
              figli: [{ da: 3, lato: 'sinistra', lunghezza: 65, angolo: 24 }],
            },
            { sopra: 'chiaro', lato: 'sinistra', lunghezza: 120, angolo: 58 },
          ],
        }),
        // riemerge da sotto il panorama
        p('#territorio figure', 0.345, 1.086, {
          ramo: { lato: 'sinistra', lunghezza: 150, angolo: 38 },
        }),
        // Attraversa la fascia "La nostra cantina" nel canale libero a destra
        // del titolo: i nodi sono ancorati al filo destro (indice 1) proprio
        // perché quel filo È il canale — nasce dove il titolo finisce e arriva
        // al bordo, quindi la linea entra ed esce larga dal titolo a ogni
        // larghezza. La fascia è z-10: il passaggio avviene dietro.
        p('.vini-filo', 0.12, 0, { dy: -78 }, 1),
        p('.vini-filo', 0.22, 0, {}, 1),
        p('.vini-filo', 0.1, 0, { dy: 78 }, 1),
        // L'innesto sta dove la linea piega già in giù: più in alto corre quasi
        // orizzontale e il ramo le resterebbe incollato.
        p('.sf-bottle', -0.85, -0.09, {
          ramo: {
            lato: 'destra',
            lunghezza: 220,
            angolo: 34,
            foglia: { specchio: true, scala: 0.9, rotazione: -14 },
            figli: [{ da: 3, lato: 'sinistra', lunghezza: 95, angolo: 28 }],
          },
        }),
        // aggira la bottiglia: entra da sinistra, le gira dietro e riemerge
        p('.sf-bottle', -1.02, -0.02),
        p('.sf-bottle', -0.29, 0.267),
        p('.sf-bottle', -0.14, 0.482, { asola: { raggio: 27, lato: 'sinistra' } }),
        p('.sf-bottle', 0.5, 0.643),
        p('.sf-bottle', 1.05, 0.755),
        p('.sf-bottle', 1.51, 0.894, {
          ramo: { lato: 'sinistra', lunghezza: 85, angolo: 42 },
        }),
        p('.sf-bottle', 0.93, 1.038),
        // sotto la bottiglia un ramo ampio diverge nel vuoto e si biforca:
        // l'unico con i riccioli
        p('.sf-bottle', -0.6, 1.163, {
          giroCompiuto: true,
          ramo: {
            punti: [
              p('.sf-bottle', -0.7612, 1.1016),
              p('.sf-bottle', -1.0246, 1.0303),
              p('.sf-bottle', -1.2594, 0.9565),
            ],
            ricciolo: {
              spire: [
                { ampiezza: 18, spaziatura: 20 },
                { ampiezza: 15, spaziatura: 25 },
                { ampiezza: 12, spaziatura: 25 },
              ],
            },
            figli: [
              {
                da: 2,
                punti: [p('.sf-bottle', -1.2188, 1.0532), p('.sf-bottle', -1.4482, 1.0742)],
              },
            ],
          },
        }),
        // planata finale sulla prima goccia del logo di Coming soon
        p('#coming-soon svg', 1.04, -2.41),
        // foglia e ramo dallo stesso nodo, già sul fondo chiaro: un nodo più
        // su la foglia stava a cavallo del bordo con San Florian
        p('#coming-soon svg', 0.47, -1.7, {
          foglia: { lato: 'destra', scala: 1, rotazione: 14 },
          ramo: { lato: 'sinistra', lunghezza: 95, angolo: 40 },
        }),
        p('#coming-soon svg', 0.5, -0.1),
      ]
    },
  },
  {
    // mobile < md: colonna singola, la linea serpeggia lungo i margini
    nome: 'mobile',
    attivo: (larghezza) => larghezza < BREAKPOINT_MD,
    // A colonna singola il tracciato scende molto più della pagina (~6100 px
    // di quota su ~5000 px di scroll utile): con la corsa predefinita la punta
    // stava a 870–1120 px dal bordo alto in un viewport di 844, cioè SEMPRE
    // sotto la piega — il disegno arrivava già fatto e l'animazione non si
    // vedeva mai. La corsa finisce quindi più tardi (bordo basso del wrapper a
    // 25% della finestra invece che a filo del bordo basso): il disegno
    // rallenta rispetto allo scroll e la punta risale dentro la finestra,
    // arrivando sul logo di Coming soon quando è già bene in vista.
    corsa: { inizio: 'top 75%', fine: 'bottom 25%' },
    spessoreLinea: 2.25,
    spessoreRamo: 1.5,
    foglia: { altezza: 45, lunghezza: 28 },
    // A colonna singola il viticcio è una GUIDA: scende senza mai uscire
    // dall'inquadratura e accompagna lo scroll. Passa dietro tutte le
    // foto, la fascia e la bottiglia: UN ingresso dal bordo alto e UNA
    // uscita dal bordo basso, mai dai lati, dove ne spunterebbero frammenti.
    // Costeggia i testi nel margine (allargato apposta: `max-md:pr-4`/`px-4`
    // sulle colonne di testo). Dietro ogni foto attraversa in diagonale, così
    // riemerge sul lato opposto e fra una e l'altra fa un'ansa, mai una riga dritta.
    // Scartati: la linea schiacciata nei 28 px, quella davanti ai ritratti, i passaggi dietro ogni foto
    // dai lati (frammenti che compaiono e spariscono) e i tratti orizzontali da bordo a
    // bordo (non guidano verso il basso).
    nodi: ({ p, r, area }) => {
      const fondo = (q) => q.y + q.h
      // larga quanto la pagina, alta quanto l'ancora
      const alta = (sel, i = 0) => {
        const q = r(sel, i)
        return { x: 0, y: q.y, w: area.w, h: q.h }
      }
      const titoloMaso = alta('#azienda h2')
      const testoMaso = alta('#azienda .space-y-5')
      const maso = alta('#azienda figure')
      const titoloChi = alta('#chi-siamo h2')
      const davide = r('#chi-siamo .ritratto', 0)
      const bioDavide = alta('#chi-siamo figcaption', 0)
      const andrea = r('#chi-siamo .ritratto', 1)
      const bioAndrea = alta('#chi-siamo figcaption', 1)
      const cta = alta('#chi-siamo .btn-light')
      const testoTerritorio = alta('#territorio .territorio-content')
      const panorama = alta('#territorio figure')
      const fascia = alta('#la-nostra-cantina')
      const testoVino = alta('#san-florian .grid > div')

      return [
        // dal centro al margine destro, lungo il testo dell'Azienda
        p(area, 0.5, 0),
        p(area, 0.5, 0.005, {
          ramo: {
            lato: 'destra',
            lunghezza: 80,
            angolo: 44,
            foglia: { specchio: true, scala: 0.95, rotazione: 8 },
            figli: [{ da: 4, lato: 'sinistra', lunghezza: 34, angolo: 28 }],
          },
        }),
        p(titoloMaso, 0.9, 0.15),
        p(titoloMaso, 0.955, 0.95),
        p(testoMaso, 0.935, 0.45),
        p(testoMaso, 0.955, 0.9),
        // diagonale dietro la foto del maso, da destra a sinistra
        p(maso, 0.9, -0.07, {
          ramo: [
            {
              sopra: 'chiaro',
              lato: 'destra',
              lunghezza: 115,
              angolo: 13,
              figli: [{ da: 4, lato: 'sinistra', lunghezza: 45, angolo: 24 }],
            },
            { sopra: 'chiaro', lato: 'sinistra', lunghezza: 70, angolo: 18 },
          ],
        }),
        p(maso, 0.58, 0.5),
        p(maso, 0.27, 1),
        p(maso, 0.2, 1.07, {
          ramo: { lato: 'sinistra', lunghezza: 80, angolo: 40 },
        }),
        p(titoloChi, 0.09, -0.7, { foglia: { lato: 'sinistra', scala: 0.9, rotazione: -10 } }),
        p(titoloChi, 0.075, 0.6, {
          ramo: { lato: 'destra', lunghezza: 66, angolo: 36 },
        }),
        // dietro Davide da sinistra a destra, ansa accanto alla bio, dietro
        // Andrea da destra a sinistra
        // un ramo corto sale su ogni ritratto all'ingresso, di lato al viso
        p(davide, 0.13, 0, {
          dy: -28,
          ramo: { sopra: 'chiaro', lato: 'destra', lunghezza: 95, angolo: 16 },
        }),
        p(davide, 0.22, 0),
        p(davide, 0.55, 0.5),
        p(davide, 0.86, 1),
        p(bioDavide, 0.95, 0.3),
        // resta nel margine fino all'ultima riga della bio, poi rientra
        p(bioDavide, 0.955, 0.8),
        p(andrea, 0.9, 0, {
          dy: -26,
          ramo: { sopra: 'chiaro', lato: 'sinistra', lunghezza: 90, angolo: 20 },
        }),
        p(andrea, 0.82, 0),
        p(andrea, 0.45, 0.5),
        p(andrea, 0.03, 1),
        p(bioAndrea, 0.05, 0.32),
        p(bioAndrea, 0.06, 0.85),
        // passa sotto "Conoscici" e scende al margine destro del Territorio
        p(cta, 0.17, 0.6),
        p(cta, 0.48, 2.3, {
          ramo: {
            lato: 'destra',
            lunghezza: 84,
            angolo: 30,
            foglia: { scala: 0.9, rotazione: 12 },
            figli: [{ da: 3, lato: 'sinistra', lunghezza: 34, angolo: 24 }],
          },
        }),
        p(cta, 0.85, 3.9),
        p(testoTerritorio, 0.955, 0.3),
        p(testoTerritorio, 0.935, 0.65),
        p(testoTerritorio, 0.94, 0.95),
        // dietro il panorama: ne esce verso il centro e taglia in diagonale la
        // striscia prima della fascia, così lì si vede un tratto e non un pezzo
        p(panorama, 0.9, -0.07, {
          ramo: [
            {
              sopra: 'scuro',
              lato: 'destra',
              lunghezza: 110,
              angolo: 18,
              figli: [{ da: 4, lato: 'sinistra', lunghezza: 42, angolo: 24 }],
            },
            { sopra: 'scuro', lato: 'sinistra', lunghezza: 60, angolo: 20 },
          ],
        }),
        p(panorama, 0.5, 0.55),
        p(panorama, 0.46, 1),
        p(panorama, 0.56, 1.09),
        // dietro la fascia, poi lungo San Florian
        p(fascia, 0.8, 0.2),
        p(fascia, 0.9, 0.95),
        p(testoVino, 0.95, 0.05, {
          ramo: { lato: 'destra', lunghezza: 75, angolo: 26 },
        }),
        p(testoVino, 0.955, 0.35),
        p(testoVino, 0.935, 0.65),
        // la bottiglia: arriva da destra e le gira dietro
        p('.sf-bottle', 1.75, 0.14),
        p('.sf-bottle', 1.16, 0.47, { asola: { raggio: 22, lato: 'destra' } }),
        p('.sf-bottle', 0.7, 0.5),
        // riemerge a sinistra: un ramo risale accanto al collo
        p('.sf-bottle', 0, 0.575, {
          ramo: {
            lato: 'destra',
            // corto: la foglia in punta deve restare nello schermo a 360 px
            lunghezza: 64,
            angolo: 50,
            foglia: { specchio: true, scala: 0.9, rotazione: -8 },
            figli: [{ da: 3, lato: 'sinistra', lunghezza: 34, angolo: 30 }],
          },
        }),
        p('.sf-bottle', -0.34, 0.836),
        p('.sf-bottle', 0.37, 1.12, {
          giroCompiuto: true,
          ramo: {
            lato: 'sinistra',
            lunghezza: 130,
            angolo: 38,
            figli: [{ da: 4, lato: 'destra', lunghezza: 48, angolo: 26 }],
          },
        }),
        // planata finale sulla prima goccia del logo di Coming soon
        p('#coming-soon svg', 0.19, -1.37, { dy: 10, foglia: { specchio: true, lato: 'destra', scala: 0.85, rotazione: 12 } }),
        p('#coming-soon svg', 0.5, -0.05),
      ]
    },
  },
]

// ---------------------------------------------------------------------------
// Componente
// ---------------------------------------------------------------------------

// Opacità a riposo del gruppo (vedi il commento sul <g>): la dissolvenza
// durante lo zoom di San Florian ci torna sopra, quindi vive qui.
const OPACITA = 0.6

// I sotto-rami si assottigliano rispetto al ramo che li porta.
const SOTTILE_FIGLI = 0.7

// Dallo scroll (0–1) all'avanzamento del disegno (0–1). Lineare quasi ovunque;
// avvicinandosi alla bottiglia accelera, perché chi la porta al centro dello
// schermo deve trovarla già avvolta: in proporzione allo scroll il giro lì
// sarebbe ancora a metà. L'anticipo si accumula da ANTICIPO_DA (finestre prima
// del centro) ad ANTICIPO_A, su una curva che parte senza strappo, e si
// riassorbe nel tratto finale. Non farlo partire prima: la punta scenderebbe
// sotto il bordo dello schermo e il giro si troverebbe già fatto, invece di
// vederlo avvolgersi. Cambia solo il QUANDO, mai il tracciato.
const ANTICIPO_DA = 0.75
const ANTICIPO_A = 0.02
// `cima` e `finestra` arrivano già misurate: gira a ogni frame di scroll, e
// leggere il layout qui lo farebbe ricalcolare ogni volta.
function anticipa(p, trigger, durata, { giro, bottiglia }, { cima, finestra }) {
  if (!giro || !bottiglia || !trigger || trigger.end <= trigger.start) return p
  const centro = cima + bottiglia.y + bottiglia.h / 2 - finestra / 2
  const quota = (y) => (y - trigger.start) / (trigger.end - trigger.start)
  const da = Math.max(0, quota(centro - ANTICIPO_DA * finestra))
  const a = quota(centro - ANTICIPO_A * finestra)
  // il giro più un pezzo del ramo che gli nasce in coda
  const meta = Math.min(1, (giro + 0.02) / durata)
  if (p <= da || a <= da || a >= 1 || meta <= a) return p
  if (p >= a) return meta + ((p - a) / (1 - a)) * (1 - meta)
  const u = (p - da) / (a - da)
  return p + (meta - a) * u * u * (3 - 2 * u)
}

// I rami si dissolvono verso la punta: niente capi tondi netti. Quelli `sopra`
// si schiariscono entrando nella foto ('chiaro'), a meno che lì ci sia un cielo
// ('scuro'), e partono trasparenti: stanno su un altro livello, e l'opacità dei
// due gruppi si sommerebbe dove il ramo corre ancora sulla linea.
function Rami({ rami, config, serie }) {
  return (
    <>
      <defs>
        {rami.map(
          (ramo, i) =>
            ramo.sfuma && (
              <linearGradient
                key={ramo.d}
                id={`viticcio-${serie}-${i}`}
                gradientUnits="userSpaceOnUse"
                x1={ramo.sfuma.da.x}
                y1={ramo.sfuma.da.y}
                x2={ramo.sfuma.a.x}
                y2={ramo.sfuma.a.y}
              >
                {ramo.sopra && !ramo.livello && (
                  <>
                    <stop offset="0" stopColor="currentColor" stopOpacity="0" />
                    <stop offset="0.12" stopColor="currentColor" />
                  </>
                )}
                <stop
                  offset="0.35"
                  className={ramo.sopra === 'chiaro' ? 'text-creta' : undefined}
                  stopColor="currentColor"
                />
                {/* sulla foto il ramo sostituisce la linea: resta pieno a lungo */}
                {ramo.sopra && (
                  <stop
                    offset="0.7"
                    className={ramo.sopra === 'chiaro' ? 'text-creta' : undefined}
                    stopColor="currentColor"
                  />
                )}
                <stop
                  offset="1"
                  className={ramo.sopra === 'chiaro' ? 'text-creta' : undefined}
                  stopColor="currentColor"
                  stopOpacity="0.25"
                />
              </linearGradient>
            )
        )}
      </defs>
      {rami.map((ramo, i) => (
        <path
          key={ramo.d}
          className={`viticcio-ramo${ramo.sopra ? ' viticcio-sopra' : ''}`}
          d={ramo.d}
          data-progresso={ramo.progresso}
          data-durata={ramo.durata}
          stroke={ramo.sfuma ? `url(#viticcio-${serie}-${i})` : 'currentColor'}
          strokeWidth={config.spessoreRamo * (ramo.livello ? SOTTILE_FIGLI : 1)}
          strokeLinecap="round"
        />
      ))}
    </>
  )
}

export default function Viticcio() {
  const contenitore = useRef(null)
  const gruppo = useRef(null)
  const gruppoSopra = useRef(null)
  const firma = useRef('')
  const [stato, setStato] = useState(null)

  // Misura il layout e rigenera i tracciati: al primo sf:ready (il preloader
  // garantisce font e immagini caricati), a ogni resize della finestra e a
  // ogni variazione di altezza del contenuto (ResizeObserver sul wrapper).
  useEffect(() => {
    const avvolgente = contenitore.current.parentElement

    const misura = () => {
      // Prima di sf:ready il viticcio è coperto dal preloader e font e
      // immagini in arrivo cambierebbero il layout più volte: ogni misura
      // sarebbe lavoro buttato che ruba main thread all'animazione di
      // caricamento. La prima misura vera la innesca quandoPronto.
      if (!document.documentElement.dataset.ready) return
      // Mentre l'overlay zoom di San Florian è attivo la bottiglia è `fixed` e
      // la pagina si accorcia: rigenerare qui i tracciati blocca l'animazione
      // del Flip. Il viticcio è comunque coperto dall'overlay; SanFlorian
      // rilancia `sf:relayout` a chiusura completata.
      if (document.documentElement.dataset.sfZoom) return
      const config = CONFIGURAZIONI.find((c) => c.attivo(window.innerWidth))
      if (!config) {
        firma.current = ''
        setStato(null)
        return
      }
      const area = { x: 0, y: 0, w: avvolgente.offsetWidth, h: avvolgente.offsetHeight }
      // le stesse ancore ricorrono in molti nodi: una sola query per selettore
      const cache = new Map()
      const trova = (sel, indice) => {
        if (!cache.has(sel)) cache.set(sel, document.querySelectorAll(sel))
        return cache.get(sel)[indice]
      }
      const p = (ancora, fx, fy, opzioni = {}, indice = 0) => {
        const r =
          typeof ancora === 'string' ? rettangolo(trova(ancora, indice), avvolgente) : ancora
        if (!r) return null
        return {
          ...opzioni,
          x: r.x + fx * r.w,
          y: r.y + fy * r.h + (opzioni.dy || 0),
        }
      }
      const avvolgi = (sel) => {
        const r = rettangolo(trova(sel, 0), avvolgente)
        return r ? nodoAvvolgimento(r) : null
      }
      // il rettangolo di un'ancora, per ricavarne i vuoti che le stanno attorno
      const r = (sel, indice = 0) => rettangolo(trova(sel, indice), avvolgente) ?? area
      const nodi = config.nodi({ p, r, avvolgi, area }).filter(Boolean)
      const tracciati = generaViticcio(nodi, { ramo: config.ramo, foglia: config.foglia })
      const chiave = [config.nome, tracciati.mainBranch, ...tracciati.subBranches.map((r) => r.d)].join('|')
      if (chiave === firma.current) return // evita il ciclo col ResizeObserver
      firma.current = chiave
      setStato({ w: area.w, h: area.h, config, bottiglia: r('.sf-bottle'), ...tracciati })
    }

    let timer
    const misuraDebounced = () => {
      clearTimeout(timer)
      timer = setTimeout(misura, 150)
    }
    const annullaPronto = quandoPronto(misura)
    window.addEventListener('sf:relayout', misura)
    // Solo se cambia la larghezza: su iPhone la barra di Safari che entra ed esce
    // manda un resize a ogni cambio di verso, e la generazione cadrebbe in pieno
    // scroll. Delle altezze che cambiano davvero si accorge il ResizeObserver.
    let larghezza = window.innerWidth
    const suResize = () => {
      if (window.innerWidth === larghezza) return
      larghezza = window.innerWidth
      misuraDebounced()
    }
    window.addEventListener('resize', suResize)
    const osservatore = new ResizeObserver(misuraDebounced)
    osservatore.observe(avvolgente)
    return () => {
      clearTimeout(timer)
      annullaPronto()
      window.removeEventListener('sf:relayout', misura)
      window.removeEventListener('resize', suResize)
      osservatore.disconnect()
    }
  }, [])

  // Dissolvenza durante lo zoom di San Florian. La bottiglia è un'ancora del
  // tracciato, ma nel Flip (apertura e chiusura) vola per ~0.6 s mentre
  // l'overlay sfuma in 0.25 s: per la parte restante del volo la pagina è
  // scoperta e il viticcio si vedrebbe avvolto attorno al posto vuoto —
  // quei "due frame fuori posto". Non si può inseguire la bottiglia (i nodi
  // sono misurati, non legati a un transform), quindi si toglie di mezzo la
  // linea per la traversata e la si riporta quando la bottiglia è ferma:
  // SanFlorian manda `sf:vola` (attivo true/false) e, in chiusura, lo fa
  // dopo `sf:relayout`, cioè a tracciati già rimisurati.
  useEffect(() => {
    const onVola = (e) => {
      if (!gruppo.current) return
      gsap.to([gruppo.current, gruppoSopra.current], {
        opacity: e.detail?.attivo ? 0 : OPACITA,
        duration: riduciMovimento() ? 0 : e.detail?.attivo ? 0.2 : 0.45,
        ease: POSA,
      })
    }
    window.addEventListener('sf:vola', onVola)
    return () => window.removeEventListener('sf:vola', onVola)
  }, [])

  // Disegno progressivo scrubbato con lo scroll; ogni ramo e ogni foglia si
  // rivelano quando la punta della linea madre passa sul loro innesto: la
  // frazione è già calcolata in generazione (data-progresso, ritardo dei
  // sotto-rami compreso), qui si legge e basta. Con prefers-reduced-motion il
  // viticcio resta statico, già disegnato.
  useGSAP(
    () => {
      if (!stato || riduciMovimento()) return
      const svg = contenitore.current // i due livelli insieme
      let lunghezza = 0
      const tratti = [...svg.querySelectorAll('.viticcio-linea')].map((el) => {
        const l = el.getTotalLength()
        nascondiTratto(el, l)
        const tratto = { el, l, da: lunghezza, nascosto: el.style.strokeDashoffset, scritto: null }
        lunghezza += l
        return tratto
      })
      // Un avanzamento solo per tutta la linea: ogni tratto ne prende la sua
      // parte, e si scrive soltanto su quello che cambia.
      const punta = { px: 0 }
      const disegna = () => {
        tratti.forEach((t) => {
          const fatto = Math.min(t.l, punta.px - t.da)
          const offset = fatto <= 0 ? t.nascosto : String(t.l - fatto)
          if (offset === t.scritto) return
          t.scritto = offset
          t.el.style.strokeDashoffset = offset
        })
      }
      const foglie = []
      let prima = 0
      const timeline = gsap.timeline({
        paused: true,
        onUpdate: () => {
          disegna()
          const ora = timeline.time()
          const indietro = ora < prima
          foglie.forEach((f) => {
            if (ora < f.da) {
              if (f.apertura.progress() > 0) f.apertura.pause(0)
              f.chiude = null
            } else if (!indietro) {
              f.chiude = null
              if (f.apertura.paused() && f.apertura.progress() < 1) f.apertura.play()
            } else {
              // si parte da dov'era la foglia e da dove si è invertita la
              // marcia, o chi torna indietro appena aperta la vedrebbe scattare
              if (!f.chiude && ora < f.da + CHIUSURA_FOGLIA) {
                f.chiude = { da: Math.min(prima, f.da + CHIUSURA_FOGLIA), quota: f.apertura.progress() }
              }
              if (f.chiude) {
                f.apertura.pause().progress((f.chiude.quota * (ora - f.da)) / (f.chiude.da - f.da))
              }
            }
          })
          prima = ora
        },
      })
      timeline.to(punta, { px: lunghezza, ease: 'none', duration: 1 }, 0)
      // La partenza della linea è l'unico capo LIBERO del disegno (i rami
      // nascono sulla linea, le foglie sui rami): appena lo scrub parte, i
      // suoi primi pixel sono una cappuccia tonda ferma in mezzo alla hero —
      // un puntino, ben prima che si veda che è una linea. Non è il
      // tratteggio: qui c'è inchiostro voluto, solo troppo poco. Quindi la
      // linea EMERGE, dissolvendo sul primo tratto di disegno invece di
      // comparire di colpo. L'opacità del gruppo (0.6) resta e si moltiplica.
      timeline.fromTo(
        tratti[0].el,
        { opacity: 0 },
        { opacity: 1, ease: 'none', duration: EMERSIONE_LINEA },
        0
      )
      svg.querySelectorAll('.viticcio-ramo').forEach((ramo) => {
        const l = ramo.getTotalLength()
        nascondiTratto(ramo, l)
        timeline.to(
          ramo,
          { strokeDashoffset: 0, ease: 'none', duration: Number(ramo.dataset.durata) },
          Number(ramo.dataset.progresso)
        )
      })
      // Le foglie crescono dal picciolo (l'origine della sagoma) quando la
      // timeline passa sul loro istante; tornando indietro si richiudono con lei.
      svg.querySelectorAll('.viticcio-foglia').forEach((foglia) => {
        const apertura = gsap.fromTo(
          foglia.querySelector('path'),
          { scale: 0, rotation: -25, opacity: 0, svgOrigin: '0 0' },
          { scale: 1, rotation: 0, opacity: 1, duration: APERTURA_FOGLIA, ease: POSA, paused: true }
        )
        foglie.push({ apertura, da: Number(foglia.dataset.progresso), chiude: null })
      })
      // Lo scroll non muove la timeline direttamente ma attraverso `anticipa`:
      // i tempi di rami e foglie restano frazioni della linea madre, e qui si
      // decide solo a che punto della pagina ci si arriva.
      const corsa = stato.config.corsa || CORSA_PREDEFINITA
      // Rimisurate solo quando ScrollTrigger rifà i conti (start/end cambiano).
      let misure = {}
      const leggi = (st) => {
        if (st && (st.start !== misure.start || st.end !== misure.end)) {
          misure = {
            start: st.start,
            end: st.end,
            finestra: window.innerHeight,
            cima: contenitore.current.getBoundingClientRect().top + window.scrollY,
          }
        }
        return misure
      }
      let guida // gsap valuta l'ease già mentre crea il tween
      guida = gsap.to(timeline, {
        progress: 1,
        duration: 1,
        ease: (p) => anticipa(p, guida?.scrollTrigger, timeline.duration(), stato, leggi(guida?.scrollTrigger)),
        scrollTrigger: {
          trigger: contenitore.current,
          start: corsa.inizio,
          end: corsa.fine,
          scrub: 0.8,
        },
      })
    },
    { scope: contenitore, dependencies: [stato], revertOnUpdate: true }
  )

  return (
    <div ref={contenitore} aria-hidden="true" className="pointer-events-none absolute inset-0">
      {stato && (
        <svg
          className="absolute inset-0 h-full w-full text-tortora"
          viewBox={`0 0 ${stato.w} ${stato.h}`}
          preserveAspectRatio="none"
          fill="none"
        >
          <defs>
            <linearGradient id="viticcio-foglia" gradientUnits="userSpaceOnUse" x1="0" y1="-60" x2="0" y2="442">
              <stop offset="0" stopColor="currentColor" />
              <stop offset="1" stopColor="currentColor" stopOpacity="0.25" />
            </linearGradient>
          </defs>
          {/* opacità sul gruppo, non sui singoli tratti: gli innesti dei rami
              si sovrappongono alla linea madre e resterebbero visibili */}
          <g ref={gruppo} opacity={OPACITA}>
            {stato.tratti.map((d) => (
              <path
                key={d}
                className="viticcio-linea"
                d={d}
                stroke="currentColor"
                strokeWidth={stato.config.spessoreLinea}
                strokeLinecap="round"
              />
            ))}
            <Rami rami={stato.subBranches.filter((r) => !r.sopra)} config={stato.config} serie="sotto" />
            {stato.leaves.map((f, i) => (
              <g
                key={i}
                className="viticcio-foglia"
                data-progresso={f.progresso}
                transform={`translate(${f.x} ${f.y}) rotate(${f.rotazione}) scale(${f.specchio ? -f.scala : f.scala} ${f.scala})`}
              >
                <path d={FOGLIA_D} fill="url(#viticcio-foglia)" />
              </g>
            ))}
          </g>
        </svg>
      )}
      {/* Il livello SOPRA le foto (z-20 contro il loro z-10): dove la linea
          passa dietro un'immagine, un ramo nato appena prima ci sale sopra e
          tiene il filo finché lei non riemerge. */}
      {stato && (
        <svg
          className="absolute inset-0 z-20 h-full w-full text-tortora"
          viewBox={`0 0 ${stato.w} ${stato.h}`}
          preserveAspectRatio="none"
          fill="none"
        >
          <g ref={gruppoSopra} opacity={OPACITA}>
            <Rami rami={stato.subBranches.filter((r) => r.sopra)} config={stato.config} serie="sopra" />
          </g>
        </svg>
      )}
    </div>
  )
}
