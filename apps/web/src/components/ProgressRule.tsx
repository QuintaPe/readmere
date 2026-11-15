import { cn } from "@/lib/utils";

interface ProgressRuleProps {
  /** 0–100. */
  value: number;
  /** Clase de color del relleno; por defecto la tinta de marca. */
  barClassName?: string;
  className?: string;
  label?: string;
}

/** Barra de progreso fina: un filete que se va entintando. */
export function ProgressRule({
  value,
  barClassName = "bg-primary",
  className,
  label,
}: ProgressRuleProps) {
  const pct = Math.max(0, Math.min(100, value));
  return (
    <div
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(pct)}
      aria-label={label}
      className={cn("h-[3px] w-full overflow-hidden rounded-full bg-border", className)}
    >
      <div
        className={cn("h-full rounded-full transition-[width] duration-500", barClassName)}
        style={{ width: `${pct}%` }}
      />
    </div>
  );
}
