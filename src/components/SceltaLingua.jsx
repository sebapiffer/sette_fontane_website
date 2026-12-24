import { Link } from 'react-router-dom'
import { LINGUE, indirizzo, useContenuti, useLingua } from '../lib/lingua.js'

// IT / EN: la stessa pagina nell'altra lingua. `replace`: Indietro deve
// riportare alla pagina di prima, non alla lingua di prima.
export default function SceltaLingua({ className = '' }) {
  const { lingua, percorso } = useLingua()
  const { interfaccia } = useContenuti()

  return (
    <div
      role="group"
      aria-label={interfaccia.lingua}
      className={`flex items-center font-sans text-[0.72rem] uppercase tracking-[0.14em] ${className}`}
    >
      {LINGUE.map((l, i) => (
        <span key={l} className="flex items-center">
          {i > 0 && <span aria-hidden="true" className="h-3 w-px bg-current opacity-30" />}
          <Link
            to={indirizzo(l, percorso)}
            replace
            lang={l}
            hrefLang={l}
            aria-label={interfaccia.lingue[l]}
            aria-current={l === lingua ? 'true' : undefined}
            // Già in questa lingua: il click non deve ricaricare la rotta.
            onClick={l === lingua ? (e) => e.preventDefault() : undefined}
            className={`flex h-11 min-w-9 items-center justify-center transition-opacity duration-300 ${
              l === lingua ? 'cursor-default' : 'opacity-60 hover:opacity-100'
            }`}
          >
            {l}
          </Link>
        </span>
      ))}
    </div>
  )
}
