import { createContext, useContext } from 'react'

// La rotta A SCHERMO, che durante un cambio pagina resta indietro rispetto a
// quella dell'URL: il sipario (PageTransition) deve prima chiudersi, e solo
// allora la pagina si scambia. Chi lavora sul DOM della pagina (scroll, fuoco,
// tema della navbar) segue questa e non useLocation, o agirebbe su quella vecchia.
export const RottaMostrata = createContext(null)

// { location, tipo } — tipo è quello di useNavigationType (PUSH, POP, REPLACE).
export const useRottaMostrata = () => useContext(RottaMostrata)
