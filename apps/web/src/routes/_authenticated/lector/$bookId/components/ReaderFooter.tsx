import type { ReaderThemeColors } from "@/types/reader";
import type { ReadingStats } from "../hooks/useEpubBook";
import { useTranslation } from "@/i18n";
import { readerVars } from "../lib/reader-theme";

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
      className="reader-ui relative shrink-0 select-none px-4 pb-2 pt-2.5 text-(--r-ink-soft)"
      style={readerVars(t)}
    >
      {/* Filete de progreso del libro (2 px: con 1 px apenas se veía) */}
      <div aria-hidden className="absolute inset-x-0 top-0 h-[2px] bg-(--r-line)">
        <div
          className="h-full bg-(--r-accent) opacity-70 transition-[width] duration-400"
          style={{ width: `${pct}%` }}
        />
      </div>
      <div className="mx-auto flex max-w-3xl items-center justify-between gap-4 text-xs tabular-nums">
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
