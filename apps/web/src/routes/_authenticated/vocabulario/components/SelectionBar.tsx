import { useEffect } from "react";
import { Layers, Loader2, Sparkles, X, CheckCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useTranslation } from "@/i18n";

interface SelectionBarProps {
  count: number;
  /** Total de palabras visibles con los filtros actuales. */
  visibleCount: number;
  enriching: boolean;
  onEnrich: () => void;
  onAddToDeck: () => void;
  onSelectAll: () => void;
  onClear: () => void;
}

/**
 * Barra flotante con las acciones de la selección. Antes vivían en la
 * cabecera, donde al aparecer empujaban los demás botones; aquí quedan al
 * alcance del pulgar en el móvil (encima de la barra de navegación).
 */
export default function SelectionBar({
  count,
  visibleCount,
  enriching,
  onEnrich,
  onAddToDeck,
  onSelectAll,
  onClear,
}: SelectionBarProps) {
  const { t } = useTranslation("study");
  // Esc quita la selección
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !document.querySelector("[role=dialog]")) onClear();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClear]);

  return (
    <div
      role="toolbar"
      aria-label={t("vocab.selectedCount", { count })}
      className="popup-rise fixed inset-x-3 z-30 mx-auto flex max-w-xl items-center gap-1 rounded-lg border border-border bg-popover p-1.5 pl-3 shadow-[0_16px_40px_-16px_rgb(0_0_0/0.45)] max-lg:bottom-[calc(4.5rem+env(safe-area-inset-bottom))] lg:bottom-6"
    >
      <span className="mr-auto text-sm figures">
        <span className="font-semibold">{count}</span>
        <span className="text-muted-foreground">
          {" "}
          {t("vocab.selected", { count })}
        </span>
      </span>
      {count < visibleCount && (
        <Button
          variant="ghost"
          size="sm"
          onClick={onSelectAll}
          className="gap-1.5 max-sm:px-2"
          title={t("vocab.selectAllTitle")}
        >
          <CheckCheck className="h-4 w-4" />
          <span className="max-sm:sr-only">{t("vocab.selectAll")}</span>
        </Button>
      )}
      <Button
        variant="ghost"
        size="sm"
        onClick={onEnrich}
        disabled={enriching}
        className="gap-1.5 max-sm:px-2"
        title={t("vocab.enrichTitle")}
      >
        {enriching ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
        <span className="max-sm:sr-only">{t("vocab.enrich")}</span>
      </Button>
      <Button size="sm" onClick={onAddToDeck} className="gap-1.5">
        <Layers className="h-4 w-4" /> {t("vocab.toDeck")}
      </Button>
      <Button
        variant="ghost"
        size="icon"
        onClick={onClear}
        aria-label={t("vocab.clear")}
        title={t("vocab.clearTitle")}
      >
        <X className="h-4 w-4" />
      </Button>
    </div>
  );
}
