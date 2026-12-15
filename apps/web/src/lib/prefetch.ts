import { useEffect } from "react";

// Pantallas que conviene tener descargadas antes de que el usuario las pida:
// el lector se abre desde la Biblioteca y el Inicio con una transición de
// portada, que se notaría a tirones si el fragmento aún no estuviera.
const loaders = {
  reader: () => import("@/routes/_authenticated/lector/$bookId/index"),
  flashcards: () => import("@/routes/_authenticated/flashcards/index"),
} as const;

/** Descarga en segundo plano (cuando el navegador está ocioso) esas pantallas. */
export function usePrefetch(...names: Array<keyof typeof loaders>) {
  useEffect(() => {
    const run = () => names.forEach((n) => void loaders[n]().catch(() => {}));
    if ("requestIdleCallback" in window) {
      const id = window.requestIdleCallback(run, { timeout: 3000 });
      return () => window.cancelIdleCallback(id);
    }
    const t = setTimeout(run, 1500);
    return () => clearTimeout(t);
    // Solo al montar: la lista de pantallas es fija en cada llamada.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
}
