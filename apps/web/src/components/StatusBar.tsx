import { cn } from "@/lib/utils";

export type StatusCounts = {
  new: number;
  learning: number;
  known: number;
  ignored: number;
};

export const STATUS_ORDER = ["new", "learning", "known", "ignored"] as const;

const BG: Record<keyof StatusCounts, string> = {
  new: "bg-status-new",
  learning: "bg-status-learning",
  known: "bg-status-known",
  ignored: "bg-status-ignored",
};

/** Proporción dominada: conocidas sobre las que se estudian (sin ignoradas). */
export function masteredPct(c: StatusCounts): number {
  const studied = c.new + c.learning + c.known;
  return studied ? Math.round((c.known / studied) * 100) : 0;
}

/**
 * Barra apilada con el estado de un grupo de palabras (vocabulario, mazo,
 * usuario): se lee la proporción de un vistazo. Decorativa; el número va al
 * lado en texto.
 */
export function StatusBar({
  counts,
  className,
}: {
  counts: StatusCounts;
  className?: string;
}) {
  const total = STATUS_ORDER.reduce((a, k) => a + counts[k], 0);
  return (
    <div
      aria-hidden
      className={cn("flex h-1.5 gap-[2px] overflow-hidden rounded-full bg-muted", className)}
    >
      {total > 0 &&
        STATUS_ORDER.map((k) =>
          counts[k] > 0 ? (
            <div
              key={k}
              className={BG[k]}
              style={{ width: `${(counts[k] / total) * 100}%` }}
            />
          ) : null,
        )}
    </div>
  );
}
