import { useRef, useState } from "react";
import { cn } from "@/lib/utils";

// Barra de progreso con scrubbing táctil: la pista visual es fina, pero la
// zona interactiva se amplía con padding (y margen negativo para no alterar
// el layout), de modo que en móvil se pueda dar con el dedo sin puntería.
// Arrastrar mueve la posición en vivo (con burbuja de tiempo) y el seek real
// se hace al soltar; un toque suelto sigue funcionando como clic.
// Los colores salen de las variables de `reader-ui` (debe ir dentro).

interface Props {
  /** Posición actual, 0–100. */
  pct: number;
  /** Alto visual de la pista en px. */
  trackHeight?: number;
  /** Margen táctil extra por encima y debajo de la pista, en px. */
  touchPadding?: number;
  /** Mostrar siempre el tirador (si no, sólo al pasar el ratón o arrastrar). */
  thumbAlways?: boolean;
  /** Se llama al soltar con la posición elegida, 0–1. */
  onSeekRatio: (ratio: number) => void;
  /** Texto de la burbuja mientras se arrastra (p. ej. el tiempo). */
  previewTime?: (ratio: number) => string;
}

export default function SeekBar({
  pct, trackHeight = 4, touchPadding = 14,
  thumbAlways, onSeekRatio, previewTime,
}: Props) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [dragPct, setDragPct] = useState<number | null>(null);

  const ratioFrom = (clientX: number) => {
    const el = trackRef.current;
    if (!el) return 0;
    const r = el.getBoundingClientRect();
    return Math.max(0, Math.min(1, (clientX - r.left) / r.width));
  };

  const dragging = dragPct !== null;
  const shownPct = dragPct ?? Math.max(0, Math.min(100, pct));

  return (
    <div
      className="group cursor-pointer touch-none"
      // Zona táctil generosa sin ocupar más sitio en el layout.
      style={{ padding: `${touchPadding}px 0`, margin: `-${touchPadding}px 0` }}
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        setDragPct(ratioFrom(e.clientX) * 100);
      }}
      onPointerMove={(e) => {
        if (dragging) setDragPct(ratioFrom(e.clientX) * 100);
      }}
      onPointerUp={(e) => {
        if (!dragging) return;
        onSeekRatio(ratioFrom(e.clientX));
        setDragPct(null);
      }}
      onPointerCancel={() => setDragPct(null)}
    >
      <div
        ref={trackRef}
        className="relative rounded-full bg-(--r-line)"
        style={{ height: trackHeight }}
      >
        <div
          className="absolute inset-y-0 left-0 rounded-full bg-(--r-accent)"
          style={{ width: `${shownPct}%` }}
        />
        <div
          className={cn(
            "pointer-events-none absolute top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-(--r-ink)",
            "shadow-[0_1px_3px_rgb(0_0_0/0.35)] transition-[width,height,opacity]",
            dragging ? "size-[15px]" : "size-3",
            !(thumbAlways || dragging) && "opacity-0 group-hover:opacity-100",
          )}
          style={{ left: `${shownPct}%` }}
        />
        {dragging && previewTime && (
          <div
            className="reader-float pointer-events-none absolute bottom-[calc(100%+14px)] -translate-x-1/2 whitespace-nowrap rounded-md px-2 py-[3px] text-micro font-semibold figures"
            style={{ left: `${shownPct}%` }}
          >
            {previewTime(shownPct / 100)}
          </div>
        )}
      </div>
    </div>
  );
}
