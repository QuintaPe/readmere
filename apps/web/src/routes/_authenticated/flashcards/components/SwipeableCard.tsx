import { useRef, useState, type ReactNode } from "react";
import { RotateCcw, Check } from "lucide-react";
import { useTranslation } from "@/i18n";

export type SwipeDirection = "left" | "right";

interface SwipeableCardProps {
  /** Solo con la respuesta visible y la carta valorable. */
  enabled: boolean;
  onSwipe: (dir: SwipeDirection) => void;
  children: ReactNode;
}

// Distancia a partir de la cual soltar la ficha la valora
const THRESHOLD = 96;

/**
 * Valorar deslizando la ficha, como en una baraja: derecha = "Bien",
 * izquierda = "De nuevo". Mientras se arrastra la ficha gira un poco y
 * aparece la etiqueta de la valoración con su color.
 *
 * Solo dedo o lápiz (con ratón estorbaría al seleccionar texto; ahí están
 * los botones y las teclas 1–4). Si el gesto es más vertical que horizontal
 * se cede al scroll de la página.
 */
export default function SwipeableCard({ enabled, onSwipe, children }: SwipeableCardProps) {
  const { t } = useTranslation("study");
  const [dx, setDx] = useState(0);
  const [phase, setPhase] = useState<"idle" | "drag" | "leaving">("idle");
  const start = useRef<{ x: number; y: number; decided: boolean } | null>(null);
  // La distancia actual también en una ref: al soltar con un gesto rápido el
  // estado aún no se ha re-renderizado y leerlo daría un valor viejo (el
  // deslizamiento no contaba).
  const dxRef = useRef(0);

  const reset = () => {
    start.current = null;
    dxRef.current = 0;
    setPhase("idle");
    setDx(0);
  };

  const onPointerDown = (e: React.PointerEvent) => {
    if (!enabled || e.pointerType === "mouse" || phase === "leaving") return;
    start.current = { x: e.clientX, y: e.clientY, decided: false };
  };

  const onPointerMove = (e: React.PointerEvent) => {
    const s = start.current;
    if (!s) return;
    const mx = e.clientX - s.x;
    const my = e.clientY - s.y;
    if (!s.decided) {
      if (Math.abs(mx) < 8 && Math.abs(my) < 8) return;
      // Gesto vertical: es scroll, no una valoración
      if (Math.abs(my) > Math.abs(mx)) {
        start.current = null;
        return;
      }
      s.decided = true;
      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
      setPhase("drag");
    }
    dxRef.current = mx;
    setDx(mx);
  };

  const onPointerUp = () => {
    if (!start.current?.decided) {
      start.current = null;
      return;
    }
    const finalDx = dxRef.current;
    if (Math.abs(finalDx) < THRESHOLD) return reset();
    const dir: SwipeDirection = finalDx > 0 ? "right" : "left";
    start.current = null;
    setPhase("leaving");
    setDx(dir === "right" ? window.innerWidth : -window.innerWidth);
    // Valorar al terminar de salir; la siguiente ficha entra con su animación
    setTimeout(() => {
      onSwipe(dir);
      dxRef.current = 0;
      setPhase("idle");
      setDx(0);
    }, 220);
  };

  const strength = Math.min(1, Math.abs(dx) / THRESHOLD);
  const showRight = dx > 0 && phase !== "idle";
  const showLeft = dx < 0 && phase !== "idle";

  return (
    <div
      className="relative"
      style={{
        // El eje horizontal es del gesto; el vertical sigue siendo scroll
        touchAction: enabled ? "pan-y" : undefined,
        transform: dx ? `translateX(${dx}px) rotate(${dx / 22}deg)` : undefined,
        transition:
          phase === "drag" ? "none" : "transform .22s cubic-bezier(0.22, 1, 0.36, 1)",
      }}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={reset}
    >
      {children}
      {/* Sello de la valoración, como un tampón sobre la ficha */}
      {(showRight || showLeft) && (
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 z-10 flex items-start rounded-lg p-6"
          style={{
            justifyContent: showRight ? "flex-start" : "flex-end",
            background: `color-mix(in oklch, var(${
              showRight ? "--rating-good" : "--rating-again"
            }) ${Math.round(strength * 10)}%, transparent)`,
          }}
        >
          <span
            className="flex items-center gap-1.5 rounded-md border-2 px-3 py-1 font-display text-lg font-medium"
            style={{
              opacity: strength,
              color: `var(${showRight ? "--rating-good" : "--rating-again"})`,
              borderColor: "currentColor",
              rotate: showRight ? "-8deg" : "8deg",
            }}
          >
            {showRight ? <Check className="h-4 w-4" /> : <RotateCcw className="h-4 w-4" />}
            {showRight ? t("rating.good") : t("rating.again")}
          </span>
        </div>
      )}
    </div>
  );
}
