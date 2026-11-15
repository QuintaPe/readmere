import { useState } from "react";
import { cn } from "@/lib/utils";

interface BookCoverProps {
  title: string;
  author?: string | null;
  src?: string | null;
  /** Nombre de view-transition para que la portada "vuele" al lector. */
  transitionName?: string;
  className?: string;
}

// Papeles de reserva para libros sin portada: tonos apagados de encuadernación.
const CLOTHS = [
  "oklch(0.42 0.07 265)",
  "oklch(0.40 0.06 150)",
  "oklch(0.42 0.08 30)",
  "oklch(0.45 0.07 75)",
  "oklch(0.38 0.05 320)",
  "oklch(0.36 0.03 220)",
];

function clothFor(title: string) {
  let h = 0;
  for (let i = 0; i < title.length; i++) h = (h * 31 + title.charCodeAt(i)) | 0;
  return CLOTHS[Math.abs(h) % CLOTHS.length];
}

/**
 * Portada con cuerpo de libro: proporción 2:3, lomo marcado por una sombra
 * interior y canto inferior. Si no hay imagen (o falla), compone una
 * cubierta de tela con el título en Fraunces.
 */
export function BookCover({
  title,
  author,
  src,
  transitionName,
  className,
}: BookCoverProps) {
  const [failed, setFailed] = useState(false);
  const showImage = !!src && !failed;

  return (
    <div
      style={{
        viewTransitionName: transitionName,
        background: showImage ? undefined : clothFor(title),
      }}
      className={cn(
        "@container relative aspect-[2/3] w-full overflow-hidden rounded-[3px] rounded-l-[2px] bg-muted shadow-[0_1px_1px_rgb(0_0_0/0.18),0_10px_22px_-12px_rgb(0_0_0/0.55)]",
        className,
      )}
    >
      {showImage ? (
        <img
          src={src!}
          alt=""
          loading="lazy"
          className="absolute inset-0 h-full w-full object-cover"
          onError={() => setFailed(true)}
        />
      ) : (
        <div className="absolute inset-0 flex flex-col justify-between p-[9%] pl-[13%] text-[oklch(0.96_0.02_85)]">
          <span aria-hidden className="h-px w-8 bg-current opacity-50" />
          <p className="font-display text-[clamp(0.8rem,9cqw,1.35rem)] font-medium leading-[1.08] line-clamp-5">
            {title}
          </p>
          <p className="truncate text-[10px] uppercase tracking-[0.16em] opacity-70">
            {author || " "}
          </p>
        </div>
      )}
      {/* Lomo: sombra de bisagra a la izquierda y brillo fino de canto */}
      <span
        aria-hidden
        className="pointer-events-none absolute inset-y-0 left-0 w-[7%] bg-gradient-to-r from-black/30 via-black/5 to-transparent"
      />
      <span
        aria-hidden
        className="pointer-events-none absolute inset-0 rounded-[inherit] ring-1 ring-inset ring-black/10"
      />
    </div>
  );
}
