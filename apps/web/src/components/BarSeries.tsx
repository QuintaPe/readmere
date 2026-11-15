import { cn } from "@/lib/utils";

export interface BarDatum {
  key: string;
  value: number;
  /** Texto bajo la barra (día, fecha). Opcional. */
  label?: string;
  /** Texto del tooltip; por defecto el valor. */
  tooltip?: string;
  /** Barra destacada (hoy). */
  emphasis?: boolean;
}

interface BarSeriesProps {
  data: BarDatum[];
  className?: string;
  /** Muestra el valor sobre la barra al pasar el ratón o enfocar. */
  showValues?: boolean;
  /** Texto cuando todos los valores son 0 (sin él, la gráfica es un hueco). */
  emptyLabel?: string;
}

/**
 * Serie de barras sobre una línea base, para las tres gráficas de actividad
 * (semana del inicio, actividad diaria y previsión de repasos).
 */
export function BarSeries({
  data,
  className,
  showValues = true,
  emptyLabel = "Sin actividad todavía",
}: BarSeriesProps) {
  const max = Math.max(1, ...data.map((d) => d.value));
  const hasLabels = data.some((d) => d.label);
  const dense = data.length > 14;
  const empty = data.every((d) => d.value === 0);

  return (
    <div
      className={cn(
        "relative flex h-36 items-stretch",
        dense ? "gap-[3px]" : "gap-2",
        className,
      )}
    >
      {empty && (
        <p className="pointer-events-none absolute inset-x-0 top-1/2 -translate-y-1/2 text-center font-display text-sm italic text-muted-foreground">
          {emptyLabel}
        </p>
      )}
      {data.map((d) => (
        <div
          key={d.key}
          tabIndex={0}
          title={d.tooltip ?? String(d.value)}
          className="group flex min-w-0 flex-1 flex-col items-center outline-none"
        >
          <div className="relative flex w-full flex-1 items-end border-b border-border">
            {showValues && (
              <span
                className="pointer-events-none absolute inset-x-0 text-center text-[10px] text-muted-foreground opacity-0 transition-opacity figures group-hover:opacity-100 group-focus-visible:opacity-100"
                style={{ bottom: `calc(${(d.value / max) * 100}% + 3px)` }}
              >
                {d.value}
              </span>
            )}
            <div
              className={cn(
                "w-full rounded-t-[2px] transition-[height,background-color] duration-500",
                d.emphasis
                  ? "bg-primary"
                  : "bg-primary/35 group-hover:bg-primary/60 group-focus-visible:bg-primary/60",
              )}
              style={{
                height: `${(d.value / max) * 100}%`,
                minHeight: d.value > 0 ? 3 : 0,
              }}
            />
          </div>
          {hasLabels && (
            <span
              className={cn(
                "mt-1.5 h-3 text-[10px] leading-3 figures",
                d.emphasis ? "font-semibold text-primary" : "text-muted-foreground",
              )}
            >
              {d.label}
            </span>
          )}
        </div>
      ))}
    </div>
  );
}
