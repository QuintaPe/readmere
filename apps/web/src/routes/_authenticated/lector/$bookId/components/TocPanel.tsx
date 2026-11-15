import { ScrollArea } from "@/components/ui/scroll-area";
import type { Chapter, ReaderThemeColors } from "@/types/reader";
import ReaderPanel from "./ReaderPanel";
import { useTranslation } from "@/i18n";

interface TocPanelProps {
  theme: ReaderThemeColors;
  chapters: Chapter[];
  currentChapter: string;
  onClose: () => void;
  onGoToChapter: (href: string) => void;
}

export default function TocPanel({
  theme: t,
  chapters,
  currentChapter,
  onClose,
  onGoToChapter,
}: TocPanelProps) {
  const { t: tr } = useTranslation("reader");
  return (
    <ReaderPanel
      theme={t}
      title={tr("chapters")}
      width="narrow"
      onClose={onClose}
    >
      <ScrollArea className="h-0 flex-1">
        <nav aria-label={tr("chapters")} className="py-2">
          {chapters.length === 0 ? (
            <p className="px-4 py-6 text-center text-sm" style={{ color: `${t.text}99` }}>
              No se encontraron capítulos
            </p>
          ) : (
            <ol>
              {chapters.map((ch, i) => {
                const current = ch.label === currentChapter;
                return (
                  <li key={i}>
                    <button
                      onClick={() => onGoToChapter(ch.href)}
                      aria-current={current ? "location" : undefined}
                      style={{
                        paddingLeft: `${1 + ch.depth * 0.9}rem`,
                        color: current ? t.link : ch.depth === 0 ? t.text : `${t.text}b3`,
                      }}
                      className={`relative w-full py-2.5 pr-4 text-left text-sm leading-snug outline-none transition-colors hover:bg-[color-mix(in_srgb,currentColor_7%,transparent)] focus-visible:bg-[color-mix(in_srgb,currentColor_10%,transparent)] touch:py-3 ${
                        current ? "font-semibold" : ""
                      }`}
                    >
                      {/* Filete de tinta en el capítulo actual, como en la barra lateral */}
                      {current && (
                        <span
                          aria-hidden
                          className="absolute inset-y-1.5 left-0 w-[2px] rounded-full"
                          style={{ background: t.link }}
                        />
                      )}
                      {ch.label}
                    </button>
                  </li>
                );
              })}
            </ol>
          )}
        </nav>
      </ScrollArea>
    </ReaderPanel>
  );
}
