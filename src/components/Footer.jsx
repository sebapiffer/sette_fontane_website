import { Instagram } from 'lucide-react'
import useReveal from '../hooks/useReveal.js'
import DropsLogo from './DropsLogo.jsx'
import Wordmark from './Wordmark.jsx'
import SfondoSezione from './SfondoSezione.jsx'
import { useContenuti } from '../lib/lingua.js'

const ICONS = { instagram: Instagram }

export default function Footer() {
  const { site, footer } = useContenuti()
  const ref = useReveal()

  return (
    <footer
      ref={ref}
      id={footer.id}
      data-nav-theme="dark"
      className="relative overflow-hidden bg-antracite pb-10 pt-[clamp(4rem,9vw,6.5rem)] text-offwhite"
    >
      {/* Il maso in fondo alla pagina: chiude il racconto proprio dove si
          invita a venire a trovarci. Sfuma nell'antracite verso il basso, dove
          stanno i contatti e le note legali. */}
      <SfondoSezione src={footer.background.src} opacita={0.52}>
        <div className="absolute inset-0 bg-gradient-to-b from-antracite/85 via-antracite/85 to-antracite" />
      </SfondoSezione>

      <div className="relative mx-auto grid max-w-7xl grid-cols-1 gap-12 px-7 sm:px-8 md:grid-cols-3">
        <div data-reveal>
          {/* Marchio ufficiale, lo stesso della navbar e della hero: le gocce
              ricalcate dal PDF del cliente più il wordmark VETTORIALE. Qui il
              nome era invece composto a mano in Mason Sans (due righe con
              tracking diversi) — un'imitazione tipografica del logo, non il
              logo: pesi e spaziature non erano quelli dell'originale, e in
              fondo alla pagina il marchio si presentava diverso da come si
              presenta in cima. */}
          <div className="flex items-center gap-3">
            <DropsLogo className="h-10 w-auto text-tortora" />
            <span className="sr-only">{site.nameParts.join(' ')}</span>
            <Wordmark className="h-10 w-auto text-offwhite" />
          </div>
          <p className="mt-5 font-sans text-sm font-light text-offwhite/50 md:text-[0.95rem]">{site.location}</p>
        </div>

        <div data-reveal>
          <h2 className="eyebrow text-tortora">{footer.heading}</h2>
          {/* I link sono alti 44px di padding, non in flex: SplitText li spezza
              in parole, e in un contenitore flex gli spazi sparirebbero. */}
          <ul className="mt-2 font-sans text-sm font-light text-offwhite/70 md:text-[0.95rem]">
            <li className="py-3">{footer.indirizzo}</li>
            <li>
              <a href={`mailto:${footer.email}`} className="inline-block py-3 transition-colors hover:text-offwhite">
                {footer.email}
              </a>
            </li>
            <li>
              {/* L'href si ricava dal numero togliendo gli spazi: in
                  content.js resta la sola forma leggibile, e non c'è modo di
                  aggiornare il numero dimenticandosi del link. */}
              <a
                href={`tel:${footer.telefono.replace(/\s/g, '')}`}
                className="inline-block py-3 transition-colors hover:text-offwhite"
              >
                {footer.telefono}
              </a>
            </li>
            <li>
              <a
                href={`https://${site.domain}`}
                className="inline-block py-3 transition-colors hover:text-offwhite"
              >
                {site.domain}
              </a>
            </li>
          </ul>
        </div>

        <div data-reveal>
          <h2 className="eyebrow text-tortora">{footer.seguici}</h2>
          <ul className="mt-5 flex gap-4">
            {footer.social.map((s) => {
              const Icon = ICONS[s.icon]
              return (
                <li key={s.label}>
                  <a
                    href={s.href}
                    aria-label={s.label}
                    className="flex h-11 w-11 items-center justify-center rounded-full border border-offwhite/20 text-offwhite/70 transition-colors hover:border-sabbia hover:text-sabbia"
                  >
                    <Icon className="h-5 w-5" />
                  </a>
                </li>
              )
            })}
          </ul>
        </div>
      </div>

      <div
        data-reveal
        className="relative mx-auto mt-14 max-w-7xl border-t border-offwhite/10 px-7 pt-6 sm:px-8"
      >
        <ul className="flex flex-col gap-2 font-sans text-xs font-light tracking-wide text-offwhite/60 sm:flex-row sm:justify-between">
          {footer.note.map((n) => (
            <li key={n}>{n}</li>
          ))}
        </ul>
      </div>
    </footer>
  )
}
