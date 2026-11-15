import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

interface FigureProps {
  label: ReactNode;
  value: ReactNode;
  /** Unidad pequeña pegada a la cifra (d, %, min). */
  unit?: ReactNode;
  hint?: ReactNode;
  /** Tinta de la cifra: neutra o de aviso (p. ej. tarjetas falladas). */
  tone?: "default" | "destructive" | "primary";
  className?: string;
}

const TONES = {
  default: "",
  destructive: "text-destructive",
  primary: "text-primary",
} as const;

/**
 * Una cifra compuesta como en una tabla impresa: etiqueta en versalitas,
 * número grande en Fraunces. Sin caja ni icono; se separa con filetes
 * usando <FigureRow>.
 */
export function Figure({
  label,
  value,
  unit,
  hint,
  tone = "default",
  className,
}: FigureProps) {
  return (
    <div className={cn("min-w-0 px-5 py-4 first:pl-0 last:pr-0", className)}>
      <p className="eyebrow truncate">{label}</p>
      <p
        className={cn(
          "mt-2 font-display text-4xl font-medium leading-none figures",
          TONES[tone],
        )}
      >
        {value}
        {unit && (
          <span className="ml-1 font-sans text-sm font-normal text-muted-foreground">
            {unit}
          </span>
        )}
      </p>
      {hint && <p className="mt-2 text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}

/** Fila de cifras separadas por filetes verticales, entre dos filetes. */
export function FigureRow({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "grid grid-cols-2 divide-border border-y border-border max-sm:[&>*]:px-0 max-sm:[&>*:nth-child(odd)]:pr-4 sm:auto-cols-fr sm:grid-flow-col sm:grid-cols-none sm:divide-x",
        className,
      )}
    >
      {children}
    </div>
  );
}
