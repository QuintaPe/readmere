import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { fetchApi } from "@/lib/api";
import { invalidateBooks } from "@/hooks/useCollections";
import { bumpStudyToday } from "@/lib/streak";
import { getEpubFromCache, saveEpubToCache } from "../lib/epub-cache";
import { isForeignPosition, spineStep } from "../lib/position-sync";
import { buildThemeObj, injectAppFonts, loadSettings } from "../lib/reader-theme";
import type { Chapter } from "@/types/reader";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

export interface EpubBookMeta {
  title: string;
  language: string;
  filePath: string;
  currentCfi: string | null;
  coverPath: string | null;
}

/**
 * Puntos de enganche para lo que NO es responsabilidad de este hook
 * (resaltados, popups, toolbar): el componente los implementa y el hook los
 * invoca en el momento adecuado. Se leen a través de un ref, así que pueden
 * cerrar sobre estado del componente sin re-montar el libro.
 */
export interface EpubBookEvents {
  /** Cada documento de capítulo recién renderizado (antes de mostrarse):
   * resaltados y listeners de click/selección del componente. */
  onContentDocument(doc: Document, win: Window): void;
  /** Cada "rendered" de epub.js (cambio de capítulo / reflow). */
  onRendered(): void;
  /** Tras cada relocated, con el índice del capítulo actual en el TOC plano. */
  onRelocated(chapterIdx: number): void;
}

/** Progreso que muestra el pie del lector. */
export interface ReadingStats {
  /** 0–1 del libro entero. */
  bookProgress: number;
  /** Minutos estimados para acabar el capítulo; null hasta tener datos. */
  chapterMinutesLeft: number | null;
}

// Cada "location" de epub.js equivale a ~1600 caracteres (generate(1600)).
const CHARS_PER_LOCATION = 1600;
// Ritmo de lectura medio en un idioma que se está aprendiendo (~200
// palabras/min ≈ 1100 caracteres/min). Solo para una estimación orientativa.
const CHARS_PER_MINUTE = 1100;


/** Otra sesión (otro dispositivo o pestaña) guardó una posición distinta. */
export interface PositionConflict {
  cfi: string;
  progress: number;
}

interface UseEpubBookOptions {
  bookId: string | undefined;
  userId: string;
  viewerRef: React.RefObject<HTMLDivElement | null>;
  events: EpubBookEvents;
}

/**
 * Ciclo de vida completo del EPUB: metadata del libro, descarga con caché en
 * IndexedDB, montaje de epub.js, TOC aplanado, guardado de progreso con
 * debounce, detección de capítulo, precarga del siguiente y limpieza
 * (incluye sumar los minutos de lectura al salir).
 */
export function useEpubBook({ bookId, userId, viewerRef, events }: UseEpubBookOptions) {
  const [bookMeta, setBookMeta] = useState<EpubBookMeta | null>(null);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [chapters, setChapters] = useState<Chapter[]>([]);
  const [currentChapter, setCurrentChapter] = useState("");
  const [currentChapterIdx, setCurrentChapterIdx] = useState(0);

  const renditionRef = useRef<Any>(null);
  const bookRef = useRef<Any>(null);
  // Copias en ref de chapters/currentChapterIdx para callbacks y rAF loops
  // que no deben re-crearse en cada render. El hook las mantiene en sincronía.
  const chaptersRef = useRef<Chapter[]>([]);
  const currentChapterIdxRef = useRef(0);
  const bookLanguageRef = useRef("en");
  const currentCfiRef = useRef("");
  const currentExcerptRef = useRef("");

  const saveProgressTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // ── Sincronización de la posición entre dispositivos ──────────────────
  // `ownCfis` son las posiciones que esta sesión cargó o intentó guardar.
  // Si al ir a guardar el servidor tiene una que NO está ahí, la escribió
  // otra sesión (otro dispositivo o pestaña): en vez de pisarla (ganaba el
  // último en escribir y se perdía la lectura del otro dispositivo)
  // pausamos el guardado y preguntamos. Se compara la posición y no la hora
  // porque cada dispositivo pone la hora con su propio reloj; y es un
  // conjunto (no "la última") para no confundir con otra sesión un guardado
  // nuestro que aún estaba en vuelo.
  const syncRef = useRef({
    ownCfis: new Set<string>(),
    paused: false,
    lastProgress: 0,
    pending: null as null | { cfi: string; progress: number },
  });
  const [conflict, setConflict] = useState<PositionConflict | null>(null);
  const [readingStats, setReadingStats] = useState<ReadingStats | null>(null);
  const saveRef = useRef<(cfi: string, progress: number) => Promise<void>>(
    async () => {},
  );
  const checkRemoteRef = useRef<() => Promise<void>>(async () => {});
  const lastPreloadedSpineIdx = useRef(-1);

  // Callbacks siempre frescos sin que el efecto de montaje dependa de ellos.
  const eventsRef = useRef(events);
  useLayoutEffect(() => {
    eventsRef.current = events;
  });

  // Scrollbars finas y sin overflow horizontal para los nodos que epub.js
  // crea fuera del alcance de nuestro CSS de Tailwind.
  useEffect(() => {
    const style = document.createElement("style");
    style.id = "epub-overflow-fix";
    style.textContent = `
      .epub-container, .epub-view, .epub-view iframe { overflow-x: hidden !important; max-width: 100% !important; }
      .epub-container::-webkit-scrollbar { width: 6px !important; }
      .epub-container::-webkit-scrollbar-track { background: transparent !important; }
      .epub-container::-webkit-scrollbar-thumb { background: rgba(128,128,128,0.4) !important; border-radius: 999px !important; }
      .epub-container::-webkit-scrollbar-thumb:hover { background: rgba(128,128,128,0.7) !important; }
    `;
    document.head.appendChild(style);
    return () => { document.head.removeChild(style); };
  }, []);

  useEffect(() => {
    let cancelled = false;
    const container = viewerRef.current;
    if (!container || !bookId) return;
    // Reloj de lectura por libro: se reinicia si se navega a otro bookId
    // (antes era un estado fijado en el primer montaje y el segundo libro
    // heredaba el tiempo del primero).
    const startedAt = Date.now();

    (async () => {
      const book = await fetchApi(`/books/${bookId}`).catch(() => null);
      if (!book) {
        setError("Libro no encontrado");
        toast.error("Libro no encontrado");
        return;
      }
      if (cancelled) return;
      setBookMeta({
        title: book.title,
        language: book.language || "en",
        filePath: book.filePath,
        currentCfi: book.currentCfi ?? null,
        coverPath: book.coverPath ?? null,
      });
      bookLanguageRef.current = book.language || "en";
      syncRef.current = {
        ownCfis: new Set(book.currentCfi ? [book.currentCfi] : []),
        paused: false,
        lastProgress: Number(book.progress) || 0,
        pending: null,
      };

      /** Lee la posición del servidor; si otra sesión la cambió, avisa. */
      const detectConflict = async (localCfi: string): Promise<boolean> => {
        const sync = syncRef.current;
        let remote: { currentCfi?: string | null; progress?: number } | null;
        try {
          remote = await fetchApi(`/books/${bookId}`);
        } catch {
          return false; // sin red: no bloqueamos el guardado
        }
        const remoteCfi = remote?.currentCfi;
        const remoteProgress = Number(remote?.progress) || 0;
        const foreign = isForeignPosition({
          remoteCfi,
          remoteProgress,
          ownCfis: sync.ownCfis,
          localCfi,
          localProgress: sync.lastProgress,
        });
        // Otra sesión en la misma página: se da por buena sin avisar.
        if (!foreign && remoteCfi) sync.ownCfis.add(remoteCfi);
        if (foreign && remoteCfi) {
          sync.paused = true;
          if (!cancelled) {
            setConflict({ cfi: remoteCfi, progress: remoteProgress });
          }
          return true;
        }
        return false;
      };

      setReadingStats({
        bookProgress: Number(book.progress) || 0,
        chapterMinutesLeft: null,
      });

      checkRemoteRef.current = async () => {
        const sync = syncRef.current;
        if (sync.paused || cancelled) return;
        await detectConflict(currentCfiRef.current);
      };

      saveRef.current = async (cfi: string, progress: number) => {
        const sync = syncRef.current;
        sync.pending = null;
        if (sync.paused) return;
        if (await detectConflict(cfi)) return;
        sync.ownCfis.add(cfi);
        await fetchApi(`/books/${bookId}`, {
          method: "PUT",
          body: JSON.stringify({ currentCfi: cfi, progress, lastOpenedAt: new Date().toISOString() }),
        });
        // La Biblioteca cachea la lista: refrescarla para que muestre el
        // progreso y la fecha de apertura recién guardados.
        invalidateBooks();
      };

      let buf = await getEpubFromCache(bookId);
      if (!buf || buf.byteLength === 0) {
        // URL firmada si el bucket es privado; la pública si no
        const { resolveEpubUrl } = await import("@/lib/supabase");
        const resp = await fetch(await resolveEpubUrl(book.filePath));
        if (!resp.ok) {
          setError("No se pudo cargar el archivo");
          toast.error("No se pudo cargar el archivo");
          return;
        }
        buf = await resp.arrayBuffer();
        await saveEpubToCache(bookId, buf.slice(0));
      }
      if (cancelled) return;

      const ePubModule = await import("epubjs");
      const ePub = (ePubModule as Any).default;
      const epubBook: Any = ePub(buf);
      bookRef.current = epubBook;

      const nav = await epubBook.loaded.navigation;
      await epubBook.loaded.spine;
      const flat: Chapter[] = [];
      const walk = (items: Any[], depth: number) => {
        for (const it of items || []) {
          const href: string = it.href || "";
          const base = href.split("#")[0];
          let spineIndex = -1;
          try {
            const sec = epubBook.spine.get(base);
            if (sec && typeof sec.index === "number") spineIndex = sec.index;
          } catch { /* noop */ }
          flat.push({ label: (it.label || "").trim() || "Capítulo", href, depth, spineIndex });
          if (it.subitems?.length) walk(it.subitems, depth + 1);
        }
      };
      walk(nav?.toc || [], 0);
      setChapters(flat);
      chaptersRef.current = flat;

      const cw = container.clientWidth || 800;
      const ch = container.clientHeight || 600;

      const rendition: Any = epubBook.renderTo(container, {
        width: cw,
        height: ch,
        spread: "none",
        flow: "scrolled",
        // En iOS/iPadOS, un iframe con sandbox sin `allow-scripts`
        // (allowScriptedContent:false) NO despacha eventos táctiles/ratón/
        // selección a JS, así que el swipe de capítulo y la traducción al
        // seleccionar no funcionaban. Habilitar el scripting del iframe
        // restaura esos eventos. Los EPUBs son de confianza (los añade el
        // propio usuario).
        allowScriptedContent: true,
      });
      renditionRef.current = rendition;

      const s = loadSettings();
      rendition.themes.register("custom", buildThemeObj(s));
      rendition.themes.select("custom");
      rendition.themes.fontSize(`${s.fontSize}%`);

      // Un solo content hook: estilo base del documento + delegación al
      // componente (resaltados, clicks, selección, toolbar...).
      rendition.hooks.content.register((contents: Any) => {
        try {
          const doc: Document = contents.document;
          const fix = doc.createElement("style");
          fix.textContent = `
            /* Solo <html> se limita al ancho del iframe: el ancho de línea del
               <body> lo fija el tema (buildThemeObj) para que el texto no se
               estire a toda la pantalla en monitores anchos. */
            html { max-width: 100% !important; }
            html, body { overflow-x: hidden !important; scrollbar-width: thin; scrollbar-color: rgba(128,128,128,0.4) transparent; }
            html::-webkit-scrollbar, body::-webkit-scrollbar { width: 6px !important; }
            html::-webkit-scrollbar-track, body::-webkit-scrollbar-track { background: transparent !important; }
            html::-webkit-scrollbar-thumb, body::-webkit-scrollbar-thumb { background: rgba(128,128,128,0.4) !important; border-radius: 999px !important; }
            html::-webkit-scrollbar-thumb:hover, body::-webkit-scrollbar-thumb:hover { background: rgba(128,128,128,0.7) !important; }
            mark.lc-saved, mark.lc-bm-phrase { cursor: pointer !important; }
          `;
          doc.head.appendChild(fix);
          injectAppFonts(doc);
          eventsRef.current.onContentDocument(doc, contents.window);
        } catch { /* noop */ }
      });

      let roTimer: ReturnType<typeof setTimeout> | undefined;
      const ro = new ResizeObserver(() => {
        clearTimeout(roTimer);
        // Debounce: reflow once the container stops changing size, not on every
        // intermediate frame of the sidebar animation.
        roTimer = setTimeout(() => {
          const w = container.clientWidth;
          const h = container.clientHeight;
          if (w > 0 && h > 0) {
            container.querySelectorAll<HTMLElement>(".epub-container, .epub-view, iframe").forEach((node) => {
              node.style.width = `${w}px`;
              if (node.tagName === "IFRAME") node.style.maxWidth = `${w}px`;
            });
            try { rendition.resize(w, h); } catch { /* noop */ }
          }
        }, 160);
      });
      ro.observe(container);
      (rendition as Any)._ro = ro;

      // epub.js sólo rellena `location.start.percentage` si el índice de
      // "locations" del libro está generado. Sin esto el porcentaje de
      // progreso es siempre 0. Solo cuando la generación TERMINA el
      // porcentaje es fiable: mientras corre, `locations.length()` ya es > 0
      // pero con un índice a medias que da porcentajes falsos (a menudo 0).
      //
      // Generarlo cuesta (~1 min en un libro de 1000 páginas), así que se
      // guarda en el dispositivo: desde la segunda apertura el progreso y el
      // tiempo del capítulo son correctos al instante. La clave incluye el
      // tamaño del archivo para invalidarla si el EPUB cambia.
      let locationsReady = false;
      const locationsKey = `epub-locations:v1:${bookId}:${buf.byteLength}:${CHARS_PER_LOCATION}`;
      try {
        const cached = localStorage.getItem(locationsKey);
        if (cached) {
          epubBook.locations.load(cached);
          locationsReady = epubBook.locations.length() > 0;
        }
      } catch { /* caché corrupta o sin localStorage: se regenera */ }

      /** Minutos para acabar el capítulo de `cfi`, con las locations listas. */
      const chapterMinutesLeft = (cfi: string): number | null => {
        try {
          const locs: string[] = epubBook.locations._locations ?? [];
          const step = spineStep(cfi);
          if (!step || locs.length === 0) return null;
          let i = epubBook.locations.locationFromCfi(cfi);
          if (typeof i !== "number" || i < 0) return null;
          let left = 0;
          while (i + 1 < locs.length && spineStep(locs[i + 1]) === step) {
            left++;
            i++;
          }
          return Math.max(1, Math.round((left * CHARS_PER_LOCATION) / CHARS_PER_MINUTE));
        } catch {
          return null;
        }
      };

      // Con las locations ya cargadas, el primer "relocated" usa el
      // porcentaje real; por eso se muestra el libro después de cargarlas.
      rendition.display(book.currentCfi || undefined);

      // Sin caché: generarlas en segundo plano (no bloquea el render). Al
      // terminar se guardan y se reguarda el progreso con el porcentaje real.
      if (!locationsReady) {
        epubBook.locations
          .generate(CHARS_PER_LOCATION)
          .then(() => {
            if (cancelled) return;
            locationsReady = true;
            try {
              localStorage.setItem(locationsKey, epubBook.locations.save());
            } catch { /* sin espacio: se regenerará la próxima vez */ }
            const cfi = currentCfiRef.current;
            if (!cfi) return;
            try {
              const sync = syncRef.current;
              const progress =
                epubBook.locations.percentageFromCfi(cfi) ?? sync.lastProgress;
              sync.lastProgress = progress;
              setReadingStats({ bookProgress: progress, chapterMinutesLeft: chapterMinutesLeft(cfi) });
              if (saveProgressTimer.current) clearTimeout(saveProgressTimer.current);
              saveRef.current(cfi, progress).catch(() => { });
            } catch { /* noop */ }
          })
          .catch(() => { });
      }

      rendition.on("rendered", () => {
        const el = container.querySelector(".epub-container") as HTMLElement | null;
        if (el) {
          el.style.scrollbarWidth = "thin";
          el.style.scrollbarColor = "rgba(128,128,128,0.4) transparent";
        }
        eventsRef.current.onRendered();
      });

      rendition.on("relocated", async (location: Any) => {
        const cfi = location?.start?.cfi;
        if (!cfi) return;
        currentCfiRef.current = cfi;
        // Porcentaje real solo con las locations completas. Antes de eso el
        // valor nativo vale 0 y guardarlo borraba el progreso cuando se salía
        // del libro pronto (en libros grandes la generación tarda): se
        // conserva el último progreso conocido.
        const sync = syncRef.current;
        let progress = sync.lastProgress;
        if (locationsReady) {
          try {
            progress = epubBook.locations.percentageFromCfi(cfi) ?? progress;
            sync.lastProgress = progress;
          } catch { /* noop */ }
          setReadingStats({ bookProgress: progress, chapterMinutesLeft: chapterMinutesLeft(cfi) });
        }
        try {
          const views = rendition.manager?.views?._views || [];
          if (views[0]) {
            const doc: Document = views[0]?.document || views[0]?.contents?.document;
            if (doc)
              currentExcerptRef.current = (doc.body.innerText || "").slice(0, 120).replace(/\s+/g, " ").trim();
          }
        } catch { /* noop */ }
        if (saveProgressTimer.current) clearTimeout(saveProgressTimer.current);
        // Guardado con debounce; `pending` permite volcarlo al instante si se
        // sale del lector o la app pasa a segundo plano antes de 1,5 s.
        sync.pending = { cfi, progress };
        saveProgressTimer.current = setTimeout(() => {
          saveRef.current(cfi, progress).catch(() => { });
        }, 1500);

        const idx = location?.start?.index ?? 0;
        let bestIdx = -1;
        let best: Chapter | null = null;
        for (let i = 0; i < flat.length; i++) {
          const entry = flat[i];
          if (entry.spineIndex >= 0 && entry.spineIndex <= idx) {
            if (!best || entry.spineIndex >= best.spineIndex) { best = entry; bestIdx = i; }
          }
        }
        if (best) {
          setCurrentChapter(best.label);
          setCurrentChapterIdx(bestIdx);
          currentChapterIdxRef.current = bestIdx;
        } else if (flat[0]) {
          setCurrentChapter(flat[0].label);
          setCurrentChapterIdx(0);
          currentChapterIdxRef.current = 0;
        }

        eventsRef.current.onRelocated(bestIdx >= 0 ? bestIdx : 0);

        if (idx !== lastPreloadedSpineIdx.current) {
          lastPreloadedSpineIdx.current = idx;
          try {
            const nextItem = epubBook.spine.get(idx + 1);
            if (nextItem && !nextItem.loaded) {
              nextItem.load(epubBook.load.bind(epubBook)).catch(() => { });
            }
          } catch { /* noop */ }
        }
      });

      setReady(true);
    })();

    return () => {
      cancelled = true;
      if (saveProgressTimer.current) clearTimeout(saveProgressTimer.current);
      // Al salir del libro, guardar ya la última posición (antes se perdía
      // si se salía antes de que venciera el debounce).
      const pending = syncRef.current.pending;
      if (pending) saveRef.current(pending.cfi, pending.progress).catch(() => { });
      const minutes = Math.max(1, Math.round((Date.now() - startedAt) / 60000));
      bumpStudyToday({ readingMinutes: minutes }).catch(() => { });
      const r = renditionRef.current as Any;
      try { r?._ro?.disconnect(); } catch { /* noop */ }
      try { bookRef.current?.destroy(); } catch { /* noop */ }
    };
    // viewerRef y events se leen vía ref; solo el libro (y el usuario del
    // cleanup) deben re-montar el EPUB.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bookId, userId]);

  // Al volver a la pestaña/app: comprobar si otro dispositivo avanzó (para
  // avisar ANTES de seguir leyendo aquí). Al irse a segundo plano (cambiar
  // de app en el móvil, bloquear la pantalla): guardar ya la posición.
  useEffect(() => {
    const onVisibility = () => {
      if (document.visibilityState === "visible") {
        void checkRemoteRef.current();
        return;
      }
      const pending = syncRef.current.pending;
      if (pending) {
        if (saveProgressTimer.current) clearTimeout(saveProgressTimer.current);
        saveRef.current(pending.cfi, pending.progress).catch(() => { });
      }
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, []);

  /**
   * Resuelve un conflicto de posición:
   * - "remote": ir a donde se quedó la otra sesión.
   * - "local": quedarse aquí; esta posición pasa a ser la buena.
   */
  function resolveConflict(choice: "remote" | "local") {
    const sync = syncRef.current;
    const c = conflict;
    if (!c) return;
    setConflict(null);
    // En ambos casos, la posición remota pasa a ser "conocida": ya no es
    // un cambio inesperado.
    sync.ownCfis.add(c.cfi);
    sync.paused = false;
    if (choice === "remote") {
      sync.lastProgress = c.progress;
      renditionRef.current?.display(c.cfi);
    } else {
      const cfi = currentCfiRef.current;
      if (cfi) saveRef.current(cfi, sync.lastProgress).catch(() => { });
    }
  }

  return {
    readingStats,
    conflict,
    resolveConflict,
    bookMeta,
    ready,
    error,
    chapters,
    currentChapter,
    currentChapterIdx,
    renditionRef,
    bookRef,
    chaptersRef,
    currentChapterIdxRef,
    bookLanguageRef,
    currentCfiRef,
    currentExcerptRef,
  };
}
