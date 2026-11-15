import type { ReactNode } from "react";
import { X } from "lucide-react";
import type { ReaderThemeColors } from "@/types/reader";
import { useTranslation } from "@/i18n";

interface ReaderPanelProps {
  theme: ReaderThemeColors;
  title: string;
  /** Contador junto al título (p. ej. nº de marcadores). */
  count?: number;
  /** Ancho a partir de `sm`; en móvil siempre ocupa el 88 % de la pantalla. */
  width?: "narrow" | "wide";
  onClose: () => void;
  children: ReactNode;
}

/**
 * Panel lateral del lector (capítulos, búsqueda, marcadores, ajustes):
 * se pinta con el papel y la tinta del tema de lectura, no con los de la
 * app, para que abrirlo no "rompa" la página que se está leyendo.
 * En móvil flota sobre el texto; desde `lg` se coloca al lado.
 */
export default function ReaderPanel({
  theme: t,
  title,
  count,
  width = "wide",
  onClose,
  children,
}: ReaderPanelProps) {
  const { t: tr } = useTranslation("reader");
  return (
    <aside
      aria-label={title}
      className={`absolute inset-y-0 right-0 z-20 flex w-[88vw] flex-col border-l shadow-xl lg:static lg:order-last lg:z-auto lg:shadow-none ${
        width === "narrow" ? "sm:w-72" : "sm:w-80"
      }`}
      style={{ background: t.bg, color: t.text, borderColor: `${t.text}1f` }}
    >
      <header
        className="flex shrink-0 items-center justify-between gap-2 border-b px-4 py-3"
        style={{ borderColor: `${t.text}14` }}
      >
        <div className="flex min-w-0 items-baseline gap-2">
          <h2 className="truncate font-display text-[17px] font-medium">
            {title}
          </h2>
          {count !== undefined && count > 0 && (
            <span
              className="text-xs tabular-nums"
              style={{ color: `${t.text}80` }}
            >
              {count}
            </span>
          )}
        </div>
        <button
          onClick={onClose}
          aria-label={tr("panelClose", { title: title.toLowerCase() })}
          className="tap-target -mr-2 grid place-items-center rounded-md transition-colors hover:bg-[color-mix(in_srgb,currentColor_10%,transparent)]"
        >
          <X className="h-4 w-4" />
        </button>
      </header>
      {children}
    </aside>
  );
}
