// Le curve del sito, come cubic-bezier (x1, y1, x2, y2). UNICA fonte: le leggono
// GSAP (lib/moto.js), Tailwind (tailwind.config.js) e da lì index.css con
// theme(). Qui niente import: Tailwind carica questo file da Node.
export const CURVE = {
  // Ciò che ENTRA: parte deciso e si posa a lungo.
  posa: [0.22, 1, 0.36, 1],
  // Ciò che CAMBIA STATO restando in scena (sipario, dissolvenze, croce del
  // burger, viaggi di pagina): lento ai due capi.
  passaggio: [0.65, 0, 0.35, 1],
  // Ciò che ESCE: accelera e se ne va. Sempre breve.
  congedo: [0.5, 0, 0.8, 0.4],
  // Ciò che ATTRAVERSA lo schermo (la bottiglia, il liquido dei pulsanti): si
  // stacca piano e rallenta a lungo. Più basso il terzo numero, più lunga la posata.
  volo: [0.5, 0, 0.12, 1],
}
