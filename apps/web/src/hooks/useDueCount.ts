import { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import { listWordsDue } from "@/modules/words";

/**
 * Nº de repasos vencidos, para el contador de Flashcards en la barra lateral
 * y en la barra inferior del móvil. Se refresca al cambiar de página
 * (barato: la query usa el índice user_id+srs_due y suele traer poco).
 */
export function useDueCount() {
  const { pathname } = useLocation();
  const [dueCount, setDueCount] = useState(0);

  useEffect(() => {
    let alive = true;
    listWordsDue(0)
      .then((w) => {
        if (alive) setDueCount(w.length);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [pathname]);

  return dueCount;
}

/** Formato compacto para el contador: 99+ a partir de 100. */
export const formatDue = (n: number) => (n > 99 ? "99+" : String(n));
