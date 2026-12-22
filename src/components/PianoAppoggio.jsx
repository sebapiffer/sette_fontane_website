import { sanFlorian } from '../data/content.js'

// Il piano su cui poggia la bottiglia: pozza di luce, riflesso, ombra morbida e
// ombra di contatto. La luce è ciò che fa esistere la superficie: un'ombra da
// sola, sull'antracite, non si vedrebbe. Tutti gradienti e non filtri, che
// andrebbero ricalcolati a ogni frame del volo.
//
// È una riga ad altezza zero, da posare sulla base della bottiglia; le misure
// sono frazioni di `--h`, l'altezza della bottiglia, che arriva da className.
// `ombra` è la classe del gruppo che va e viene con la bottiglia.
export default function PianoAppoggio({ className = '', ombra, format }) {
  return (
    <div className={`pointer-events-none h-0 ${className}`} aria-hidden="true">
      <div className="absolute left-1/2 top-0 h-[calc(var(--h)*0.28)] w-[min(calc(var(--h)*1.3),100%)] -translate-x-1/2 -translate-y-1/2 bg-[radial-gradient(closest-side,rgba(201,180,164,0.42),rgba(164,138,123,0.18)_50%,transparent)]" />
      <div className={ombra}>
        {/* Un riflesso per formato, sovrapposti: al cambio si incrociano con lo
            stesso tempo delle bottiglie (vedi cambiaFormato). */}
        {sanFlorian.formats.map((f) => (
          <img
            key={f.id}
            src={f.image}
            alt=""
            width={f.width}
            height={f.height}
            loading="lazy"
            decoding="async"
            className={`absolute left-1/2 top-0 h-[var(--h)] w-auto max-w-none -translate-x-1/2 -scale-y-100 transition-opacity duration-[350ms] [mask-image:linear-gradient(to_top,black,transparent_18%)] ${
              f.id === format.id ? 'opacity-30' : 'opacity-0'
            }`}
          />
        ))}
        <div className="absolute left-1/2 top-0 h-[calc(var(--h)*0.09)] w-[calc(var(--h)*0.54)] -translate-x-1/2 -translate-y-1/2 bg-[radial-gradient(closest-side,rgba(0,0,0,0.75),rgba(0,0,0,0.4)_50%,transparent)]" />
        <div className="absolute left-1/2 top-0 h-[calc(var(--h)*0.036)] w-[calc(var(--h)*0.326)] -translate-x-1/2 -translate-y-1/2 bg-[radial-gradient(closest-side,rgba(0,0,0,0.95)_60%,transparent)]" />
      </div>
    </div>
  )
}
