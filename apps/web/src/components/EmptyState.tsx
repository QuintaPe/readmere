import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

interface EmptyStateProps {
  icon?: React.ComponentType<{ className?: string }>;
  title: ReactNode;
  children?: ReactNode;
  /** Botones bajo el texto. */
  actions?: ReactNode;
  /** `sheet` lo pinta como una hoja; `plain` lo deja sobre el fondo. */
  variant?: "sheet" | "plain";
  /** h1 cuando el estado vacío es todo el contenido de la página. */

  headingLevel?: "h1" | "h2";
  className?: string;
}

/** Estado vacío: asterismo, título serif y una línea de ayuda. */
export function EmptyState({
  icon: Icon,
  title,
  children,
  actions,
  variant = "sheet",
  headingLevel = "h2",
  className,
}: EmptyStateProps) {
  const Heading = headingLevel;
  return (
    <div
      className={cn(
        "flex flex-col items-center px-6 py-14 text-center sm:py-20",
        variant === "sheet" && "card-elevated rounded-lg",
        className,
      )}
    >
      {Icon ? (
        <Icon className="h-7 w-7 text-muted-foreground" />
      ) : (
        <span aria-hidden className="asterism">
          ⁂
        </span>
      )}
      <Heading className="mt-5 font-display text-2xl font-medium md:text-3xl">
        {title}
      </Heading>
      {children && (
        <div className="mt-3 max-w-md text-sm leading-relaxed text-muted-foreground">
          {children}
        </div>
      )}
      {actions && (
        <div className="mt-7 flex flex-wrap justify-center gap-2">{actions}</div>
      )}
    </div>
  );
}
