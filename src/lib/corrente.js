// Disegna i fiumi della mappa (MappaTerritorio) su un canvas grande quanto il
// riquadro: il letto tortora e, sopra, i riflessi che scendono a valle. In SVG gli
// stessi riflessi erano tratteggi animati, e il browser ridipingeva l'intero
// foglio a ogni frame (~570 ms di raster al secondo, misurati).

// tortora e creta della palette: il canvas non legge le classi Tailwind. Tortora e
// non moro: i fiumi accompagnano, a risaltare sono le montagne e il maso.
const LETTO = [164, 138, 123]
const LUCE = [245, 241, 236]
const LIVELLI = 20
const MASSIMO = 0.72
// Colori pieni e non trasparenze: fra un pezzo e il successivo non resta giunta.
const TINTE = Array.from({ length: LIVELLI + 1 }, (_, i) => {
  const t = (i / LIVELLI) * MASSIMO
  return `rgb(${LETTO.map((v, k) => Math.round(v + (LUCE[k] - v) * t)).join()})`
})

// Due onde di lunghezza e velocità diverse (in unità del foglio, 400×300): la
// somma non si ripete a occhio, e i riflessi si allungano e si accorciano.
const onda = (s, t) => {
  const a = 0.5 + 0.5 * Math.sin((s - t * 11) / 5.2)
  const b = 0.5 + 0.5 * Math.sin((s - t * 7) / 11.5 + 1.3)
  return a * (0.25 + 0.75 * b)
}
// Il fronte dell'acqua mentre il fiume arriva: chiaro in punta, si spegne dietro.
const FRONTE = 16

// `fiumi`: [{ punti: [[x, y], …] a distanza costante, passo, spessore, quota }],
// con `quota` = quanto del corso è già arrivato (0–1). `vista`: { x, y } angolo
// del riquadro sul foglio, { w, h } sua misura, `scala` px per unità.
export function disegnaCorrente(ctx, fiumi, vista, { t, forza }) {
  const { x, y, w, h, scala } = vista
  ctx.setTransform(scala, 0, 0, scala, -x * scala, -y * scala)
  ctx.clearRect(x, y, w, h)
  ctx.lineJoin = 'round'
  const fuori = ([px, py]) => px < x - 4 || px > x + w + 4 || py < y - 4 || py > y + h + 4

  for (const { punti, passo, spessore, quota } of fiumi) {
    const arrivo = quota * (punti.length - 1)
    const fine = Math.floor(arrivo)
    if (arrivo <= 0) continue
    // La punta sta fra due punti campionati, o avanzerebbe a scatti.
    const [a, b] = [punti[fine], punti[Math.min(fine + 1, punti.length - 1)]]
    const punta = [a[0] + (b[0] - a[0]) * (arrivo - fine), a[1] + (b[1] - a[1]) * (arrivo - fine)]
    const p = (i) => (i > fine ? punta : punti[i])

    ctx.lineCap = 'round'
    ctx.lineWidth = spessore
    ctx.strokeStyle = TINTE[0]
    ctx.beginPath()
    ctx.moveTo(...punti[0])
    for (let i = 1; i <= fine + 1; i++) ctx.lineTo(...p(i))
    ctx.stroke()

    // I riflessi: i pezzi consecutivi della stessa tinta sono un tratto solo.
    ctx.lineCap = 'butt'
    ctx.lineWidth = spessore * 0.6
    let livello = 0
    for (let i = 0; i <= fine; i++) {
      let l = 0
      if (!fuori(punti[i])) {
        const fronte = quota < 1 ? Math.max(0, 1 - ((arrivo - i) * passo) / FRONTE) : 0
        l = Math.round(Math.max(onda(i * passo, t) * forza, fronte) * LIVELLI)
      }
      if (l !== livello) {
        if (livello) ctx.stroke()
        if (l) {
          ctx.strokeStyle = TINTE[l]
          ctx.beginPath()
          ctx.moveTo(...punti[i])
        }
        livello = l
      }
      if (l) ctx.lineTo(...p(i + 1))
    }
    if (livello) ctx.stroke()
  }
}
