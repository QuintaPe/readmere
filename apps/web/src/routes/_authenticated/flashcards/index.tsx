import { useState } from "react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Layers, Undo2, ChevronRight } from "lucide-react";
import { useFlashcardSession } from "./hooks/useFlashcardSession";
import {
  STUDY_MODES,
  STUDY_MODE_KEY,
  type StudyMode,
} from "./lib/study-modes";
import SessionComplete from "./components/SessionComplete";
import SessionStart from "./components/SessionStart";
import FlashCard from "./components/FlashCard";
import RatingButtons from "./components/RatingButtons";
import SwipeableCard from "./components/SwipeableCard";
import type { SrsRating } from "@/lib/srs";
import { ProgressRule } from "@/components/ProgressRule";
import { useTranslation } from "@/i18n";

const CHIP =
  "flex items-center gap-1.5 rounded-full border border-border px-2 py-0.5 text-xs text-muted-foreground figures";

function readSavedMode(): StudyMode {
  try {
    const saved = localStorage.getItem(STUDY_MODE_KEY);
    return STUDY_MODES.some((m) => m.key === saved)
      ? (saved as StudyMode)
      : "normal";
  } catch {
    return "normal";
  }
}

export default function FlashcardsPage() {
  // `entered`: el lector ya pasó por la portada de la sesión. Mientras no,
  // los atajos de teclado del hook quedan apagados.
  const [entered, setEntered] = useState(false);
  const {
    deckId,
    deck,
    card,
    cards,
    idx,
    showAnswer,
    setShowAnswer,
    sessionStarted,
    sessionDone,
    sessionAgain,
    sessionLevelUps,
    sessionFailed,
    reviewFailed,
    cramMode,
    lastAction,
    reviewCount,
    newCount,
    allDeckCards,
    loading,
    rate,
    undo,
    advance,
    refetchSession,
    startCram,
  } = useFlashcardSession({ keyboard: entered });
  const { t } = useTranslation("study");

  const [mode, setMode] = useState<StudyMode>(readSavedMode);

  function changeMode(m: StudyMode) {
    setMode(m);
    try {
      localStorage.setItem(STUDY_MODE_KEY, m);
    } catch {
      /* sin almacenamiento: el modo vale solo para esta visita */
    }
  }

  // Ajustes durante el render (patrón documentado de React):
  // · otro mazo → vuelve a mostrarse la portada;
  // · el modo libre se elige desde la pantalla final: no necesita portada.
  const [prevDeckId, setPrevDeckId] = useState(deckId);
  if (deckId !== prevDeckId) {
    setPrevDeckId(deckId);
    setEntered(false);
  }
  if (sessionStarted && cramMode && !entered) setEntered(true);

  if (loading) {
    return (
      <div className="page page-narrow flex flex-col">
        <div className="mb-3 flex items-center justify-between">
          <Skeleton className="h-4 w-28" />
          <Skeleton className="h-4 w-20" />
        </div>
        <Skeleton className="h-1.5 w-full rounded-full" />
        <Skeleton className="mt-6 h-[340px] w-full rounded-lg" />
        <Skeleton className="mt-6 h-11 w-full rounded-md" />
      </div>
    );
  }

  if (!sessionStarted) {
    return (
      <SessionComplete
        cramMode={cramMode}
        sessionDone={sessionDone}
        sessionAgain={sessionAgain}
        sessionLevelUps={sessionLevelUps}
        hasCards={allDeckCards.length > 0 || sessionDone > 0}
        deckId={deckId}
        onRefetch={refetchSession}
        onCram={startCram}
        failedWords={sessionFailed}
        onReviewFailed={reviewFailed}
      />
    );
  }

  if (!entered) {
    return (
      <SessionStart
        reviewCount={reviewCount}
        newCount={newCount}
        deck={deckId ? deck : null}
        mode={mode}
        onModeChange={changeMode}
        onStart={() => setEntered(true)}
      />
    );
  }

  // Valorar con respuesta háptica (donde exista: Android; iOS la ignora):
  // un toque corto al acertar, uno doble al fallar.
  function rateWithFeedback(rating: SrsRating) {
    try {
      navigator.vibrate?.(rating === 0 ? [28, 40, 28] : 14);
    } catch { /* noop */ }
    void rate(rating);
  }

  const progress = idx / cards.length;
  const todayStr = new Date().toISOString().slice(0, 10);
  const alreadyReviewedToday =
    !!card?.lastReviewedAt && card.lastReviewedAt.slice(0, 10) === todayStr;

  return (
    <div className="page page-narrow flex flex-col">
      {deckId && deck && (
        <div className="mb-4 flex items-center gap-2 text-sm">
          <Layers className="h-4 w-4" style={{ color: deck.color }} />
          <span className="font-medium">{deck.name}</span>
          <Link
            to="/flashcards"
            viewTransition
            className="ml-auto text-xs text-muted-foreground hover:text-foreground"
          >
            {t("session.reviewAll")}
          </Link>
        </div>
      )}

      {/* Cabecera mínima: dónde vas y deshacer. El resto, al pie. */}
      <div className="mb-3 flex items-center justify-between">
        <span
          aria-live="polite"
          className="font-display text-lg font-medium figures"
        >
          {idx + 1}
          <span className="text-muted-foreground"> / {cards.length}</span>
        </span>
        <div className="flex items-center gap-3">
          {cramMode && <span className={CHIP}>{t("session.cram")}</span>}
          {lastAction && (
            <button
              onClick={undo}
              title={t("session.undoTitle")}
              className="flex items-center gap-1 rounded-md px-2 py-1 text-xs text-muted-foreground transition-colors hover:bg-accent hover:text-foreground touch:py-2"
            >
              <Undo2 className="h-3.5 w-3.5" /> {t("session.undo")}
            </button>
          )}
        </div>
      </div>

      <ProgressRule value={progress * 100} label={t("session.progress")} />

      <SwipeableCard
        enabled={showAnswer && !alreadyReviewedToday}
        onSwipe={(dir) => rateWithFeedback(dir === "right" ? 2 : 0)}
      >
        <div className={showAnswer ? "card-flip" : "card-deal"}>
          <FlashCard
            card={card}
            showAnswer={showAnswer}
            onReveal={() => setShowAnswer(true)}
            mode={mode}
          />
        </div>
      </SwipeableCard>

      {!showAnswer ? (
        <Button
          size="lg"
          className="mt-6 gap-2"
          onClick={() => setShowAnswer(true)}
        >
          {t("session.showAnswer")} <ChevronRight className="h-4 w-4" />
        </Button>
      ) : alreadyReviewedToday ? (
        <Button
          size="lg"
          variant="outline"
          className="mt-6 gap-2"
          onClick={advance}
        >
          {t("session.next")} <ChevronRight className="h-4 w-4" />
        </Button>
      ) : (
        <>
          <RatingButtons card={card} onRate={rateWithFeedback} />
          <p className="mt-3 hidden text-center text-xs text-muted-foreground touch:block">
            {t("swipeHint")}
          </p>
        </>
      )}

      {/* Pie: el estado de la sesión, en segundo plano */}
      <div className="mt-8 flex flex-wrap items-center justify-center gap-2 border-t border-border pt-4">
        {!cramMode && reviewCount > 0 && (
          <span className={CHIP}>
            <span className="h-1.5 w-1.5 rounded-full bg-status-learning" />
            {t("session.review", { count: reviewCount })}
          </span>
        )}
        {!cramMode && newCount > 0 && (
          <span className={CHIP}>
            <span className="h-1.5 w-1.5 rounded-full bg-status-new" />
            {t("session.new", { count: newCount })}
          </span>
        )}
        {sessionDone > 0 && (
          <span className={CHIP}>
            {t("session.done", { count: sessionDone })}
            {sessionAgain > 0 && (
              <span
                className="text-destructive"
                aria-label={t("session.failedAria", { count: sessionAgain })}
              >
                · {sessionAgain} ✗
              </span>
            )}
          </span>
        )}
        {sessionLevelUps > 0 && (
          <span className={CHIP}>
            {t("session.levelUps", { count: sessionLevelUps })}
          </span>
        )}
      </div>
      <p className="mt-3 text-center text-micro text-muted-foreground touch:hidden">
        {t("session.keys")} · {t(`session.modes.${mode}`)}
      </p>
    </div>
  );
}
