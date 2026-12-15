import {
  Play, Pause, SkipBack, SkipForward,
  RotateCcw, RotateCw, Headphones, X,
  Loader2, Navigation, Gauge, Volume2, VolumeX, Volume1, Settings2,
  Expand, Moon,
} from "lucide-react";
import { useState } from "react";
import type { AudiobookState, AudiobookControls } from "../hooks/useAudiobook";
import SeekBar from "./SeekBar";
import type { ReaderThemeColors } from "@/types/reader";
import { useTranslation } from "@/i18n";
import { cn } from "@/lib/utils";
import { readerVars } from "../lib/reader-theme";
import { useIsPhone } from "@/hooks/use-mobile";

interface Props {
  state: AudiobookState;
  controls: AudiobookControls;
  theme: ReaderThemeColors;
  mappingLoading?: boolean;
  scrollSync?: boolean;
  onToggleScrollSync?: () => void;
  cursorOffset?: number;
  onAdjustCursor?: (delta: number) => void;
  onResetMapping?: () => void;
  aiChapterTitles?: string[];
  /** Entra en el modo solo audiolibro (reproductor a pantalla completa). */
  onEnterAudioMode?: () => void;
  /** Etiqueta del temporizador de apagado si está activo (p. ej. "12:34"). */
  sleepTimerLabel?: string | null;
}

const RATES = [0.75, 1, 1.25, 1.5, 1.75, 2];

function fmt(s: number) {
  if (!isFinite(s) || s < 0) return "0:00";
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = Math.floor(s % 60);
  return h > 0
    ? `${h}:${String(m).padStart(2, "0")}:${String(sec).padStart(2, "0")}`
    : `${m}:${String(sec).padStart(2, "0")}`;
}

export default function AudiobookPlayer({
  state, controls, theme: t,
  mappingLoading, scrollSync, onToggleScrollSync,
  cursorOffset = 0, onAdjustCursor, onResetMapping, aiChapterTitles = [],
  onEnterAudioMode, sleepTimerLabel,
}: Props) {
  // Teléfono (táctil + estrecho): layout compacto de 3 filas. iPad y
  // escritorio comparten la fila única clásica.
  const isPhone = useIsPhone();
  const { t: tr } = useTranslation("reader");
  const [showSpeed, setShowSpeed] = useState(false);
  const [showVolume, setShowVolume] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const closeAll = () => { setShowSpeed(false); setShowVolume(false); setShowSettings(false); };
  const volume = state.volume ?? 1;
  const VolumeIcon = volume === 0 ? VolumeX : volume < 0.5 ? Volume1 : Volume2;

  const idx = state.currentChapterIdx;
  const ch = state.chapters[idx];
  const chNext = state.chapters[idx + 1];
  const chTitle = aiChapterTitles[idx] ?? ch?.title ?? "";
  const chStart = ch?.startTime ?? 0;
  const chEnd = chNext?.startTime ?? state.duration;
  const chDur = Math.max(1, chEnd - chStart);
  const chElapsed = Math.max(0, state.currentTime - chStart);
  const chPct = Math.min(100, (chElapsed / chDur) * 100);

  const hasPrev = idx > 0;
  const hasNext = idx < state.chapters.length - 1;

  if (!state.hasFile) {
    const hasStored = Boolean(state.savedFileName);
    return (
      <button
        onClick={controls.pickFile}
        title={
          hasStored
            ? tr("audio.reconnect", { name: state.savedFileName ?? "" })
            : tr("audio.link")
        }
        style={readerVars(t)}
        className={cn(
          "reader-ui reader-float fixed right-5 bottom-[calc(1.25rem+env(safe-area-inset-bottom,0px))] z-50",
          "flex items-center gap-2 rounded-full px-4 py-[0.45rem] text-xs font-medium",
          "transition-opacity hover:opacity-75",
          hasStored ? "text-(--r-accent)" : "text-(--r-ink-faint)",
        )}
      >
        <Headphones size={14} />
        {hasStored
          ? <span className="max-w-36 truncate">{state.savedFileName}</span>
          : <span>{tr("audio.audiobookShort")}</span>}
      </button>
    );
  }

  // ── Piezas compartidas por los dos layouts (escritorio y táctil) ──

  const statusChips = (
    <>
      {sleepTimerLabel && (
        <span
          title={tr("audio.sleepTimerActive")}
          className="flex items-center gap-[3px] text-micro font-semibold text-(--r-accent) figures"
        >
          <Moon size={11} />
          {sleepTimerLabel}
        </span>
      )}
      {state.opfsSaving && (
        <span className="text-micro text-(--r-ink-faint) figures">
          {Math.round(state.opfsSaveProgress * 100)} %
        </span>
      )}
      {mappingLoading && !state.opfsSaving && (
        <Loader2 size={11} className="animate-spin text-(--r-ink-faint)" />
      )}
    </>
  );

  const speedBtn = (
    <button
      onClick={() => { setShowSpeed((s) => !s); setShowVolume(false); setShowSettings(false); }}
      aria-label={tr("audio.speedCurrent", { rate: state.playbackRate })}
      aria-expanded={showSpeed}
      className={cn(
        TOGGLE,
        "gap-1 text-micro font-medium",
        showSpeed ? "bg-(--r-accent-soft) text-(--r-accent)" : "text-(--r-ink-dim)",
      )}
    >
      <Gauge size={13} />
      <span className="figures">{state.playbackRate}×</span>
    </button>
  );

  const expandBtn = onEnterAudioMode && (
    <button
      onClick={() => { closeAll(); onEnterAudioMode(); }}
      title={tr("audio.fullMode")}
      aria-label={tr("audio.fullModeAria")}
      className={cn(ICON_BTN, "text-(--r-ink-dim)")}
    >
      <Expand size={14} />
    </button>
  );

  const settingsBtn = (
    <button
      onClick={() => { setShowSettings((s) => !s); setShowSpeed(false); setShowVolume(false); }}
      title={tr("audio.settings")}
      aria-label={tr("audio.settingsAria")}
      aria-expanded={showSettings}
      className={cn(ICON_BTN, showSettings || scrollSync ? "text-(--r-accent)" : "text-(--r-ink-dim)")}
    >
      <Settings2 size={15} />
    </button>
  );

  const transport = (
    <div className="flex items-center gap-3 touch:gap-2.5">
      <GhostBtn label={tr("prevChapter")} onClick={() => hasPrev && controls.goToChapter(idx - 1)} faded={!hasPrev}>
        <SkipBack size={17} />
      </GhostBtn>

      <GhostBtn label={tr("audio.back10Long")} onClick={() => controls.skip(-10)}>
        <SkipGlyph dir="back" />
      </GhostBtn>

      <button
        onClick={controls.togglePlay}
        aria-label={state.isPlaying ? tr("audio.pause") : tr("audio.play")}
        className="grid size-9 shrink-0 place-items-center rounded-full bg-(--r-accent) text-(--r-on-accent) transition-opacity hover:opacity-85 touch:size-11"
      >
        {state.isPlaying ? <Pause size={15} /> : <Play size={15} />}
      </button>

      <GhostBtn label={tr("audio.forward10Long")} onClick={() => controls.skip(10)}>
        <SkipGlyph dir="forward" />
      </GhostBtn>

      <GhostBtn label={tr("nextChapter")} onClick={() => hasNext && controls.goToChapter(idx + 1)} faded={!hasNext}>
        <SkipForward size={17} />
      </GhostBtn>
    </div>
  );

  const progressRow = (
    <div className="flex items-center gap-2.5">
      <span className="shrink-0 text-micro text-(--r-ink-dim) figures">{fmt(chElapsed)}</span>
      <div className="flex-1">
        <SeekBar
          pct={chPct}
          trackHeight={3}
          touchPadding={10}
          onSeekRatio={(r) => controls.seek(chStart + r * chDur)}
          previewTime={(r) => fmt(r * chDur)}
        />
      </div>
      <span className="shrink-0 text-micro text-(--r-ink-dim) figures">{fmt(chDur)}</span>
    </div>
  );

  return (
    <div
      style={readerVars(t)}
      className={cn(
        "reader-ui reader-float absolute left-1/2 z-50 -translate-x-1/2 rounded-xl",
        "bottom-[calc(1rem+env(safe-area-inset-bottom,0px))]",
        // En móvil apuramos los márgenes: cada px de barra cuenta.
        isPhone ? "w-[min(600px,calc(100%-1.25rem))]" : "w-[min(600px,calc(100%-3rem))]",
      )}
    >
      {/* Volumen flotante (no en móvil: allí el volumen se controla con los
          botones físicos; iOS además ignora audio.volume) */}
      {showVolume && !isPhone && (
        <div className={cn(POPOVER, "left-3.5 flex items-center gap-2 px-3 py-2")}>
          <VolumeX size={12} className="shrink-0 text-(--r-ink-dim)" />
          <input
            type="range" min={0} max={1} step={0.02}
            aria-label={tr("audio.volume")}
            value={volume}
            onChange={(e) => controls.setVolume(Number(e.target.value))}
            className="h-[3px] w-20 cursor-pointer accent-(--r-accent)"
            style={{
              background: `linear-gradient(to right, var(--r-accent) ${volume * 100}%, var(--r-line) ${volume * 100}%)`,
            }}
          />
          <Volume2 size={12} className="shrink-0 text-(--r-ink-dim)" />
        </div>
      )}

      {/* Velocidad */}
      {showSpeed && (
        <div className={cn(POPOVER, "left-3.5 flex gap-0.5 px-1.5 py-[5px]")}>
          {RATES.map((r) => {
            const on = state.playbackRate === r;
            return (
              <button
                key={r}
                onClick={() => { controls.setRate(r); setShowSpeed(false); }}
                aria-pressed={on}
                aria-label={tr("audio.speedValue", { rate: r })}
                className={cn(
                  "rounded-md px-[9px] py-1 text-micro figures transition-colors touch:px-[11px] touch:py-2.5",
                  on ? "bg-(--r-accent-soft) font-semibold text-(--r-accent)" : "text-(--r-ink-soft)",
                )}
              >
                {r}×
              </button>
            );
          })}
        </div>
      )}

      {/* Ajustes */}
      {showSettings && (
        <div className={cn(POPOVER, "right-3.5 flex min-w-[180px] flex-col gap-2.5 px-3.5 py-2.5")}>
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-1.5">
              <Navigation size={12} className={scrollSync ? "text-(--r-accent)" : "text-(--r-ink-dim)"} />
              <span className="text-micro">{tr("audio.followText")}</span>
            </div>
            <button
              onClick={onToggleScrollSync}
              role="switch"
              aria-checked={!!scrollSync}
              aria-label={tr("audio.followTextAria")}
              className={cn(
                "relative h-[18px] w-8 shrink-0 rounded-full transition-colors",
                scrollSync ? "bg-(--r-accent)" : "bg-(--r-ink-ghost)",
              )}
            >
              <span
                className={cn(
                  "absolute top-0.5 size-3.5 rounded-full bg-white shadow-[0_1px_3px_rgb(0_0_0/0.2)] transition-[left] duration-250",
                  scrollSync ? "left-4" : "left-0.5",
                )}
              />
            </button>
          </div>

          {onResetMapping && (
            <button
              onClick={() => { onResetMapping(); closeAll(); }}
              className="py-0.5 text-left text-micro text-(--r-ink-soft) transition-opacity hover:opacity-60 touch:py-2"
            >
              {tr("audio.resetMapping")}
            </button>
          )}

          {/* Desfase de la línea — solo si "seguir" está activo */}
          {scrollSync && onAdjustCursor && (
            <div className="flex items-center justify-between gap-3">
              <span className="text-micro text-(--r-ink-soft)">{tr("audio.line")}</span>
              <div className="flex items-center gap-0.5">
                <button
                  onClick={() => onAdjustCursor(-2)}
                  aria-label={tr("audio.lineEarlier")}
                  className={STEP_BTN}
                >−</button>
                <span
                  className={cn(
                    "min-w-10 text-center text-micro font-semibold figures",
                    cursorOffset !== 0 ? "text-(--r-accent)" : "text-(--r-ink-faint)",
                  )}
                >
                  {cursorOffset > 0 ? `+${cursorOffset}s` : cursorOffset !== 0 ? `${cursorOffset}s` : "0 s"}
                </span>
                <button
                  onClick={() => onAdjustCursor(2)}
                  aria-label={tr("audio.lineLater")}
                  className={STEP_BTN}
                >+</button>
              </div>
            </div>
          )}

          {/* Desvincular: en móvil vive aquí (en la barra no cabe y evita
              toques accidentales); en iPad/escritorio sigue como X en la barra. */}
          {isPhone && (
            <button
              onClick={() => { closeAll(); controls.removeFile(); }}
              className="py-2 text-left text-micro text-(--r-danger) transition-opacity hover:opacity-60"
            >
              {tr("audio.unlinkAria")}
            </button>
          )}
        </div>
      )}

      <div className={cn("flex flex-col px-4 pt-2.5 pb-3", isPhone ? "gap-1" : "gap-2")}>
        {isPhone ? (
          <>
            {/* ── Móvil: transporte / progreso / secundarios ──
                Tres filas: la única forma de que los 5 botones de transporte
                tengan zona pulsable decente en un móvil estrecho. */}
            <div className="flex justify-center">{transport}</div>

            {progressRow}

            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                {speedBtn}
                {statusChips}
              </div>
              <div className="flex items-center gap-1">
                {expandBtn}
                {settingsBtn}
              </div>
            </div>
          </>
        ) : (
          <>
            {/* ── iPad/escritorio · fila 1: izquierda | transporte | derecha ── */}
            <div className="flex items-center">
              <div className="flex flex-1 items-center gap-1.5">
                <button
                  onClick={() => { setShowVolume((s) => !s); setShowSpeed(false); setShowSettings(false); }}
                  aria-label={tr("audio.volume")}
                  aria-expanded={showVolume}
                  className={cn(
                    TOGGLE,
                    showVolume
                      ? "bg-(--r-accent-soft) text-(--r-accent)"
                      : volume === 0 ? "text-(--r-ink-faint)" : "text-(--r-ink-dim)",
                  )}
                >
                  <VolumeIcon size={14} />
                </button>

                {speedBtn}
                {statusChips}
              </div>

              {transport}

              <div className="flex flex-1 items-center justify-end gap-2">
                {expandBtn}
                {settingsBtn}
                <button
                  onClick={controls.removeFile}
                  className="flex p-0.5 text-(--r-ink-faint) transition-opacity hover:opacity-60 touch:p-2.5"
                  title={tr("audio.unlink")}
                  aria-label={tr("audio.unlinkAria")}
                >
                  <X size={12} />
                </button>
              </div>
            </div>

            {/* ── Escritorio · fila 2: progreso ── */}
            {progressRow}
          </>
        )}
      </div>
    </div>
  );
}

/* Clases compartidas. Las variantes `touch:` engordan la zona pulsable en
   pantallas táctiles (iPad incluido) sin agrandar los iconos. */
const TOGGLE =
  "flex items-center rounded-md px-1 py-0.5 transition-colors hover:opacity-75 touch:px-2 touch:py-2.5";
const ICON_BTN = "flex items-center p-[3px] transition-[color,opacity] hover:opacity-70 touch:p-2.5";
const STEP_BTN =
  "px-1.5 text-[15px] leading-none text-(--r-ink-soft) transition-opacity hover:opacity-60 touch:px-3 touch:py-2.5";
const POPOVER = "reader-float absolute bottom-[calc(100%+8px)] rounded-[10px]";

/** Icono de saltar 10 s con la cifra dentro de la flecha. */
function SkipGlyph({ dir }: { dir: "back" | "forward" }) {
  const Icon = dir === "back" ? RotateCcw : RotateCw;
  return (
    <span className="relative inline-flex">
      <Icon size={17} />
      <span
        className={cn(
          "absolute bottom-px text-[5.5px] font-bold leading-none",
          dir === "back" ? "-right-px" : "-left-px",
        )}
      >
        10
      </span>
    </span>
  );
}

function GhostBtn({ onClick, faded, label, children }: {
  onClick?: () => void; faded?: boolean; label: string; children: React.ReactNode;
}) {
  return (
    <button
      onClick={faded ? undefined : onClick}
      // Desactivado de verdad (no solo atenuado) para teclado y lectores
      disabled={faded}
      aria-label={label}
      title={label}
      // En táctil, zona pulsable ~40px sin que el icono crezca.
      className="flex items-center justify-center rounded-full p-[5px] transition-opacity enabled:hover:opacity-50 disabled:cursor-default disabled:opacity-25 touch:p-[11px]"
    >
      {children}
    </button>
  );
}
