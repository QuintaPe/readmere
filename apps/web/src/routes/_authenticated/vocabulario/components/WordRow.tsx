import { Check, Volume2 } from "lucide-react";
import { srsToLevel, levelColor, isLeech } from "@/lib/srs";
import { speak } from "@/lib/speech";
import { srsDueLabel } from "../lib/due-label";
import type { Word } from "@/types";
import { useTranslation } from "@/i18n";

interface WordRowProps {
  word: Word;
  isSelected: boolean;
  onToggleSelect: () => void;
  onOpenDetail: () => void;
}

/**
 * Una palabra en la vista de lista compacta: para repasar de un vistazo
 * cientos de palabras. La fila abre la ficha; la casilla selecciona.
 */
export default function WordRow({
  word: w,
  isSelected,
  onToggleSelect,
  onOpenDetail,
}: WordRowProps) {
  const { t, i18n } = useTranslation("study");
  const level = srsToLevel(w.srsInterval, w.srsReps);
  const ignored = w.status === "ignored";
  const color = ignored ? "var(--status-ignored)" : levelColor(level);
  const due = srsDueLabel(w.srsDue, undefined, i18n.language);

  return (
    <li
      className={`group flex items-center gap-3 px-2 transition-colors sm:px-3 ${
        isSelected ? "bg-primary/[0.06]" : "hover:bg-accent/60"
      } ${ignored ? "opacity-60" : ""}`}
    >
      <button
        onClick={onToggleSelect}
        role="checkbox"
        aria-checked={isSelected}
        aria-label={t("vocab.select", { term: w.term })}
        className="tap-target -ml-1 grid shrink-0 place-items-center rounded-md outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <span
          className={`grid h-[18px] w-[18px] place-items-center rounded-[5px] border transition-colors ${
            isSelected
              ? "border-primary bg-primary text-primary-foreground"
              : "border-input bg-card group-hover:border-foreground/40"
          }`}
        >
          {isSelected && <Check className="h-3 w-3" />}
        </span>
      </button>

      <button
        onClick={onOpenDetail}
        className="flex min-w-0 flex-1 items-baseline gap-3 py-3 text-left outline-none focus-visible:underline"
      >
        <span className="min-w-0 shrink-0 truncate font-display text-lg font-medium sm:w-48">
          {w.term}
        </span>
        <span className="prose-reading min-w-0 flex-1 truncate text-reading text-muted-foreground">
          {w.translation || "—"}
        </span>
      </button>

      <span className="hidden shrink-0 items-center gap-1.5 text-xs text-muted-foreground figures md:flex md:w-24">
        <span aria-hidden className="h-2 w-2 rounded-full" style={{ background: color }} />
        {ignored ? t("vocab.ignored") : t("vocab.level", { count: level })}
      </span>
      <span
        className={`hidden w-16 shrink-0 text-right text-xs figures sm:block ${
          due.urgent && !ignored ? "font-semibold text-primary" : "text-muted-foreground"
        }`}
      >
        {ignored ? "—" : due.label}
        {isLeech(w) && !ignored && (
          <span className="ml-1 text-warning" title={t("vocab.leech")}>·</span>
        )}
      </span>
      <button
        onClick={() => speak(w.term, w.language || "en")}
        aria-label={t("vocab.pronounce", { term: w.term })}
        className="tap-target -mr-1 grid shrink-0 place-items-center rounded-md text-muted-foreground opacity-0 transition-opacity hover:text-foreground group-hover:opacity-100 focus-visible:opacity-100 touch:opacity-100"
      >
        <Volume2 className="h-4 w-4" />
      </button>
    </li>
  );
}
