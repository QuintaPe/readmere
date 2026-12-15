import { useState, useEffect, useRef } from "react";
import { Check, X } from "lucide-react";
import { srsToLevel, levelColor } from "@/lib/srs";
import {
  clozeSentence,
  normalizeAnswer,
  effectiveMode,
  type StudyMode,
} from "../lib/study-modes";
import type { Word } from "@/types";
import { Trans, useTranslation } from "@/i18n";

const HEADWORD =
  "font-display text-4xl font-medium leading-[1.05] text-balance sm:text-6xl";
const ANSWER =
  "font-display text-2xl font-medium text-primary text-balance sm:text-3xl mb-3";

interface FlashCardProps {
  card: Word;
  showAnswer: boolean;
  onReveal: () => void;
  mode: StudyMode;
}

export default function FlashCard({
  card,
  showAnswer,
  onReveal,
  mode: requestedMode,
}: FlashCardProps) {
  const mode = effectiveMode(card, requestedMode);
  const [typed, setTyped] = useState("");
  const [submitted, setSubmitted] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  const { t } = useTranslation("study");

  // Tarjeta o modo nuevos → limpiar lo escrito. Ajuste durante el render
  // (patrón documentado de React), no setState síncrono en un efecto.
  const resetKey = `${card.id}|${mode}`;
  const [prevResetKey, setPrevResetKey] = useState(resetKey);
  if (resetKey !== prevResetKey) {
    setPrevResetKey(resetKey);
    setTyped("");
    setSubmitted("");
  }

  // El foco sí es un efecto: toca el DOM.
  useEffect(() => {
    if (mode === "typing") inputRef.current?.focus();
  }, [card.id, mode]);

  const lv = srsToLevel(card.srsInterval, card.srsReps);
  const color = levelColor(lv);
  const levelKey =
    lv === 1
      ? "new"
      : lv <= 3
        ? "starting"
        : lv <= 6
          ? "learning"
          : lv <= 9
            ? "almost"
            : "mastered";
  const levelLabel = t(`card.levels.${levelKey}`);

  const typedCorrect =
    normalizeAnswer(submitted) === normalizeAnswer(card.term);

  function submitTyped() {
    setSubmitted(typed);
    inputRef.current?.blur();
    onReveal();
  }

  const cloze = card.example ? clozeSentence(card.example, card.term) : null;

  // Cara frontal según el modo
  const front =
    mode === "normal" ? (
      <>
        <div className={HEADWORD}>{card.term}</div>
        {card.language && <div className="eyebrow mt-3">{card.language}</div>}
      </>
    ) : mode === "cloze" ? (
      <>
        <div className="prose-reading text-xl italic sm:text-2xl">
          «{cloze}»
        </div>
        {card.translation && (
          <div className="mt-4 text-sm text-muted-foreground">
            {t("card.hint", { text: card.translation })}
          </div>
        )}
      </>
    ) : (
      // reverse y typing muestran la traducción como pregunta
      <>
        <div className={HEADWORD}>{card.translation}</div>
        {card.partOfSpeech && (
          <div className="prose-reading mt-2 text-sm italic text-muted-foreground">
            {card.partOfSpeech}
          </div>
        )}
      </>
    );

  const details = (
    <>
      {card.definition && (
        <p className="prose-reading mx-auto max-w-md text-reading text-muted-foreground">
          {card.definition}
        </p>
      )}
      {card.example && (
        <p className="prose-reading mx-auto mt-3 max-w-md border-l-2 border-highlight pl-3 text-left text-reading italic text-foreground/80">
          {card.example}
        </p>
      )}
    </>
  );

  // Cara trasera: en clásico la respuesta es la traducción; en el resto, el término
  const back =
    mode === "normal" ? (
      <>
        <div className={ANSWER}>{card.translation || "—"}</div>
        {details}
      </>
    ) : (
      <>
        {mode === "typing" && (
          <div
            className={`mx-auto mb-4 flex w-fit items-center gap-2 rounded-full border px-3 py-1 text-sm font-medium ${
              typedCorrect
                ? "border-success/40 text-success"
                : "border-destructive/40 text-destructive"
            }`}
          >
            {typedCorrect ? (
              <>
                <Check className="h-4 w-4" /> {t("card.correct")}
              </>
            ) : (
              <>
                <X className="h-4 w-4" />{" "}
                {t("card.typed", { text: submitted || t("card.nothing") })}
              </>
            )}
          </div>
        )}
        <div className={ANSWER}>{card.term}</div>
        {card.phonetic && (
          <div className="mb-3 text-sm text-muted-foreground">
            {card.phonetic}
          </div>
        )}
        {details}
      </>
    );

  const canFlip = !showAnswer && mode !== "typing";

  return (
    // Una ficha de papel: esquina con el nivel, palabra grande en Fraunces y
    // la respuesta bajo un filete, como el reverso escrito a mano. Asoma por
    // debajo el resto del taco de fichas.
    <div className="relative mt-6 pb-3">
      <div
        aria-hidden
        className="card-elevated absolute inset-x-6 bottom-0 top-3 rotate-[1.2deg] rounded-lg opacity-60"
      />
      <div
        aria-hidden
        className="card-elevated absolute inset-x-3 bottom-1.5 top-1.5 -rotate-[0.8deg] rounded-lg opacity-80"
      />
      <div
        role={canFlip ? "button" : undefined}
        tabIndex={canFlip ? 0 : undefined}
        aria-label={canFlip ? t("session.showAnswer") : undefined}
        className={`card-elevated relative flex min-h-[340px] flex-col items-center justify-center rounded-lg px-6 py-12 text-center outline-none sm:px-12 ${
          canFlip
            ? "cursor-pointer focus-visible:ring-2 focus-visible:ring-ring"
            : ""
        }`}
        onClick={() => canFlip && onReveal()}
      >
        <div className="absolute left-5 top-4 flex items-center gap-2 text-micro text-muted-foreground figures">
          <span
            aria-hidden
            className="h-2 w-2 rounded-full"
            style={{ background: color }}
          />
          {t("card.level", { level: lv, label: levelLabel })}
        </div>

        {front}

        {showAnswer ? (
          <div
            key={card.id}
            className="popup-rise mt-8 w-full border-t border-border pt-7"
          >
            {back}
          </div>
        ) : mode === "typing" ? (
          <div
            className="mt-8 flex w-full max-w-xs items-center gap-2"
            onClick={(e) => e.stopPropagation()}
          >
            <input
              ref={inputRef}
              value={typed}
              onChange={(e) => setTyped(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") submitTyped();
              }}
              placeholder={t("card.typePlaceholder")}
              aria-label={t("card.typeLabel")}
              className="h-11 flex-1 border-0 border-b-2 border-border bg-transparent px-2 text-center font-display text-xl outline-none transition-colors placeholder:font-sans placeholder:text-sm placeholder:text-muted-foreground focus:border-primary"
              autoFocus
            />
          </div>
        ) : (
          <div className="mt-8 flex items-center gap-1 text-xs text-muted-foreground">
            {/* En táctil no hay teclado: la tarjeta se voltea tocándola. */}
            <span className="touch:hidden flex items-center gap-1">
              <Trans
                t={t}
                i18nKey="card.pressSpace"
                components={{
                  kbd: (
                    <kbd className="mx-1 rounded border border-border bg-muted px-1.5 py-0.5 text-xs" />
                  ),
                }}
              />
            </span>
            <span className="hidden touch:inline">{t("card.tapToSee")}</span>
          </div>
        )}
      </div>
    </div>
  );
}
