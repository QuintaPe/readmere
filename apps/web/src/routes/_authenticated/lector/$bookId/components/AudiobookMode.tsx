import {
  Play, Pause, SkipBack, SkipForward, RotateCcw, RotateCw,
  Headphones, ChevronDown, Gauge, Volume2, VolumeX, Volume1, Moon,
} from "lucide-react";
import { useEffect, useState } from "react";
import type { AudiobookState, AudiobookControls } from "../hooks/useAudiobook";
import type { SleepTimer } from "../hooks/useSleepTimer";
import { sleepTimerLabel } from "../hooks/useSleepTimer";
import SeekBar from "./SeekBar";
import type { ReaderThemeColors } from "@/types/reader";
import { cn, isTouchDevice } from "@/lib/utils";
import { readerVars } from "../lib/reader-theme";
import { useTranslation } from "@/i18n";
import { useIsPhone } from "@/hooks/use-mobile";

// Modo solo audiolibro: reproductor a pantalla completa (portada, capítulo,
// transporte, velocidad, volumen) + temporizador de autoapagado. El audio es
// el mismo <audio> de useAudiobook: entrar/salir del modo no corta la
// reproducción.

interface Props {
  state: AudiobookState;
  controls: AudiobookControls;
  theme: ReaderThemeColors;
  bookTitle?: string | null;
  coverPath?: string | null;
  aiChapterTitles?: string[];
  sleepTimer: SleepTimer;
  onExit: () => void;
}

const RATES = [0.75, 1, 1.25, 1.5, 1.75, 2];
const SLEEP_MINUTES = [10, 15, 30, 45, 60];

function fmt(s: number) {
  if (!isFinite(s) || s < 0) return "0:00";
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = Math.floor(s % 60);
  return h > 0
    ? `${h}:${String(m).padStart(2, "0")}:${String(sec).padStart(2, "0")}`
    : `${m}:${String(sec).padStart(2, "0")}`;
}

type Popup = "none" | "speed" | "volume" | "sleep";

export default function AudiobookMode({
  state, controls, theme: t,
  bookTitle, coverPath, aiChapterTitles = [],
  sleepTimer, onExit,
}: Props) {
  const isPhone = useIsPhone();
  const { t: tr } = useTranslation("reader");
  const [popup, setPopup] = useState<Popup>("none");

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
  const totalPct = state.duration > 0
    ? Math.min(100, (state.currentTime / state.duration) * 100)
    : 0;

  const hasChapters = state.chapters.length > 0;
  const hasPrev = idx > 0;
  const hasNext = idx < state.chapters.length - 1;

  const timerLabel = sleepTimerLabel(
    sleepTimer.timer,
    tr("audio.endOfChapterShort"),
  );

  // Esc sale del modo; espacio pausa/reanuda. En captura y cortando la
  // propagación para que el mapa de teclas del lector (Esc = salir de
  // pantalla completa) no reaccione también.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA") return;
      if (e.key === "Escape") {
        e.stopImmediatePropagation();
        onExit();
      } else if (e.key === " ") {
        e.preventDefault();
        e.stopImmediatePropagation();
        controls.togglePlay();
      }
    };
    window.addEventListener("keydown", onKey, { capture: true });
    return () => window.removeEventListener("keydown", onKey, { capture: true });
  });

  return (
    <div
      className="reader-ui fixed inset-0 z-[130] flex flex-col bg-(--r-paper)"
      style={readerVars(t)}
      onClick={() => popup !== "none" && setPopup("none")}
    >
      {/* ── Cabecera (bajo el notch en iPhone: respeta el inset superior) ── */}
      <div className="flex shrink-0 items-center justify-between px-[18px] pt-[max(14px,env(safe-area-inset-top,0px))] pb-3.5">
        <button
          onClick={onExit}
          title={
            isTouchDevice
              ? tr("audio.backToReading")
              : tr("audio.backToReadingEsc")
          }
          className="flex items-center gap-1.5 rounded-full border border-(--r-line) px-2.5 py-1.5 text-xs font-medium text-(--r-ink-dim) transition-opacity hover:opacity-60 touch:px-3.5 touch:py-2.5"
        >
          <ChevronDown size={14} />
          <span>{tr("audio.backToReading")}</span>
        </button>

        {timerLabel && (
          <button
            onClick={(e) => { e.stopPropagation(); setPopup(popup === "sleep" ? "none" : "sleep"); }}
            title={tr("audio.timerActive")}
            className="flex items-center gap-1.5 rounded-full border border-(--r-accent-line) bg-(--r-accent-soft) px-3 py-1.5 text-xs font-semibold text-(--r-accent) figures transition-opacity hover:opacity-75"
          >
            <Moon size={13} />
            {timerLabel}
          </button>
        )}
      </div>

      {/* ── Portada + títulos ── */}
      <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-[22px] px-6">
        {coverPath ? (
          <img
            src={coverPath}
            alt={bookTitle ?? ""}
            className="max-h-[min(42vh,380px)] max-w-[70vw] rounded-md object-cover shadow-[0_24px_60px_-18px_rgb(0_0_0/0.5)]"
          />
        ) : (
          // Portada tipográfica de reserva, como en la Biblioteca
          <div className="flex aspect-[2/3] h-[min(42vh,380px)] max-w-[70vw] flex-col items-center justify-center gap-3 rounded-md border border-(--r-line) bg-(--r-wash) p-4 text-center">
            <Headphones size={34} className="text-(--r-accent)" />
            <span className="font-display text-base font-medium text-(--r-ink-soft) text-balance">
              {bookTitle ?? state.fileName}
            </span>
          </div>
        )}

        <div className="max-w-[min(560px,90vw)] text-center">
          <p className="mb-1 truncate font-display text-xl font-medium">
            {bookTitle ?? state.fileName ?? tr("audio.audiobook")}
          </p>
          <p className="truncate text-sm text-(--r-ink-dim)">
            {chTitle || state.fileName}
            {hasChapters && (
              <span className="figures">
                {"  ·  "}{idx + 1} / {state.chapters.length}
              </span>
            )}
          </p>
        </div>
      </div>

      {/* ── Controles ── */}
      <div
        className="mx-auto flex w-[min(560px,calc(100%-3rem))] shrink-0 flex-col gap-[18px] pb-[max(28px,env(safe-area-inset-bottom))]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Barra de progreso del capítulo */}
        <div className="flex flex-col gap-1.5">
          <SeekBar
            pct={chPct}
            trackHeight={5}
            thumbAlways
            onSeekRatio={(r) => controls.seek(chStart + r * chDur)}
            previewTime={(r) => fmt(r * chDur)}
          />
          <div className="flex justify-between text-micro text-(--r-ink-dim) figures">
            <span>{fmt(chElapsed)}</span>
            {hasChapters && state.duration > 0 && (
              <span className="text-(--r-ink-faint)">
                total {fmt(state.currentTime)} / {fmt(state.duration)} · {Math.round(totalPct)} %
              </span>
            )}
            <span>{fmt(chDur)}</span>
          </div>
        </div>

        {/* Transporte. En táctil el hueco cede con el ancho: en un móvil de
            320-375px los cinco botones con su zona pulsable no caben con 26px. */}
        <div className="flex items-center justify-center gap-[26px] touch:gap-[clamp(6px,3vw,26px)]">
          <BigGhost onClick={() => hasPrev && controls.goToChapter(idx - 1)} faded={!hasPrev || !hasChapters} title={tr("prevChapter")}>
            <SkipBack size={22} />
          </BigGhost>

          <BigGhost onClick={() => controls.skip(-10)} title={tr("audio.back10")}>
            <BigSkipGlyph dir="back" />
          </BigGhost>

          <button
            onClick={controls.togglePlay}
            title={
              isTouchDevice
                ? state.isPlaying ? tr("audio.pause") : tr("audio.play")
                : state.isPlaying ? tr("audio.pauseKey") : tr("audio.playKey")
            }
            className="grid size-16 shrink-0 place-items-center rounded-full bg-(--r-accent) text-(--r-on-accent) shadow-[0_8px_20px_-10px_rgb(0_0_0/0.5)] transition-[opacity,transform] hover:opacity-90 active:scale-95"
          >
            {state.isPlaying ? <Pause size={26} /> : <Play size={26} className="ml-[3px]" />}
          </button>

          <BigGhost onClick={() => controls.skip(10)} title={tr("audio.forward10")}>
            <BigSkipGlyph dir="forward" />
          </BigGhost>

          <BigGhost onClick={() => hasNext && controls.goToChapter(idx + 1)} faded={!hasNext || !hasChapters} title={tr("nextChapter")}>
            <SkipForward size={22} />
          </BigGhost>
        </div>

        {/* Velocidad · volumen · temporizador */}
        <div className="flex items-center justify-center gap-3.5">

          {/* Velocidad */}
          <div className="relative">
            {popup === "speed" && (
              <PopupCard>
                {RATES.map((r) => {
                  const on = state.playbackRate === r;
                  return (
                    <button
                      key={r}
                      onClick={() => { controls.setRate(r); setPopup("none"); }}
                      className={cn(
                        "rounded-md px-2.5 py-[5px] text-xs figures transition-colors touch:px-3 touch:py-2.5",
                        on ? "bg-(--r-accent-soft) font-semibold text-(--r-accent)" : "text-(--r-ink-soft)",
                      )}
                    >
                      {r}×
                    </button>
                  );
                })}
              </PopupCard>
            )}
            <PillBtn
              active={popup === "speed"}
              onClick={() => setPopup(popup === "speed" ? "none" : "speed")}
              title={tr("audio.speed")}
            >
              <Gauge size={14} />
              <span className="figures">{state.playbackRate}×</span>
            </PillBtn>
          </div>

          {/* Volumen — no en móvil: allí se usan los botones físicos
              (iOS además ignora los cambios de audio.volume). */}
          {!isPhone && (
            <div className="relative">
              {popup === "volume" && (
                <PopupCard>
                  <VolumeX size={12} className="shrink-0 text-(--r-ink-dim)" />
                  <input
                    type="range" min={0} max={1} step={0.02}
                    aria-label={tr("audio.volume")}
                    value={volume}
                    onChange={(e) => controls.setVolume(Number(e.target.value))}
                    className="h-[3px] w-[110px] cursor-pointer accent-(--r-accent) touch:h-1.5 touch:w-[150px]"
                    style={{
                      background: `linear-gradient(to right, var(--r-accent) ${volume * 100}%, var(--r-line) ${volume * 100}%)`,
                    }}
                  />
                  <Volume2 size={12} className="shrink-0 text-(--r-ink-dim)" />
                </PopupCard>
              )}
              <PillBtn
                active={popup === "volume"}
                onClick={() => setPopup(popup === "volume" ? "none" : "volume")}
                title={tr("audio.volume")}
              >
                <VolumeIcon size={14} />
              </PillBtn>
            </div>
          )}

          {/* Temporizador de apagado */}
          <div className="relative">
            {popup === "sleep" && (
              <PopupCard column>
                <span className="px-1 py-0.5 text-micro font-semibold uppercase tracking-[0.22em] text-(--r-ink-dim)">{tr("audio.sleepIn")}</span>
                {SLEEP_MINUTES.map((m) => (
                  <SleepOption
                    key={m}
                    active={sleepTimer.timer.mode === "minutes" && sleepTimer.timer.totalSec === m * 60}
                    onClick={() => { sleepTimer.startMinutes(m); setPopup("none"); }}
                  >
                    {tr("audio.minutes", { count: m })}
                  </SleepOption>
                ))}
                <SleepOption
                  active={sleepTimer.timer.mode === "chapter"}
                  disabled={!hasChapters}
                  onClick={() => { sleepTimer.startEndOfChapter(); setPopup("none"); }}
                >
                  {tr("audio.endOfChapter")}
                </SleepOption>
                {sleepTimer.timer.mode !== "off" && (
                  <SleepOption danger onClick={() => { sleepTimer.cancel(); setPopup("none"); }}>
                    {tr("audio.disable")}
                  </SleepOption>
                )}
              </PopupCard>
            )}
            <PillBtn
              active={popup === "sleep" || sleepTimer.timer.mode !== "off"}
              onClick={() => setPopup(popup === "sleep" ? "none" : "sleep")}
              title={tr("audio.sleepTimer")}
            >
              <Moon size={14} />
              {timerLabel && <span className="figures">{timerLabel}</span>}
            </PillBtn>
          </div>
        </div>
      </div>
    </div>
  );
}

/** Icono de saltar 10 s (tamaño grande) con la cifra dentro de la flecha. */
function BigSkipGlyph({ dir }: { dir: "back" | "forward" }) {
  const Icon = dir === "back" ? RotateCcw : RotateCw;
  return (
    <span className="relative inline-flex">
      <Icon size={24} />
      <span
        className={cn(
          "absolute bottom-[3px] text-[7px] font-bold leading-none",
          dir === "back" ? "right-px" : "left-px",
        )}
      >
        10
      </span>
    </span>
  );
}

function BigGhost({ onClick, faded, title, children }: {
  onClick?: () => void; faded?: boolean; title?: string; children: React.ReactNode;
}) {
  return (
    <button
      onClick={faded ? undefined : onClick}
      disabled={faded}
      title={title}
      aria-label={title}
      // En táctil, zona pulsable ~44px sin agrandar el icono.
      className="flex items-center justify-center rounded-full p-2 transition-opacity enabled:hover:opacity-50 disabled:cursor-default disabled:opacity-15 touch:p-2.5"
    >
      {children}
    </button>
  );
}

function PillBtn({ active, onClick, title, children }: {
  active?: boolean; onClick: () => void; title?: string; children: React.ReactNode;
}) {
  return (
    <button
      onClick={(e) => { e.stopPropagation(); onClick(); }}
      title={title}
      aria-label={title}
      aria-expanded={active}
      className={cn(
        "flex items-center gap-[5px] rounded-full border px-[13px] py-[7px] text-xs font-medium transition-[color,background-color,opacity] hover:opacity-75 touch:px-4 touch:py-[11px]",
        active
          ? "border-(--r-accent-line) bg-(--r-accent-soft) text-(--r-accent)"
          : "border-(--r-line) bg-(--r-wash) text-(--r-ink-soft)",
      )}
    >
      {children}
    </button>
  );
}

function PopupCard({ column, children }: { column?: boolean; children: React.ReactNode }) {
  return (
    <div
      onClick={(e) => e.stopPropagation()}
      className={cn(
        "reader-float absolute bottom-[calc(100%+10px)] left-1/2 z-10 flex -translate-x-1/2 rounded-xl p-2",
        column ? "min-w-40 flex-col items-stretch gap-0.5" : "items-center gap-2 px-3",
      )}
    >
      {children}
    </div>
  );
}

function SleepOption({ active, disabled, danger, onClick, children }: {
  active?: boolean; disabled?: boolean; danger?: boolean;
  onClick: () => void; children: React.ReactNode;
}) {
  return (
    <button
      onClick={disabled ? undefined : onClick}
      disabled={disabled}
      aria-pressed={danger ? undefined : !!active}
      className={cn(
        "rounded-md px-2.5 py-1.5 text-left text-xs transition-opacity enabled:hover:opacity-75 disabled:cursor-default touch:px-3 touch:py-[11px]",
        danger
          ? "text-(--r-danger)"
          : active
            ? "bg-(--r-accent-soft) font-semibold text-(--r-accent)"
            : disabled ? "text-(--r-ink-ghost)" : "text-(--r-ink-soft)",
      )}
    >
      {children}
    </button>
  );
}
