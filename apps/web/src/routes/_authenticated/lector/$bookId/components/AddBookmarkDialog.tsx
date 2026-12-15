import { X, Bookmark } from "lucide-react";
import { Textarea } from "@/components/ui/textarea";
import type { ReaderThemeColors } from "@/types/reader";
import { READER_ACCENTS } from "../lib/reader-theme";
import { useTranslation } from "@/i18n";

const AMBER = READER_ACCENTS.bookmark;

interface AddBookmarkDialogProps {
  theme: ReaderThemeColors;
  phrase: string;
  note: string;
  onNoteChange: (note: string) => void;
  onSave: () => void;
  onClose: () => void;
  raised?: boolean;
}

export default function AddBookmarkDialog({
  theme: t,
  phrase,
  note,
  onNoteChange,
  onSave,
  onClose,
  raised = false,
}: AddBookmarkDialogProps) {
  const { t: tr } = useTranslation("reader");
  return (
    // Igual que el panel de traducción: hoja inferior en el teléfono,
    // tarjeta flotante desde `sm`, y por encima del reproductor (z-50).
    <div
      role="dialog"
      aria-labelledby="add-bm-title"
      className={`popup-rise absolute inset-x-0 bottom-0 z-[60] overflow-hidden rounded-t-2xl pb-[env(safe-area-inset-bottom)] shadow-2xl
        sm:inset-x-auto sm:left-1/2 sm:w-[min(520px,calc(100%-2rem))] sm:-translate-x-1/2 sm:rounded-lg sm:pb-0
        ${raised ? "sm:bottom-28" : "sm:bottom-4"}`}
      style={{
        background: t.bg,
        border: `1px solid ${t.text}18`,
        color: t.text,
      }}
    >
      {/* Header */}
      <div
        className="flex items-center justify-between gap-3 px-5 pb-3 pt-4"
        style={{ borderBottom: `1px solid ${t.text}10` }}
      >
        <div className="flex items-center gap-2.5">
          <Bookmark className="h-[18px] w-[18px]" style={{ color: AMBER }} />
          <h2 id="add-bm-title" className="font-display text-xl font-medium">
            {tr("bookmark.add")}
          </h2>
        </div>
        <button
          onClick={onClose}
          aria-label={tr("lookup.close")}
          className="tap-target -mr-2 grid place-items-center rounded-md transition-colors hover:bg-[color-mix(in_srgb,currentColor_10%,transparent)]"
          style={{ color: `${t.text}b3` }}
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Body */}
      <div className="space-y-3 px-5 py-4">
        {phrase && (
          <blockquote
            className="prose-reading select-none border-l-2 py-0.5 pl-4 text-reading italic"
            style={{ borderColor: AMBER, color: `${t.text}e6` }}
          >
            {phrase}
          </blockquote>
        )}

        <Textarea
          aria-label={tr("bookmark.noteLabel")}
          placeholder={tr("bookmark.notePlaceholder")}
          value={note}
          onChange={(e) => onNoteChange(e.target.value)}
          rows={2}
          autoFocus
          className="resize-none text-sm"
          style={{
            background: `${t.text}0d`,
            color: t.text,
            borderColor: `${t.text}22`,
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              onSave();
            }
          }}
        />
      </div>

      {/* Footer */}
      <div className="px-5 pb-5">
        <button
          onClick={onSave}
          className="flex w-full items-center justify-center gap-2 rounded-md py-2.5 text-sm font-semibold transition-opacity hover:opacity-85 touch:py-3"
          style={{ background: t.link, color: t.selText }}
        >
          <Bookmark className="h-4 w-4" /> {tr("bookmark.save")}
        </button>
      </div>
    </div>
  );
}
