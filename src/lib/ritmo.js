// A che ritmo il browser concede i frame. Col risparmio energetico Safari su
// iPhone li dimezza (30 al secondo) mentre lo scroll nativo resta fluido: lì una
// pagina mossa da JavaScript va a scatti, qualunque cosa le si alleggerisca.
const CAMPIONI = 20
const RAPIDI = 5
const SOGLIA = 0.025 // secondi: a metà fra 0,017 (60 frame) e 0,033 (30)

const durate = []
let ultimo = null

// Chiamata a ogni tick (SmoothScroll), `time` in secondi.
export function segnaFrame(time) {
  if (ultimo !== null) {
    durate.push(time - ultimo)
    if (durate.length > CAMPIONI) durate.shift()
  }
  ultimo = time
}

// Decidono i frame più VELOCI, non la media: un telefono carico ne perde qualcuno
// ma fra l'uno e l'altro ne fa di rapidi, un ritmo limitato no. Il quinto e non
// il primo: l'ora è quella del callback, non dello schermo, e dopo un ritardo
// l'intervallo seguente risulta più corto del vero.
export const ritmoLimitato = () =>
  durate.length === CAMPIONI && [...durate].sort((a, b) => a - b)[RAPIDI - 1] >= SOGLIA
