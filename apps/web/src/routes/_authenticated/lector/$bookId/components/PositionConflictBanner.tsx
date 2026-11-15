import { MonitorSmartphone } from "lucide-react";
import type { ReaderThemeColors } from "@/types/reader";
import { useTranslation } from "@/i18n";
import type { PositionConflict } from "../hooks/useEpubBook";

interface PositionConflictBannerProps {
  theme: ReaderThemeColors;
  conflict: PositionConflict;
  onGoRemote: () => void;
  onStayHere: () => void;
}

/**
 * Aviso cuando otra sesión (otro dispositivo o pestaña) guardó una posición
 * distinta. Mientras está visible el lector NO guarda, para no pisar esa
 * lectura: el usuario decide cuál vale.
 */
export default function PositionConflictBanner({
  theme: t,
  conflict,
  onGoRemote,
  onStayHere,
}: PositionConflictBannerProps) {
  const { t: tr } = useTranslation("reader");
  const pct = Math.round(conflict.progress * 100);
  return (
    <div
      role="alertdialog"
      aria-labelledby="pos-conflict-title"
      aria-describedby="pos-conflict-desc"
      className="popup-rise absolute inset-x-3 top-3 z-30 mx-auto max-w-xl rounded-lg border p-4 shadow-xl sm:inset-x-6"
      style={{
        background: t.bg,
        color: t.text,
        borderColor: `${t.text}26`,
        boxShadow: "0 16px 40px -18px rgb(0 0 0 / 0.45)",
      }}
    >
      <div className="flex gap-3">
        <MonitorSmartphone
          aria-hidden
          className="mt-0.5 h-5 w-5 shrink-0"
          style={{ color: t.link }}
        />
        <div className="min-w-0 flex-1">
          <p id="pos-conflict-title" className="font-display text-lg font-medium leading-snug">
            {tr("conflict.title")}
          </p>
          <p
            id="pos-conflict-desc"
            className="mt-1 text-sm leading-snug"
            style={{ color: `${t.text}b3` }}
          >
            {pct > 0 ? tr("conflict.bodyPct", { count: pct }) : tr("conflict.body")}
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <button
              autoFocus
              onClick={onGoRemote}
              className="rounded-md px-3.5 py-2 text-sm font-semibold outline-none transition-opacity hover:opacity-90 focus-visible:ring-2 focus-visible:ring-offset-2 touch:py-2.5"
              style={{ background: t.link, color: t.selText }}
            >
              {tr("conflict.goThere")}
            </button>
            <button
              onClick={onStayHere}
              className="rounded-md border px-3.5 py-2 text-sm font-medium outline-none transition-colors hover:bg-[color-mix(in_srgb,currentColor_8%,transparent)] focus-visible:ring-2 touch:py-2.5"
              style={{ borderColor: `${t.text}33` }}
            >
              {tr("conflict.stay")}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
