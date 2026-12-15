import { BookmarkPlus, Trash2, ChevronRight } from "lucide-react";
import { ScrollArea } from "@/components/ui/scroll-area";
import type { BookmarkEntry, ReaderThemeColors } from "@/types/reader";
import { READER_ACCENTS } from "../lib/reader-theme";
import ReaderPanel from "./ReaderPanel";
import { useTranslation } from "@/i18n";

const AMBER = READER_ACCENTS.bookmark;

interface BookmarkPanelProps {
  theme: ReaderThemeColors;
  bookmarks: BookmarkEntry[];
  onClose: () => void;
  onGoTo: (bm: BookmarkEntry) => void;
  onDelete: (id: string) => void;
}

export default function BookmarkPanel({
  theme: t,
  bookmarks,
  onClose,
  onGoTo,
  onDelete,
}: BookmarkPanelProps) {
  const { t: tr } = useTranslation("reader");
  return (
    <ReaderPanel
      theme={t}
      title={tr("bookmarks")}
      count={bookmarks.length}
      onClose={onClose}
    >

      <ScrollArea className="h-0 flex-1">
        <div className="space-y-2 p-3">
          {bookmarks.length === 0 ? (
            <div className="px-6 py-14 text-center text-sm leading-relaxed" style={{ color: `${t.text}99` }}>
              <BookmarkPlus className="mx-auto mb-3 h-6 w-6" style={{ color: AMBER }} />
              {tr("bookmark.empty")}
              <br />
              {tr("bookmark.emptyHint")}
            </div>
          ) : (
            bookmarks.map((bm) => (
              <div
                key={bm.id}
                className="group overflow-hidden rounded-md transition-colors"
                style={{ background: `${t.text}08`, border: `1px solid ${t.text}1f` }}
              >
                <button
                  className="w-full px-3.5 pt-3 pb-2.5 text-left"
                  onClick={() => {
                    onGoTo(bm);
                    onClose();
                  }}
                >
                  {/* Chapter */}
                  <div className="mb-2 flex items-center gap-1" style={{ color: `${t.text}99` }}>
                    <span className="min-w-0 flex-1 truncate text-micro font-semibold uppercase tracking-[0.14em]">
                      {bm.chapter || tr("bookmark.noChapter")}
                    </span>
                    <ChevronRight className="h-3.5 w-3.5 shrink-0 opacity-0 transition-opacity group-hover:opacity-100" />
                  </div>

                  {/* Saved phrase */}
                  {bm.phrase && (
                    <blockquote
                      className="prose-reading mb-2 select-none border-l-2 pl-3 text-sm italic"
                      style={{ borderColor: AMBER, color: `${t.text}d9` }}
                    >
                      {bm.phrase}
                    </blockquote>
                  )}

                  {/* Note */}
                  {bm.note && (
                    <div className="text-sm font-medium leading-snug" style={{ color: t.text }}>
                      {bm.note}
                    </div>
                  )}
                </button>

                {/* Footer: date + delete */}
                <div
                  className="flex items-center justify-between border-t px-3.5 py-2"
                  style={{ borderColor: `${t.text}0d` }}
                >
                  <span className="text-micro tabular-nums" style={{ color: `${t.text}99` }}>
                    {new Date(bm.createdAt).toLocaleDateString("es", {
                      day: "numeric",
                      month: "short",
                      year: "numeric",
                    })}
                  </span>
                  <button
                    onClick={() => onDelete(bm.id)}
                    className="-mr-2 grid h-9 w-9 place-items-center rounded-md opacity-70 transition-opacity hover:opacity-100 focus-visible:opacity-100 touch:h-11 touch:w-11"
                    style={{ color: t.text }}
                    title={tr("bookmark.delete")}
                    aria-label={tr("bookmark.delete")}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </ScrollArea>
    </ReaderPanel>
  );
}
