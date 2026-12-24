// Genera la mappa di "Il territorio": il rilievo (public/img/mappa-rilievo.webp)
// e i tracciati dei fiumi (src/data/mappa.js), nella stessa proiezione.
//   node references/mappa/genera.mjs
// Quote: tile Terrarium (Mapzen/Tilezen). Fiumi: OpenStreetMap, in osm.json.
import { readFileSync, writeFileSync } from 'node:fs'
import { chromium } from 'playwright'

const qui = new URL('.', import.meta.url)
const radice = new URL('../../', qui)
const Z = 13
// Più largo di quanto si veda nel riquadro: il resto si raggiunge trascinando
// (Brenta a ovest, Trento a sud).
const W = 2000
const H = 1500
const OVEST = 10.87
const EST = 11.35
const CENTRO_LAT = 46.172

const mx = (lon) => (lon + 180) / 360
const my = (lat) => 0.5 - Math.log(Math.tan(Math.PI / 4 + (lat * Math.PI) / 360)) / (2 * Math.PI)
const x0 = mx(OVEST)
const largo = mx(EST) - x0
const alto = (largo * H) / W
const y0 = my(CENTRO_LAT) - alto / 2
// In percentuale del riquadro.
const proietta = (lon, lat) => [((mx(lon) - x0) / largo) * 100, ((my(lat) - y0) / alto) * 100]

// ── Rilievo ──
const n = 2 ** Z
const [tx0, tx1] = [x0, x0 + largo].map((v) => Math.floor(v * n))
const [ty0, ty1] = [y0, y0 + alto].map((v) => Math.floor(v * n))
const tile = []
for (let x = tx0; x <= tx1; x++)
  for (let y = ty0; y <= ty1; y++) {
    const r = await fetch(`https://s3.amazonaws.com/elevation-tiles-prod/terrarium/${Z}/${x}/${y}.png`)
    if (!r.ok) throw new Error(`tile ${x}/${y}: ${r.status}`)
    const b64 = Buffer.from(await r.arrayBuffer()).toString('base64')
    tile.push({ x: x - tx0, y: y - ty0, url: `data:image/png;base64,${b64}` })
  }

const browser = await chromium.launch()
const page = await browser.newPage()
const punti = { maso: [11.1375967, 46.1759505], paganella: [11.0374405, 46.1432672], sanMichele: [11.133577, 46.192907] }
const esito = await page.evaluate(
  async ({ tile, cols, rows, W, H, ox, oy, passo, punti }) => {
    const LW = cols * 256
    const LH = rows * 256
    const c = new OffscreenCanvas(LW, LH).getContext('2d', { willReadFrequently: true })
    for (const t of tile) {
      const img = new Image()
      img.src = t.url
      await img.decode()
      c.drawImage(img, t.x * 256, t.y * 256)
    }
    const px = c.getImageData(0, 0, LW, LH).data
    let q = new Float32Array(LW * LH)
    for (let i = 0; i < q.length; i++) q[i] = px[i * 4] * 256 + px[i * 4 + 1] + px[i * 4 + 2] / 256 - 32768
    // Sfocatura delle QUOTE (mai dell'RGB codificato): toglie la grana.
    const sfoca = (a, r) => {
      const passata = (src, dx, dy) => {
        const o = new Float32Array(src.length)
        for (let y = 0; y < LH; y++)
          for (let x = 0; x < LW; x++) {
            let s = 0
            for (let k = -r; k <= r; k++) {
              const X = Math.min(LW - 1, Math.max(0, x + dx * k))
              const Y = Math.min(LH - 1, Math.max(0, y + dy * k))
              s += src[Y * LW + X]
            }
            o[y * LW + x] = s / (2 * r + 1)
          }
        return o
      }
      return passata(passata(a, 1, 0), 0, 1)
    }
    const fine = sfoca(sfoca(q, 1), 1)
    const ampia = sfoca(sfoca(q, 5), 5)
    const quota = (a, x, y) => {
      x = Math.min(LW - 2, Math.max(0, x - 0.5))
      y = Math.min(LH - 2, Math.max(0, y - 0.5))
      const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j
      const A = (I, J) => a[J * LW + I]
      return (A(i, j) * (1 - u) + A(i + 1, j) * u) * (1 - v) + (A(i, j + 1) * (1 - u) + A(i + 1, j + 1) * u) * v
    }
    const metri = 13.24 // m per pixel di tile a z13, 46.17° N
    const luce = (a, x, y, enfasi) => {
      const gx = ((quota(a, x + 1, y) - quota(a, x - 1, y)) / (2 * metri)) * enfasi
      const gy = ((quota(a, x, y + 1) - quota(a, x, y - 1)) / (2 * metri)) * enfasi
      const m = Math.hypot(gx, gy, 1)
      // Sole da nord-ovest, alto 45°: la convenzione che fa leggere i rilievi in su.
      return (0.5 * gx + 0.5 * gy + Math.SQRT1_2) / m
    }
    const tela = document.createElement('canvas')
    tela.width = W
    tela.height = H
    const g = tela.getContext('2d')
    const out = g.createImageData(W, H)
    const scala = [[0, [116, 94, 81]], [0.35, [164, 138, 123]], [0.62, [212, 194, 180]], [0.8, [238, 230, 221]], [1, [253, 251, 248]]]
    const tinta = (t) => {
      t = Math.min(1, Math.max(0, t))
      const k = Math.max(1, scala.findIndex(([s]) => s >= t))
      const [a, A] = scala[k - 1], [b, B] = scala[k]
      return A.map((v, i) => v + ((B[i] - v) * (t - a)) / (b - a))
    }
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++) {
        const X = ox + x * passo, Y = oy + y * passo
        const l = 0.5 * luce(fine, X, Y, 1.1) + 0.5 * luce(ampia, X, Y, 1.5)
        // Piano = 0.707 → 0.79. Contrasto alto: le montagne sono le protagoniste,
        // i fiumi stanno un passo indietro (lib/corrente.js). Oltre 0.9 circa le
        // ombre toccano il fondo della scala e diventano macchie piatte.
        const c3 = tinta(0.79 + (l - Math.SQRT1_2) * 0.86)
        const i = (y * W + x) * 4
        out.data[i] = c3[0]; out.data[i + 1] = c3[1]; out.data[i + 2] = c3[2]; out.data[i + 3] = 255
      }
    g.putImageData(out, 0, 0)
    const quote = Object.fromEntries(Object.entries(punti).map(([k, [X, Y]]) => [k, Math.round(quota(q, X, Y))]))
    return { url: tela.toDataURL('image/webp', 0.82), quote }
  },
  {
    tile, W, H, cols: tx1 - tx0 + 1, rows: ty1 - ty0 + 1,
    ox: (x0 * n - tx0) * 256, oy: (y0 * n - ty0) * 256, passo: (largo * n * 256) / W,
    punti: Object.fromEntries(Object.entries(punti).map(([k, [lo, la]]) => [k, [(mx(lo) * n - tx0) * 256, (my(la) * n - ty0) * 256]])),
  },
)
await browser.close()
const webp = Buffer.from(esito.url.split(',')[1], 'base64')
writeFileSync(new URL('public/img/mappa-rilievo.webp', radice), webp)
console.log('quote', esito.quote, 'KB', Math.round(webp.length / 1024))

// ── Fiumi: tratti OSM concatenati per estremi, ritagliati e semplificati ──
const vie = JSON.parse(readFileSync(new URL('osm.json', qui))).elements.filter((e) => e.type === 'way')
const PASSO = 1.2 // distanza fra i punti dei fiumi, in unità del foglio 400×300
const M = 1.5 // sbordo oltre il riquadro, in %
const dentro = ([x, y]) => x > -M && x < 100 + M && y > -M && y < 100 + M
const semplifica = (p, e) => {
  if (p.length < 3) return p
  const [a, b] = [p[0], p.at(-1)]
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1e-9
  let max = 0, k = 0
  p.forEach((q, i) => {
    const d = Math.abs((b[0] - a[0]) * (a[1] - q[1]) - (a[0] - q[0]) * (b[1] - a[1])) / L
    if (d > max) [max, k] = [d, i]
  })
  return max < e ? [a, b] : [...semplifica(p.slice(0, k + 1), e).slice(0, -1), ...semplifica(p.slice(k), e)]
}
function fiume(filtro) {
  // Le vie OSM dei fiumi sono orientate secondo corrente.
  const pezzi = vie.filter((v) => filtro.test(v.tags.name)).map((v) => v.geometry.map((p) => [p.lon, p.lat]))
  const k = (p) => p.join()
  for (let fatto = true; fatto; ) {
    fatto = false
    for (const a of pezzi) {
      const j = pezzi.findIndex((b) => b !== a && k(b[0]) === k(a.at(-1)))
      if (j < 0) continue
      a.push(...pezzi[j].slice(1))
      pezzi.splice(j, 1)
      fatto = true
      break
    }
  }
  const tratti = pezzi.map((p) => p.map(([lo, la]) => proietta(lo, la)))
    .map((p) => { const i = p.findIndex(dentro), f = p.findLastIndex(dentro); return i < 0 ? [] : p.slice(Math.max(0, i - 1), f + 2) })
    .filter((p) => p.length > 1).sort((a, b) => b.length - a.length)
  console.log(String(filtro), 'tratti', tratti.map((t) => [t.length, t[0].map(Math.round), t.at(-1).map(Math.round)]))
  // viewBox 400×300: unità quadrate, stesse proporzioni del rilievo.
  const p = semplifica(tratti[0].map(([x, y]) => [x * 4, y * 3]), 0.2)
  // Quadratiche per i punti medi (anse morbide al posto degli spigoli), poi
  // ricampionate a passo costante: a runtime l'indice È la distanza percorsa.
  const curva = [p[0]]
  for (let i = 1; i < p.length - 1; i++) {
    const da = curva.at(-1), c = p[i]
    const verso = i === p.length - 2 ? p[i + 1] : [(c[0] + p[i + 1][0]) / 2, (c[1] + p[i + 1][1]) / 2]
    for (let k = 1; k <= 8; k++) {
      const t = k / 8, u = 1 - t
      curva.push([0, 1].map((n) => u * u * da[n] + 2 * u * t * c[n] + t * t * verso[n]))
    }
  }
  const punti = [curva[0]]
  let resto = PASSO
  for (let i = 1; i < curva.length; i++) {
    let da = curva[i - 1]
    for (let d; (d = Math.hypot(curva[i][0] - da[0], curva[i][1] - da[1])) >= resto; resto = PASSO) {
      da = [0, 1].map((n) => da[n] + ((curva[i][n] - da[n]) * resto) / d)
      punti.push(da)
    }
    resto -= Math.hypot(curva[i][0] - da[0], curva[i][1] - da[1])
  }
  return punti.map((q) => q.map((v) => v.toFixed(1)).join(' ')).join(',')
}
const luoghi = {
  maso: punti.maso, sanMichele: punti.sanMichele, giovo: [11.1525627, 46.1563433], cembra: [11.2205744, 46.174424],
  lavis: [11.1102267, 46.1397416], paganella: punti.paganella, mezzocorona: [11.1207858, 46.2154357],
  trento: [11.1257601, 46.0664228], brenta: [10.9001084, 46.179665],
}
const posizioni = Object.fromEntries(Object.entries(luoghi).map(([k, p]) => [k, proietta(...p).map((v) => +v.toFixed(2))]))
console.log(posizioni)
writeFileSync(new URL('src/data/mappa.js', radice), `// GENERATO da references/mappa/genera.mjs: non ritoccare a mano. Posizioni in % del
// rilievo; fiumi come punti a distanza costante (PASSO), secondo corrente, sul foglio
// 400×300, nella stessa proiezione di mappa-rilievo.webp.
export const luoghi = ${JSON.stringify(posizioni, null, 2)}

export const PASSO = ${PASSO}

export const fiumi = {
  adige: '${fiume(/Adige/)}',
  avisio: '${fiume(/Avisio/)}',
  noce: '${fiume(/Noce/)}',
}
`)
