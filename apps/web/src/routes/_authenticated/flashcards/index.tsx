import { useState } from "react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Sparkles, Layers, Undo2, ChevronRight } from "lucide-react";
import { useFlashcardSession } from "./hooks/useFlashcardSession";
import {
  STUDY_MODES,
  STUDY_MODE_KEY,
  type StudyMode,
} from "./lib/study-modes";
import SessionComplete from "./components/SessionComplete";
import FlashCard from "./components/FlashCard";
import RatingButtons from "./components/RatingButtons";
import SwipeableCard from "./components/SwipeableCard";
import type { SrsRating } from "@/lib/srs";
import { ProgressRule } from "@/components/ProgressRule";
import { useTranslation } from "@/i18n";

const CHIP =
  "flex items-center gap-1.5 rounded-full border border-border px-2 py-0.5 text-xs text-muted-foreground figures";

export default function FlashcardsPage() {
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
  } = useFlashcardSession();
  const { t } = useTranslation("study");

  const [mode, setMode] = useState<StudyMode>(() => {
    const saved = localStorage.getItem(STUDY_MODE_KEY);
    return STUDY_MODES.some((m) => m.key === saved)
      ? (saved as StudyMode)
      : "normal";
  });

  function changeMode(m: StudyMode) {
    setMode(m);
    localStorage.setItem(STUDY_MODE_KEY, m);
  }

  if (loading) {
    return (
      <div className="mx-auto flex max-w-2xl flex-col px-4 py-6 sm:px-6 sm:py-8">
        <div className="mb-3 flex items-center justify-between">
          <Skeleton className="h-4 w-28" />
          <Skeleton className="h-4 w-20" />
        </div>
        <Skeleton className="h-1.5 w-full rounded-full" />
        <Skeleton className="mt-6 h-[340px] w-full rounded-lg" />
        <Skeleton className="mt-6 h-12 w-full rounded-xl" />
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
    <div className="mx-auto flex max-w-2xl flex-col px-4 py-6 sm:px-6 sm:py-8">
      {deckId && deck && (
        <div className="mb-4 flex items-center gap-2 text-sm">
          <Layers className="h-4 w-4" style={{ color: deck.color }} />
          <span className="font-medium">{deck.name}</span>
          <Link
            to="/flashcards"
            viewTransition
            className="ml-auto text-xs text-muted-foreground hover:text-foreground"
          >
            Repasar todo →
          </Link>
        </div>
      )}

      <div className="mb-3 flex items-center justify-between text-sm text-muted-foreground">
        <div className="flex items-center gap-3">
          <span className="font-display text-lg font-medium text-foreground figures">
            {idx + 1}
            <span className="text-muted-foreground"> / {cards.length}</span>
          </span>
          {cramMode && <span className={CHIP}>Modo libre</span>}
          {!cramMode && reviewCount > 0 && (
            <span className={CHIP}>
              <span className="h-1.5 w-1.5 rounded-full bg-status-learning" />
              {reviewCount} repaso
            </span>
          )}
          {!cramMode && newCount > 0 && (
            <span className={CHIP}>
              <span className="h-1.5 w-1.5 rounded-full bg-status-new" />
              {newCount} nueva
            </span>
          )}
          {sessionLevelUps > 0 && (
            <span className={CHIP}>↑ {sessionLevelUps} nivel</span>
          )}
        </div>
        <div className="flex items-center gap-2">
          {lastAction && (
            <button
              onClick={undo}
              title="Deshacer última valoración (Ctrl+Z)"
              className="flex items-center gap-1 rounded-lg border border-border bg-muted/50 px-2 py-0.5 text-xs text-muted-foreground transition-colors hover:text-foreground"
            >
              <Undo2 className="h-3 w-3" /> Deshacer
            </button>
          )}
          <span className="flex items-center gap-1">
            <Sparkles className="h-3 w-3 text-primary" /> {sessionDone} hechas
            {sessionAgain > 0 && (
              <span className="ml-1 text-destructive">· {sessionAgain} ✗</span>
            )}
          </span>
        </div>
      </div>

      <ProgressRule value={progress * 100} label="Progreso de la sesión" />

      <div
        role="group"
        aria-label="Modo de estudio"
        className="mt-5 flex justify-center gap-1 rounded-lg border border-border bg-muted p-1"
      >
        {STUDY_MODES.map((m) => (
          <button
            key={m.key}
            aria-pressed={mode === m.key}
            onClick={() => changeMode(m.key)}
            className={`flex-1 rounded-md px-3 py-1.5 text-xs font-medium transition-colors touch:py-2.5 ${
              mode === m.key
                ? "bg-card text-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            {m.label}
          </button>
        ))}
      </div>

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
          Mostrar respuesta <ChevronRight className="h-4 w-4" />
        </Button>
      ) : alreadyReviewedToday ? (
        <Button
          size="lg"
          variant="outline"
          className="mt-6 gap-2"
          onClick={advance}
        >
          Siguiente <ChevronRight className="h-4 w-4" />
        </Button>
      ) : (
        <>
          <RatingButtons card={card} onRate={rateWithFeedback} />
          <p className="mt-3 hidden text-center text-xs text-muted-foreground touch:block">
            {t("swipeHint")}
          </p>
        </>
      )}
    </div>
  );
}
