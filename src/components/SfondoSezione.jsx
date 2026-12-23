// Sfondo fotografico di sezione. L'immagine è decorativa (aria-hidden, alt
// vuoto: il contenuto informativo resta nelle figure) e sta DIETRO al testo,
// sotto un velo che ne garantisce il contrasto — la leggibilità viene prima
// dell'immagine, sempre: il velo si passa come `children` ed è tarato sezione
// per sezione sul punto in cui il testo cade davvero.
//
// Due vincoli di impilamento, entrambi legati al viticcio:
//  - la sezione che lo ospita dev'essere `relative overflow-hidden` ma NON
//    deve creare un contesto di impilamento (niente `isolate`, niente z-index
//    esplicito), altrimenti le figure `z-10` smettono di stare davanti alla
//    linea e l'intreccio si perde;
//  - il contenitore del contenuto va marcato `relative` e messo DOPO questo
//    sfondo nel DOM, così vi si dipinge sopra.
// Il viticcio, che nel wrapper viene dopo le sezioni, resta comunque sopra
// allo sfondo: la linea corre sulla fotografia, come deve.
// Le foto di sfondo sono desaturate: il colore lo mette il velo di brand che
// sta sopra (creta, antracite, moro, offwhite), non la fotografia. Un filo di
// sepia riporta il grigio verso il caldo della palette invece del neutro
// freddo; il contrasto appena alzato compensa la piattezza del bianco e nero.
//
// Il trattamento è DENTRO i file (`-bn.webp`), non in un `filter` CSS: il
// viticcio ci corre sopra e ridipinge queste zone mentre si scorre, e a ogni
// giro il filtro andrebbe ricalcolato (su iPhone è lavoro della CPU). Per una
// foto nuova: grayscale(1) sepia(0.22) contrast(1.05) sull'originale, che sta
// in references/sfondi/.
export default function SfondoSezione({ src, opacita = 0.35, children }) {
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
      <img
        src={src}
        alt=""
        loading="lazy"
        decoding="async"
        style={{ opacity: opacita }}
        className="absolute inset-0 h-full w-full object-cover"
      />
      {children}
    </div>
  )
}
