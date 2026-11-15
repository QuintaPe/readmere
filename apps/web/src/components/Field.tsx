import { useId, type ReactNode } from "react";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

interface FieldProps {
  label: ReactNode;
  /** Línea de ayuda bajo el campo. */
  hint?: ReactNode;
  /** Marca visual de obligatorio (el `required` va en el propio control). */
  required?: boolean;
  className?: string;
  /** Recibe el id que debe llevar el control, para unirlo a su etiqueta. */
  children: (id: string) => ReactNode;
}

/**
 * Etiqueta + control + ayuda, unidos por id: la etiqueta se anuncia al
 * enfocar el campo y tocarla lo enfoca. Antes los formularios usaban <Label>
 * sueltos, sin asociar a nada.
 */
export function Field({ label, hint, required, className, children }: FieldProps) {
  const id = useId();
  const hintId = `${id}-hint`;
  return (
    <div className={cn("space-y-1.5", className)}>
      <Label htmlFor={id} className="text-xs font-medium text-muted-foreground">
        {label}
        {required && (
          <span aria-hidden className="ml-0.5 text-destructive">
            *
          </span>
        )}
      </Label>
      {children(id)}
      {hint && (
        <p id={hintId} className="text-xs leading-snug text-muted-foreground">
          {hint}
        </p>
      )}
    </div>
  );
}
