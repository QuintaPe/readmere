import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/** Una hoja con título serif y nota opcional: el bloque de contenido de
 *  Estadísticas y del panel de administración. */
export function Section({
  title,
  note,
  actions,
  children,
  className,
}: {
  title: ReactNode;
  note?: ReactNode;
  /** Controles a la derecha del título (filtros, enlaces). */
  actions?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={cn("card-elevated rounded-lg p-6", className)}>
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <h3 className="font-display text-xl font-medium">{title}</h3>
          {note && <p className="mt-1 text-sm text-muted-foreground">{note}</p>}
        </div>
        {actions && <div className="shrink-0">{actions}</div>}
      </div>
      <div className="mt-5">{children}</div>
    </section>
  );
}

/** Cabecera de capítulo: numeral romano y versalitas sobre un filete,
 *  como los capítulos de la landing. Ordena una página larga en partes. */
export function Chapter({
  n,
  title,
  children,
}: {
  n: string;
  title: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="space-y-5">
      <div className="flex items-baseline gap-3 border-b border-border pb-2.5">
        <span aria-hidden className="font-display text-base text-muted-foreground">
          {n}
        </span>
        <h2 className="eyebrow">{title}</h2>
      </div>
      {children}
    </section>
  );
}
