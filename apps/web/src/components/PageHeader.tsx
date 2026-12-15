import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

interface PageHeaderProps {
  /** Etiqueta en versalitas sobre el título (sección, fecha…). */
  eyebrow?: ReactNode;
  title: ReactNode;
  subtitle?: ReactNode;
  /** Botones a la derecha del título. */
  actions?: ReactNode;
  className?: string;
}

/**
 * Cabecera de página: versalitas, título en Fraunces y un filete inferior,
 * como el arranque de un capítulo. Una sola pieza para todas las pantallas.
 */
export function PageHeader({
  eyebrow,
  title,
  subtitle,
  actions,
  className,
}: PageHeaderProps) {
  return (
    <header
      className={cn(
        "flex flex-col gap-4 border-b border-border pb-5 sm:flex-row sm:items-end sm:justify-between",
        className,
      )}
    >
      <div className="min-w-0">
        {eyebrow && <p className="eyebrow mb-2">{eyebrow}</p>}
        <h1 className="font-display text-3xl font-medium leading-[1.05] md:text-[2.6rem]">
          {title}
        </h1>
        {subtitle && (
          <p className="mt-2 max-w-prose text-sm text-muted-foreground">
            {subtitle}
          </p>
        )}
      </div>
      {actions && (
        <div className="flex shrink-0 flex-wrap items-center gap-2">
          {actions}
        </div>
      )}
    </header>
  );
}
