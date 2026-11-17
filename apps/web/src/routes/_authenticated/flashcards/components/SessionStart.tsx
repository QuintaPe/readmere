import { useEffect } from "react";
import { ArrowRight, Layers } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Figure, FigureRow } from "@/components/Figure";
import { useTranslation } from "@/i18n";
import { STUDY_MODES, type StudyMode } from "../lib/study-modes";

interface SessionStartProps {
  reviewCount: number;
  newCount: number;
  deck?: { name: string; color: string } | null;
  mode: StudyMode;
  onModeChange: (mode: StudyMode) => void;
  onStart: () => void;
}

// Segundos por tarjeta, a ojo: una repasada se resuelve rápido, una nueva
// pide leer definición y ejemplo.
const SEC_REVIEW = 8;
const SEC_NEW = 15;

/**
 * Portada de la sesión: cuánto hay, cuánto llevará y en qué modo. Antes se
 * entraba directamente en la primera tarjeta y el selector de modo ocupaba
 * sitio encima de cada una.
 */
export default function SessionStart({
  reviewCount,
  newCount,
  deck,
  mode,
  onModeChange,
  onStart,
}: SessionStartProps) {
  const { t } = useTranslation("study");
  const total = reviewCount + newCount;
  const minutes = Math.max(
    1,
    Math.round((reviewCount * SEC_REVIEW + newCount * SEC_NEW) / 60),
  );

  // Intro empieza (salvo que el foco esté en un control que ya lo use)
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key !== "Enter") return;
      if (e.target instanceof HTMLButtonElement) return;
      e.preventDefault();
      onStart();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onStart]);

  return (
    <div className="page page-narrow">
      <div className="rise py-4 sm:py-8">
        <p className="eyebrow flex items-center gap-2">
          {deck ? (
            <>
              <Layers className="h-3.5 w-3.5" style={{ color: deck.color }} />
              {deck.name}
            </>
          ) : (
            t("start.eyebrow")
          )}
        </p>
        <h1 className="mt-3 font-display text-4xl font-medium leading-tight md:text-5xl">
          {t("start.title", { count: total })}
        </h1>

        <FigureRow className="mt-8 max-sm:grid-cols-3 max-sm:divide-x max-sm:[&>*]:px-3 max-sm:[&>*:first-child]:pl-0 max-sm:[&>*:last-child]:pr-0">
          <Figure
            label={
              <span className="flex items-center gap-1.5">
                <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-status-learning" />
                {t("start.figures.review")}
              </span>
            }
            value={reviewCount}
          />
          <Figure
            label={
              <span className="flex items-center gap-1.5">
                <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-status-new" />
                {t("start.figures.new")}
              </span>
            }
            value={newCount}
          />
          <Figure
            label={t("start.figures.time")}
            value={`~${minutes}`}
            unit={t("start.minutes")}
          />
        </FigureRow>

        <fieldset className="mt-10">
          <legend className="font-display text-xl font-medium">
            {t("start.modeTitle")}
          </legend>
          <div role="radiogroup" className="mt-4 grid gap-2 sm:grid-cols-2">
            {STUDY_MODES.map((m) => {
              const checked = mode === m.key;
              return (
                <button
                  key={m.key}
                  type="button"
                  role="radio"
                  aria-checked={checked}
                  onClick={() => onModeChange(m.key)}
                  className={`flex flex-col items-start gap-1 rounded-lg border px-4 py-3 text-left outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring ${
                    checked
                      ? "border-primary bg-primary/[0.06]"
                      : "border-border bg-card hover:border-foreground/30"
                  }`}
                >
                  <span
                    className={`flex items-center gap-2 text-sm font-semibold ${
                      checked ? "text-primary" : ""
                    }`}
                  >
                    <span
                      aria-hidden
                      className={`grid h-3.5 w-3.5 place-items-center rounded-full border ${
                        checked ? "border-primary" : "border-input"
                      }`}
                    >
                      {checked && <span className="h-1.5 w-1.5 rounded-full bg-primary" />}
                    </span>
                    {t(`session.modes.${m.key}`)}
                  </span>
                  <span className="pl-[1.375rem] text-xs leading-snug text-muted-foreground">
                    {t(`session.modeDesc.${m.key}`)}
                  </span>
                </button>
              );
            })}
          </div>
        </fieldset>

        <div className="mt-10 flex flex-col items-center gap-2">
          <Button size="lg" className="w-full gap-2 sm:w-auto sm:px-10" onClick={onStart}>
            {t("start.begin")} <ArrowRight className="h-4 w-4" />
          </Button>
          <span className="text-xs text-muted-foreground touch:hidden">
            {t("start.enterHint")}
          </span>
        </div>
      </div>
    </div>
  );
}
