import type { ReaderThemeColors } from "@/types/reader";
import type { ReadingStats } from "../hooks/useEpubBook";
import { useTranslation } from "@/i18n";

interface ReaderFooterProps {
  theme: ReaderThemeColors;
  stats: ReadingStats;
}

/**
 * Pie discreto del lector, como en un e-reader: lo que queda del capítulo y
 * el porcentaje del libro, con un filete de progreso a todo el ancho.
 */
export default function ReaderFooter({ theme: t, stats }: ReaderFooterProps) {
  const { t: tr } = useTranslation("reader");
  const pct = Math.round(stats.bookProgress * 100);
  const mins = stats.chapterMinutesLeft;

  return (
    <footer
      className="relative shrink-0 select-none px-4 pb-1.5 pt-2"
      style={{ color: `${t.text}8c` }}
    >
      {/* Filete de progreso del libro */}
      <div
        aria-hidden
        className="absolute inset-x-0 top-0 h-px"
        style={{ background: `${t.text}14` }}
      >
        <div
          className="h-full transition-[width] duration-700"
          style={{ width: `${pct}%`, background: `${t.link}99` }}
        />
      </div>
      <div className="mx-auto flex max-w-3xl items-center justify-between gap-4 text-[11px] tabular-nums">
        <span>
          {mins === null
            ? " "
            : mins <= 1
              ? tr("footer.lessThanMin")
              : tr("footer.minutes", { count: mins })}
        </span>
        <span aria-label={tr("footer.percentLabel", { count: pct })}>{pct} %</span>
      </div>
    </footer>
  );
}
