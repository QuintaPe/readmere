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
      <ScrollArea className="flex-1 h-0">
        <div className="p-2">
          {chapters.length === 0 ? (
            <div className="p-4 text-xs opacity-50" style={{ color: t.text }}>
              No se encontraron capítulos
            </div>
          ) : (
            chapters.map((ch, i) => (
              <button
                key={i}
                onClick={() => onGoToChapter(ch.href)}
                style={{
                  paddingLeft: `${0.75 + ch.depth * 0.9}rem`,
                  color:
                    ch.label === currentChapter
                      ? t.link
                      : ch.depth === 0
                        ? t.text
                        : `${t.text}99`,
                  background:
                    ch.label === currentChapter ? `${t.link}22` : "transparent",
                }}
                className="w-full rounded-md py-2 pr-3 text-left text-sm transition-colors hover:opacity-80"
              >
                {ch.label}
              </button>
            ))
          )}
        </div>
      </ScrollArea>
    </ReaderPanel>
  );
}
