import { srsToLevel, levelColor, isLeech } from "@/lib/srs";
import { srsDueLabel } from "../lib/due-label";
import { useTranslation } from "@/i18n";
import { speak } from "@/lib/speech";
import { Volume2, Search, EyeOff, Eye, Trash2, Check } from "lucide-react";
import type { Word } from "@/types";


interface WordCardProps {
  word: Word;
  isSelected: boolean;
  onToggleSelect: () => void;
  onOpenDetail: () => void;
  onToggleIgnore: () => void;
  onDelete: () => void;
}

const ACTION =
  "rounded-md p-1.5 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground touch:p-2.5";

/** Una palabra compuesta como entrada de diccionario. */
export default function WordCard({
  word: w,
  isSelected,
  onToggleSelect,
  onOpenDetail,
  onToggleIgnore,
  onDelete,
}: WordCardProps) {
  const { t, i18n } = useTranslation("study");
  const level = srsToLevel(w.srsInterval, w.srsReps);
  const ignored = w.status === "ignored";
  const color = ignored ? "var(--status-ignored)" : levelColor(level);
  const due = srsDueLabel(w.srsDue, undefined, i18n.language);
  const leech = isLeech(w) && !ignored;

  return (
    <article
      onClick={onToggleSelect}
      aria-selected={isSelected}
      className={`group relative cursor-pointer rounded-lg border px-5 py-4 transition-[border-color,background-color,box-shadow] ${
        isSelected
          ? "border-primary bg-primary/[0.06]"
          : "border-border bg-card hover:border-foreground/25 hover:shadow-sheet"
      } ${ignored ? "opacity-60" : ""}`}
    >
      {isSelected && (
        <span className="absolute -right-1.5 -top-1.5 grid h-5 w-5 place-items-center rounded-full bg-primary text-primary-foreground">
          <Check className="h-3 w-3" />
        </span>
      )}

      <div className="flex items-baseline gap-2">
        <h3 className="min-w-0 truncate font-display text-xl font-medium leading-tight">
          {w.term}
        </h3>
        {w.phonetic && (
          <span className="shrink-0 truncate text-xs text-muted-foreground">
            {w.phonetic}
          </span>
        )}
      </div>

      <p className="prose-reading mt-1 text-reading leading-snug">
        {w.partOfSpeech && (
          <span className="mr-1.5 italic text-muted-foreground">
            {w.partOfSpeech}
          </span>
        )}
        {w.translation || (
          <span className="text-muted-foreground">{t("word.noTranslation")}</span>
        )}
      </p>

      <div className="mt-3 flex items-center justify-between gap-2 border-t border-border pt-2.5">
        {/* Separador "·" en CSS y con su propio hueco: antes iba pegado al
            texto ("·3 d") porque compartía nodo con él. */}
        <div className="flex min-w-0 items-center gap-2 text-micro text-muted-foreground figures">
          <span
            aria-hidden
            className="h-2 w-2 shrink-0 rounded-full"
            style={{ background: color }}
          />
          <span className="shrink-0">
            {ignored ? t("status.ignored") : t("vocab.level", { count: level })}
          </span>
          {!ignored && (
            <span
              className={`shrink-0 before:mr-2 before:content-['·'] ${due.urgent ? "font-semibold text-primary" : ""}`}
            >
              {due.label}
            </span>
          )}
          {w.difficulty && (
            <span className="truncate before:mr-2 before:content-['·']">{w.difficulty}</span>
          )}
          {leech && (
            <span
              className="shrink-0 text-warning before:mr-2 before:content-['·']"
              title={t("word.leechTitle", { count: w.srsLapses })}
            >
              {t("word.leechShort")}
            </span>
          )}
        </div>

        <div
          className="-mr-2 flex shrink-0 items-center opacity-0 transition-opacity group-hover:opacity-100 group-focus-within:opacity-100 touch:opacity-100"
          onClick={(e) => e.stopPropagation()}
        >
          <button
            onClick={() => speak(w.term, w.language || "en")}
            className={ACTION}
            title={t("word.pronounce")}
            aria-label={t("vocab.pronounce", { term: w.term })}
          >
            <Volume2 className="h-3.5 w-3.5" />
          </button>
          <button
            onClick={onOpenDetail}
            className={ACTION}
            title={t("word.detail")}
            aria-label={t("word.detailAria", { term: w.term })}
          >
            <Search className="h-3.5 w-3.5" />
          </button>
          <button
            onClick={onToggleIgnore}
            className={ACTION}
            title={ignored ? t("word.unignore") : t("word.ignore")}
            aria-label={ignored ? t("word.unignore") : t("word.ignore")}
          >
            {ignored ? (
              <Eye className="h-3.5 w-3.5" />
            ) : (
              <EyeOff className="h-3.5 w-3.5" />
            )}
          </button>
          <button
            onClick={onDelete}
            className={`${ACTION} hover:!bg-destructive/10 hover:!text-destructive`}
            title={t("word.delete")}
            aria-label={t("word.deleteAria", { term: w.term })}
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </article>
  );
}
