import { useEffect, useLayoutEffect, useRef, useState } from "react";
import gsap from "gsap";
import { Flip } from "gsap/Flip";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { X } from "lucide-react";
import useReveal from "../hooks/useReveal.js";
import useTrappolaFuoco from "../hooks/useTrappolaFuoco.js";
import Cta from "./Cta.jsx";
import PianoAppoggio from "./PianoAppoggio.jsx";
import SfondoSezione from "./SfondoSezione.jsx";
import SplitHeading, { DISCESA_PAROLA } from "./SplitHeading.jsx";
import { useContenuti } from "../lib/lingua.js";
import { riduciMovimento, BREAKPOINT_LG } from "../lib/ambiente.js";
import { bloccaScroll, sbloccaScroll } from "../lib/bloccoScroll.js";
import { PASSAGGIO, POSA, VOLO } from "../lib/moto.js";

// Il volo della bottiglia fra pagina e scheda: si stacca piano e rallenta a
// lungo prima di posarsi (VOLO, lib/moto.js).
const ANDATA = 0.95;
const RITORNO = 0.8;
// Quanto si scorre la scheda, in altezze di finestra, prima che la bottiglia
// lasci il posto alle note: poco meno dello spazio che le separa. Prima di così
// resterebbe mezzo schermo vuoto senza motivo.
const SOGLIA_DISSOLVENZA = 0.11;
// Il selettore del formato (sotto lg) se ne va prima: scorrendo con le note
// finirebbe dietro la base della bottiglia.
const SOGLIA_FORMATO = 0.04;

// Il selettore del formato, sotto la base della bottiglia: chi sceglie deve
// vedere il cambio. Si deve notare poco: solo i due nomi e un filo che scivola
// sotto quello scelto, nel tempo della dissolvenza fra le bottiglie. Da lg è
// fermo con la bottiglia; sotto lg scorre con le note, che altrimenti gli
// passerebbero sopra. Le posizioni seguono .bottle-zoom in index.css.
function SceltaFormato({ format, onScegli }) {
  const { sanFlorian } = useContenuti();
  const secondo = format.id !== sanFlorian.formats[0].id;
  return (
    <div
      role="group"
      aria-label={sanFlorian.formato}
      className="sf-formato absolute left-1/2 top-[calc(58.5svh-2.75rem)] z-10 flex -translate-x-1/2 lg:fixed lg:bottom-[3svh] lg:left-auto lg:right-[20vw] lg:top-auto lg:translate-x-1/2"
    >
      {sanFlorian.formats.map((f) => (
        <button
          key={f.id}
          type="button"
          onClick={() => onScegli(f)}
          aria-pressed={format.id === f.id}
          className={`flex h-11 w-36 items-center justify-center gap-2 font-sans text-[0.68rem] uppercase tracking-[0.2em] transition-colors duration-[350ms] ease-passaggio ${
            format.id === f.id
              ? "text-offwhite/90"
              : "text-offwhite/50 hover:text-offwhite/80"
          }`}
        >
          {f.label}
          <span className="tracking-[0.08em]">{f.volume}</span>
        </button>
      ))}
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute bottom-1.5 left-0 flex w-36 justify-center transition-transform duration-[350ms] ease-passaggio ${
          secondo ? "translate-x-full" : ""
        }`}
      >
        <span className="h-px w-8 bg-tortora" />
      </span>
    </div>
  );
}

export default function SanFlorian() {
  const { sanFlorian } = useContenuti();
  const sectionRef = useReveal();
  const bottleRef = useRef(null);
  const overlayRef = useRef(null);
  const flipState = useRef(null);
  const glowTween = useRef(null);
  const aloneInVista = useRef(false);
  const formatoTween = useRef(null);
  // Copia della bottiglia che sta uscendo, durante il cambio formato.
  const uscente = useRef(null);
  // Scheda scorsa oltre la soglia: bottiglia (sotto lg) e indicatore sono via.
  const dissolta = useRef(false);
  const formatoDissolto = useRef(false);
  const chiudiRef = useRef(null);
  const storiaRef = useRef(null);
  // Chi ha aperto lo zoom: alla chiusura il fuoco torna lì.
  const origine = useRef(null);
  const ctaRef = useRef(null);
  const [zoomed, setZoomed] = useState(false);
  const [format, setFormat] = useState(sanFlorian.formats[0]);

  const { acquisto } = sanFlorian;
  const mailtoAcquisto = `mailto:${acquisto.email}?subject=${encodeURIComponent(
    acquisto.oggetto(format),
  )}&body=${encodeURIComponent(acquisto.corpo(format))}`;

  // L'alone pulsa solo quando si vede e a zoom chiuso.
  const pulsa = () => {
    const attivo =
      aloneInVista.current && !document.documentElement.dataset.sfZoom;
    glowTween.current?.paused(!attivo);
  };

  // Cambio formato: la bottiglia vecchia resta in scena come copia e sfuma
  // mentre la nuova entra. Si copia il nodo perché l'<img> è una sola (il Flip e
  // il viticcio si agganciano a quella): appena cambia src la vecchia non c'è più.
  const cambiaFormato = (f) => {
    if (f.id === format.id) return;
    if (formatoTween.current?.isActive()) formatoTween.current.progress(1);
    // Sotto lg, a overlay scorso, la bottiglia è dissolta di proposito: non c'è
    // niente da animare, la nuova si vedrà tornando su.
    const nascosta =
      window.innerWidth < BREAKPOINT_LG && dissolta.current;
    // In volo niente copia: resterebbe ferma a mezz'aria.
    const inVolo = Flip.isFlipping(bottleRef.current);
    if (!nascosta && !inVolo && !riduciMovimento()) {
      const copia = bottleRef.current.cloneNode();
      copia.alt = "";
      copia.decoding = "sync";
      copia.setAttribute("aria-hidden", "true");
      bottleRef.current.after(copia);
      uscente.current = copia;
    }
    setFormat(f);
  };

  // Cattura lo stato della bottiglia prima del cambio layout, poi lascia che
  // l'effetto esegua il Flip flicker-free.
  const toggleZoom = (next) => {
    // Un cambio formato ancora in corso va concluso prima: la copia uscente
    // resterebbe ferma a mezz'aria mentre la bottiglia vola via.
    if (formatoTween.current?.isActive()) formatoTween.current.progress(1);
    if (next) {
      // Un transform inline residuo va tolto PRIMA di leggere lo stato, o
      // sovrascrive il translate di .bottle-zoom e la bottiglia zoomata
      // finisce mezza fuori schermo.
      gsap.set(bottleRef.current, { clearProps: "transform" });
      overlayRef.current.scrollTop = 0;
      dissolta.current = false;
      formatoDissolto.current = false;
    } else {
      // Su mobile lo scroll dell'overlay può aver dissolto la bottiglia:
      // va riportata piena prima di catturare lo stato per il Flip di ritorno.
      gsap.killTweensOf(bottleRef.current, "opacity");
      gsap.set(bottleRef.current, { clearProps: "opacity,visibility" });
    }
    flipState.current = Flip.getState(bottleRef.current);
    // Tutto questo DOPO getState: se si riapre a chiusura ancora in volo,
    // getState conclude il Flip vecchio e ne esegue l'onComplete, che toglie
    // proprio il flag e il blocco presi qui.
    if (next) {
      // Segnala l'overlay attivo PRIMA che la bottiglia diventi `fixed` (esce
      // dal flow → la pagina si accorcia): così il ResizeObserver del Viticcio
      // salta il ricalcolo, che altrimenti gira sul main thread a metà del
      // Flip e lo fa bloccare. Rimosso a chiusura completata (onComplete).
      document.documentElement.dataset.sfZoom = "1";
      glowTween.current?.pause();
      // Il viticcio si avvolge attorno alla bottiglia: mentre questa vola
      // resterebbe disegnato attorno al vuoto (l'overlay sfuma prima che il
      // Flip finisca). Lo si dissolve per la traversata — vedi Viticcio.
      window.dispatchEvent(
        new CustomEvent("sf:vola", { detail: { attivo: true } }),
      );
      bloccaScroll("zoom");
    }
    setZoomed(next);
  };

  // Sotto lg la bottiglia zoomata resta fissa in alto mentre le note scorrono:
  // quando stanno per raggiungerla sfuma via, e torna risalendo.
  // L'indicatore "scorri per approfondire" (fisso al fondo) fa lo stesso su ogni
  // viewport. A soglia e a tempo, non legata allo scroll: fermandosi a metà
  // resterebbe una bottiglia semitrasparente sopra le note.
  const onOverlayScroll = (e) => {
    if (!zoomed) return;
    const scorso = e.currentTarget.scrollTop / window.innerHeight;
    const formatoVia =
      scorso > SOGLIA_FORMATO && window.innerWidth < BREAKPOINT_LG;
    if (formatoVia !== formatoDissolto.current) {
      formatoDissolto.current = formatoVia;
      gsap.to(".sf-formato", {
        autoAlpha: formatoVia ? 0 : 1,
        duration: riduciMovimento() ? 0 : 0.3,
        ease: POSA,
        // pieno: l'entrata può essere ancora in attesa
        overwrite: true,
      });
    }
    const via = scorso > SOGLIA_DISSOLVENZA;
    if (via === dissolta.current) return;
    dissolta.current = via;
    // overwrite: un cambio formato ancora in corso riporterebbe la bottiglia
    // piena sopra il testo che scorre.
    const tempi = {
      duration: riduciMovimento() ? 0 : 0.45,
      ease: POSA,
      overwrite: "auto",
    };
    const bottiglia = via && window.innerWidth < BREAKPOINT_LG ? 0 : 1;
    gsap.to(".sf-scroll-hint", { autoAlpha: via ? 0 : 1, ...tempi });
    gsap.to(".sf-scroll-velo", { opacity: via ? 0 : 1, ...tempi });
    gsap.to(bottleRef.current, { opacity: bottiglia, ...tempi });
    gsap.to(".sf-piano-zoom", { opacity: bottiglia, ...tempi });
  };

  // Discesa alla storia dentro l'overlay. Non si lascia fare all'ancora nativa:
  // il nuovo hash arriverebbe al router, e ScrollToTop riporterebbe in cima la
  // PAGINA sotto il dialog. Il fuoco segue, perché l'indicatore sta per sparire.
  const vaiAllaStoria = (e) => {
    e.preventDefault();
    storiaRef.current.focus({ preventScroll: true });
    overlayRef.current.scrollTo({
      top: storiaRef.current.offsetTop,
      behavior: riduciMovimento() ? "auto" : "smooth",
    });
  };

  // Pulsante e bottiglia aprono la stessa scheda. Il fuoco torna sempre al
  // pulsante: la bottiglia è una scorciatoia per chi punta, non un secondo
  // comando nel giro di Tab.
  const apri = () => {
    origine.current = ctaRef.current;
    toggleZoom(true);
  };

  useTrappolaFuoco(overlayRef, zoomed);

  // Smontaggio a zoom aperto (tasto Indietro): l'onComplete del Flip di chiusura
  // non arriverà mai, e la pagina d'arrivo resterebbe bloccata. Layout effect:
  // deve girare prima che ScrollToTop riporti in cima la nuova pagina.
  useLayoutEffect(
    () => () => {
      sbloccaScroll("zoom");
      delete document.documentElement.dataset.sfZoom;
    },
    [],
  );

  useGSAP(
    () => {
      if (!flipState.current) return;
      const state = flipState.current;
      flipState.current = null;
      // `dur` dà il tempo a overlay e testi, `volo` alla sola bottiglia.
      const dur = riduciMovimento() ? 0 : 0.62;
      const volo = dur && (zoomed ? ANDATA : RITORNO);

      Flip.from(state, {
        duration: volo,
        ease: VOLO,
        // Senza `scale` Flip anima width/height, cioè un layout a ogni frame.
        scale: true,
        onComplete: () => {
          // Via anche il transform: a riposo la posizione la dà il CSS
          // (.bottle-zoom compreso), così regge anche un resize.
          gsap.set(bottleRef.current, { clearProps: "transform" });
          if (!zoomed) {
            sbloccaScroll("zoom");
            gsap.to(".sf-ombra", { opacity: 1, duration: dur && 0.25, ease: POSA });
            // overlay chiuso e a bocce ferme: sblocca il Viticcio e fagli
            // ricalcolare i tracciati una volta sola, senza jankare nulla
            delete document.documentElement.dataset.sfZoom;
            pulsa();
            window.dispatchEvent(new Event("sf:relayout"));
            // ...e solo ORA, a bottiglia atterrata e tracciati rimisurati,
            // il viticcio può riapparire al posto giusto.
            window.dispatchEvent(
              new CustomEvent("sf:vola", { detail: { attivo: false } }),
            );
          }
        },
      });

      if (zoomed) {
        // Ombra e riflesso restano a terra: senza bottiglia sopra si tolgono.
        gsap.to(".sf-ombra", { opacity: 0, duration: dur && 0.2, ease: POSA, overwrite: true });
        // Quella nell'overlay compare mentre la bottiglia si posa.
        gsap.set(".sf-piano-zoom, .sf-scroll-velo", { opacity: 1 });
        gsap.to(".sf-ombra-zoom", {
          opacity: 1,
          duration: dur && 0.3,
          ease: POSA,
          delay: volo * 0.6,
          overwrite: true,
        });
        // Il selettore arriva con lei. Solo opacità: la posizione è del CSS.
        gsap.fromTo(
          ".sf-formato",
          { autoAlpha: 0 },
          {
            autoAlpha: 1,
            duration: dur,
            ease: POSA,
            delay: volo * 0.6,
            overwrite: true,
          },
        );
        gsap.to(overlayRef.current, {
          autoAlpha: 1,
          duration: dur * 0.5,
          ease: PASSAGGIO,
          overwrite: true,
          // Solo a dissolvenza finita: focus() su un elemento ancora
          // `visibility: hidden` non fa nulla.
          onComplete: () => chiudiRef.current?.focus({ preventScroll: true }),
        });
        gsap.fromTo(
          ".sf-detail",
          { autoAlpha: 0, y: 26 },
          {
            autoAlpha: 1,
            y: 0,
            duration: dur * 1.1,
            ease: POSA,
            stagger: dur * 0.05,
            delay: dur * 0.35,
          },
        );
      } else {
        gsap.to(".sf-ombra-zoom", { opacity: 0, duration: dur && 0.12, ease: POSA, overwrite: true });
        gsap.to(overlayRef.current, {
          autoAlpha: 0,
          duration: dur * 0.4,
          ease: PASSAGGIO,
          overwrite: true,
        });
        origine.current?.focus({ preventScroll: true });
      }
    },
    { dependencies: [zoomed] },
  );

  // Titoli spezzati in parole (SplitHeading) dentro l'overlay: tween a parte,
  // non tocca né sostituisce la timeline del Flip qui sopra — si affianca
  // agli stessi elementi .sf-detail con la stessa dipendenza [zoomed].
  useGSAP(
    () => {
      if (!zoomed) return;
      const dur = riduciMovimento() ? 0 : 0.62;
      // fromTo: riaprendo in fretta, un from prenderebbe come arrivo parole a metà.
      gsap.fromTo(".sf-detail .split-word", { yPercent: DISCESA_PAROLA, autoAlpha: 0 }, {
        yPercent: 0,
        autoAlpha: 1,
        overwrite: true,
        duration: dur * 1.1,
        ease: POSA,
        stagger: 0.025,
        delay: dur * 0.35,
      });
    },
    { dependencies: [zoomed] },
  );

  // Crossfade al cambio formato (Renana / Magnum), vedi cambiaFormato
  useGSAP(
    () => {
      const copia = uscente.current;
      if (!copia) return;
      uscente.current = null;
      formatoTween.current = gsap
        .timeline({
          defaults: { duration: 0.35, ease: PASSAGGIO },
          onComplete: () => copia.remove(),
        })
        .fromTo(bottleRef.current, { opacity: 0 }, { opacity: 1 }, 0)
        .to(copia, { opacity: 0 }, 0);
    },
    { dependencies: [format] },
  );

  // L'alone dietro la bottiglia pulsa piano. Creato una sola volta; toggleZoom
  // lo mette in pausa prima del Flip e lo fa ripartire a chiusura completata.
  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        glowTween.current = gsap.to(".sf-glow", {
          scale: 1.12,
          opacity: 0.85,
          duration: 3.6,
          ease: "sine.inOut",
          yoyo: true,
          repeat: -1,
          paused: true,
        });
        // Solo con l'alone in vista: un loop infinito terrebbe occupato ogni
        // frame della pagina, anche a sezioni di distanza.
        const osservatore = new IntersectionObserver((voci) => {
          // L'ultima: a thread occupato se ne accumulano più d'una.
          aloneInVista.current = voci[voci.length - 1].isIntersecting;
          pulsa();
        });
        osservatore.observe(sectionRef.current.querySelector(".sf-glow"));
        return () => osservatore.disconnect();
      });
    },
    { scope: sectionRef },
  );

  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && zoomed && toggleZoom(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [zoomed]);

  // Scalda in cache entrambe le bottiglie nei tempi morti, così il cambio
  // formato (e lo zoom) non mostra mai un'immagine ancora da scaricare.
  useEffect(() => {
    const idle = window.requestIdleCallback ?? ((cb) => setTimeout(cb, 2500));
    const cancella = window.cancelIdleCallback ?? clearTimeout;
    const id = idle(() => {
      sanFlorian.formats.forEach((f) => {
        const img = new Image();
        img.src = f.image;
      });
    });
    return () => cancella(id);
  }, []);

  // Il nuovo blocco "La storia" in fondo all'overlay non allunga il body
  // (l'overlay è fixed inset-0 con scroll interno suo), ma un refresh al
  // montaggio non guasta: effetto isolato, non tocca le timeline sopra.
  useEffect(() => {
    ScrollTrigger.refresh();
  }, []);

  return (
    <section
      id={sanFlorian.id}
      ref={sectionRef}
      data-nav-theme="dark"
      className="relative overflow-hidden bg-antracite py-[clamp(5rem,12vw,9rem)]"
    >
      {/* Sfondo tenuto molto basso: qui il soggetto è la bottiglia, la foto è
          solo la stanza attorno. Il velo è pieno sulla colonna di testo e
          resta comunque scuro dietro l'alone, che deve continuare a leggersi
          come l'unica sorgente di luce della sezione. */}
      <SfondoSezione src={sanFlorian.background.src} opacita={1}>
        <div className="absolute inset-0 bg-gradient-to-b from-antracite via-antracite/70 to-antracite" />
        <div className="absolute inset-0 bg-antracite/40 lg:bg-gradient-to-r lg:from-antracite lg:via-antracite/70 lg:to-antracite/45" />
      </SfondoSezione>

      <div className="relative mx-auto grid max-w-7xl grid-cols-1 items-center gap-16 px-7 sm:px-8 lg:grid-cols-2">
        <div>
          <p data-reveal className="eyebrow text-tortora">
            {sanFlorian.eyebrow}
          </p>
          <SplitHeading
            as="h2"
            data-reveal-words
            className="mt-5 font-display text-[clamp(2.4rem,5.5vw,4.2rem)] leading-[1.05] text-offwhite"
          >
            {sanFlorian.title}
          </SplitHeading>
          <p
            data-reveal
            className="mt-3 font-sans text-[0.8rem] font-light uppercase tracking-[0.35em] text-sabbia"
          >
            {sanFlorian.denominazione}
          </p>
          <p
            data-reveal
            className="mt-7 max-w-prose font-prose text-[clamp(1.05rem,1.55vw,1.32rem)] leading-relaxed text-offwhite/70 max-md:pr-4"
          >
            {sanFlorian.intro}
          </p>
          <div data-reveal className="mt-10">
            <Cta
              as="button"
              type="button"
              ref={ctaRef}
              onClick={apri}
              className="btn-light"
            >
              {sanFlorian.cta}
            </Cta>
          </div>
        </div>

        {/* L'altezza minima è quella della bottiglia: durante lo zoom questa esce
            dal flusso, e senza il piano d'appoggio salterebbe verso l'alto. */}
        <div className="relative flex min-h-[52vh] items-center justify-center lg:min-h-[66vh]">
          {/* Alone di luce dietro la bottiglia: gradiente radiale caldo
              (sabbia → tortora → trasparente) che sfuma da sé, senza filtri
              blur — più economico da comporre mentre il pulse lo scala. */}
          <div
            className="sf-glow absolute h-[58vh] w-[58vh] max-w-full rounded-full bg-[radial-gradient(closest-side,rgba(201,180,164,0.22),rgba(164,138,123,0.09)_55%,transparent_78%)]"
            aria-hidden="true"
          />
          <span
            className="absolute right-0 hidden font-sans text-[0.68rem] font-light uppercase tracking-[0.5em] text-offwhite/25 [writing-mode:vertical-rl] lg:block"
            aria-hidden="true"
          >
            San Florian · {sanFlorian.denominazione}
          </span>
          {/* Mezza bottiglia sotto il centro, cioè alla sua base. */}
          <PianoAppoggio
            className="absolute inset-x-0 translate-y-[calc(var(--h)/2)] [--h:52vh] lg:[--h:66vh]"
            ombra="sf-ombra"
            format={format}
          />
          <img
            ref={bottleRef}
            src={format.image}
            alt={sanFlorian.immagine(format)}
            width={format.width}
            height={format.height}
            decoding="async"
            onClick={zoomed ? undefined : apri}
            // apre l'anello del cursore, come sui pulsanti
            data-cursore={zoomed ? undefined : ""}
            className={`sf-bottle relative z-10 h-[52vh] w-auto object-contain lg:h-[66vh] ${
              zoomed ? "bottle-zoom" : "cursor-pointer"
            }`}
          />
        </div>
      </div>

      {/* Overlay dettaglio: sempre montato, mostrato via GSAP per un fade pulito.
          data-lenis-prevent: ha un proprio scroll interno nativo (overflow-y-auto);
          senza questo attributo Lenis (montato globalmente) intercetterebbe la
          rotellina e scrollerebbe la pagina sotto invece del dialog. Non tocca
          né la logica né le timeline del Flip qui sopra: è solo un attributo. */}
      <div
        ref={overlayRef}
        role="dialog"
        aria-modal={zoomed}
        aria-label={sanFlorian.dialogo}
        data-lenis-prevent
        className="invisible fixed inset-0 z-[60] overflow-y-auto bg-[#181816] opacity-0"
        style={{ pointerEvents: zoomed ? "auto" : "none" }}
        onScroll={onOverlayScroll}
      >
        <button
          ref={chiudiRef}
          type="button"
          onClick={() => toggleZoom(false)}
          aria-label={sanFlorian.chiudi}
          className="fixed right-5 top-5 z-[80] rounded-full border border-offwhite/25 p-3 text-offwhite/80 transition-colors hover:border-offwhite hover:text-offwhite sm:right-8 sm:top-6"
        >
          <X className="h-5 w-5" />
        </button>

        {/* Lo stesso piano, sotto la bottiglia ingrandita. Altezza e posizione
            seguono .bottle-zoom in index.css (top + height = la base). -z-10:
            sopra il fondo dell'overlay, sotto le note che scorrono. */}
        <PianoAppoggio
          className="sf-piano-zoom fixed inset-x-0 top-[48svh] -z-10 [--h:43svh] lg:left-auto lg:right-0 lg:top-[86svh] lg:w-[40vw] lg:[--h:76svh]"
          ombra="sf-ombra-zoom opacity-0"
          format={format}
        />

        <SceltaFormato format={format} onScegli={cambiaFormato} />

        <div className="mx-auto min-h-full max-w-7xl px-7 pb-20 pt-[61svh] sm:px-8 lg:flex lg:items-center lg:py-24 lg:pr-[42vw] lg:pt-24">
          <div className="max-w-xl">
            <p className="sf-detail eyebrow text-tortora">
              {sanFlorian.eyebrow}
            </p>
            <SplitHeading
              as="h3"
              className="sf-detail mt-5 font-display text-[clamp(2.2rem,5vw,3.8rem)] leading-[1.05] text-offwhite"
            >
              {sanFlorian.title}
            </SplitHeading>
            <p className="sf-detail mt-3 font-sans text-[0.8rem] font-light uppercase tracking-[0.35em] text-sabbia">
              {sanFlorian.denominazione}
            </p>

            <h4 className="sf-detail eyebrow mt-10 text-offwhite/50">
              {sanFlorian.degustazione.titolo}
            </h4>
            <p className="sf-detail mt-4 font-prose text-[1.1rem] leading-relaxed md:text-[1.2rem] text-offwhite/75">
              {sanFlorian.degustazione.testo}
            </p>

            <dl className="sf-detail mt-10 grid grid-cols-2 gap-x-8 gap-y-5 border-t border-offwhite/10 pt-8">
              {sanFlorian.scheda.map((row) => (
                <div key={row.label}>
                  <dt className="eyebrow text-tortora">{row.label}</dt>
                  <dd className="mt-1.5 font-prose text-[1.02rem] md:text-[1.1rem] text-offwhite/80">
                    {row.value}
                  </dd>
                </div>
              ))}
            </dl>

            {/* Richiesta d'acquisto: non si vende online, si concorda per
                e-mail — il mailto arriva già compilato col formato scelto
                nel selettore sotto la bottiglia. */}
            <div className="sf-detail mt-10">
              <Cta href={mailtoAcquisto} className="btn-light">
                {sanFlorian.acquisto.etichetta}
              </Cta>
            </div>
          </div>
        </div>

        {/* Indicatore di scroll verso la storia del vino: stessa struttura
            dell'indicatore della Hero (testo + linea verticale pulsante), ma
            ancorato FISSO al fondo del viewport, non in-flow: in-flow finiva
            sotto la piega (su desktop il primo blocco è alto min-h-full) e
            nella schermata iniziale non si vedeva mai. Sfuma con lo scroll
            dell'overlay (onOverlayScroll), come la bottiglia su mobile. Il
            wrapper è pointer-events-none per non coprire i contenuti sotto;
            lg:pr-[42vw] lo centra sulla colonna di testo, non sul viewport
            (a destra c'è la bottiglia). */}
        <div className="pointer-events-none fixed inset-x-0 bottom-0 z-[70] lg:pr-[42vw]">
          {/* Velo sotto l'indicatore: sfoca e copre le note che ci passano
              dietro, poi se ne va con lui, così leggendo non resta niente
              davanti al testo. Su desktop si ferma prima del piano della
              bottiglia (gli ultimi 40vw), o ne coprirebbe il riflesso. */}
          <div
            className="sf-scroll-velo absolute inset-x-0 -top-14 bottom-0 -z-10 bg-[#181816]/90 backdrop-blur-md [mask-image:linear-gradient(to_top,black_60%,transparent)] lg:right-[40vw]"
            aria-hidden="true"
          />
          <a
            href="#san-florian-storia"
            onClick={vaiAllaStoria}
            className="sf-detail sf-scroll-hint pointer-events-auto mx-auto flex w-fit flex-col items-center gap-3 pb-2 pt-2 text-offwhite/85 transition-colors hover:text-offwhite"
          >
            <span className="pl-[0.3em] text-[0.7rem] uppercase tracking-[0.3em]">
              {sanFlorian.storia.hint}
            </span>
            <span
              className="block h-10 w-px animate-pulse bg-current"
              aria-hidden="true"
            />
          </a>
        </div>

        {/* La storia: stesso contenitore e stessa colonna (max-w-xl, bordo
            sinistro) del blocco di degustazione sopra, così i due testi sono
            incolonnati identici — il lg:pr-[42vw] sta DENTRO il max-w-7xl
            come sopra, non fuori, o il centraggio mx-auto slitta a sinistra;
            i paragrafi in più sono giustificati. */}
        <div
          id="san-florian-storia"
          ref={storiaRef}
          tabIndex={-1}
          className="mx-auto outline-none max-w-7xl px-7 pb-24 pt-10 sm:px-8 lg:pr-[42vw]"
        >
          <div className="max-w-xl">
            <SplitHeading
              as="h2"
              className="sf-detail font-display text-[clamp(1.8rem,4vw,2.6rem)] leading-[1.1] text-offwhite"
            >
              {sanFlorian.storia.titolo}
            </SplitHeading>
            <div className="sf-detail mt-8 space-y-5">
              {sanFlorian.storia.paragrafi.map((testo) => (
                <p
                  key={testo}
                  className="hyphens-auto text-justify font-prose text-[1.05rem] leading-relaxed md:text-[1.14rem] text-offwhite/70"
                >
                  {testo}
                </p>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
