import { Link } from "react-router-dom";
import { Button, buttonVariants } from "@/components/ui/button";
import { EmptyState } from "@/components/EmptyState";
import { Figure, FigureRow } from "@/components/Figure";
import { RotateCcw, Sparkles, BookOpen, ArrowUpRight } from "lucide-react";
import type { Word } from "@/types";
import { useTranslation } from "@/i18n";

interface SessionCompleteProps {
  cramMode: boolean;
  sessionDone: number;
  sessionAgain: number;
  sessionLevelUps: number;
  hasCards: boolean;
  deckId: string | null;
  onRefetch: () => void;
  onCram: () => void;
  /** Palabras falladas en la sesión que acaba de terminar. */
  failedWords?: Word[];
  onReviewFailed?: () => void;
}

export default function SessionComplete({
  cramMode,
  sessionDone,
  sessionAgain,
  sessionLevelUps,
  hasCards,
  deckId,
  onRefetch,
  onCram,
  failedWords = [],
  onReviewFailed,
}: SessionCompleteProps) {
  const { t } = useTranslation("study");
  // Llegar sin nada pendiente (sin haber repasado) no es terminar una sesión
  const idle = sessionDone === 0 && !cramMode;
  // Sin una sola tarjeta y sin sesión hecha no hay nada que celebrar: guiar
  // al lector en vez de mostrar un "Todo al día" engañoso.
  if (!hasCards && sessionDone === 0) {
    return (
      <div className="page page-narrow">
        <div className="py-8 sm:py-14">
          <EmptyState
            variant="plain"
            headingLevel="h1"
            title={t("summary.noCards")}
            actions={
              deckId ? (
                <Link
                  to="/vocabulario"
                  viewTransition
                  className={buttonVariants()}
                >
                  {t("summary.goVocab")}
                </Link>
              ) : (
                <Link
                  to="/lector"
                  viewTransition
                  className={buttonVariants({ className: "gap-2" })}
                >
                  <BookOpen className="h-4 w-4" /> {t("summary.goLibrary")}
                </Link>
              )
            }
          >
            {deckId ? t("summary.noCardsDeck") : t("summary.noCardsBody")}
          </EmptyState>
        </div>
      </div>
    );
  }

  return (
    <div className="page page-narrow">
      <div className="rise flex flex-col items-center py-8 text-center sm:py-14">
        <span aria-hidden className="asterism">
        ⁂
        </span>
        {/* Sin sesión hecha no es un "fin de sesión": se explica qué pasa */}
        <p className="eyebrow mt-6">
          {idle ? t("summary.idleEyebrow") : t("summary.eyebrow")}
        </p>
        <h1 className="mt-3 font-display text-4xl font-medium leading-tight md:text-5xl">
          {cramMode ? t("summary.freeDone") : t("summary.allDone")}
        </h1>
        {idle && (
          <p className="mt-4 max-w-sm text-sm leading-relaxed text-muted-foreground">
            {t("summary.idleBody")}
          </p>
        )}

        {sessionDone > 0 && (
          <FigureRow className="mt-10 w-full text-left">
            <Figure label={t("summary.reviewed")} value={sessionDone} />
            <Figure
              label={t("summary.failed")}
              value={sessionAgain}
              tone={sessionAgain > 0 ? "destructive" : "default"}
            />
            <Figure
              label={t("summary.levelUps")}
              value={sessionLevelUps}
              tone={sessionLevelUps > 0 ? "primary" : "default"}
            />
          </FigureRow>
        )}

        {failedWords.length > 0 && (
          <section
            aria-labelledby="failed-title"
            className="mt-10 w-full text-left"
          >
            <div className="flex items-baseline justify-between gap-4">
              <h2 id="failed-title" className="font-display text-xl font-medium">
                {t("summary.toStrengthen")}
              </h2>
              <span className="text-xs text-muted-foreground figures">
                {t("summary.failedCount", { count: failedWords.length })}
              </span>
            </div>
            <ul className="mt-3 divide-y divide-border border-y border-border">
              {failedWords.map((w) => (
                <li key={w.id}>
                  <Link
                    to={`/vocabulario?word=${w.id}`}
                    viewTransition
                    className="group flex items-baseline gap-3 py-3 outline-none focus-visible:bg-accent"
                  >
                    <span className="shrink-0 font-display text-lg font-medium group-hover:text-primary">
                      {w.term}
                    </span>
                    <span className="prose-reading min-w-0 flex-1 truncate text-reading text-muted-foreground">
                      {w.translation || "—"}
                    </span>
                    <ArrowUpRight className="h-4 w-4 shrink-0 self-center text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100" />
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}

        <div className="mt-10 flex flex-wrap justify-center gap-2">
          {failedWords.length > 0 && onReviewFailed && (
            <Button onClick={onReviewFailed} className="gap-2">
              <RotateCcw className="h-4 w-4" />
              {t("summary.reviewFailed", { count: failedWords.length })}
            </Button>
          )}
          {hasCards && (
            <Button
              onClick={onRefetch}
              variant={failedWords.length > 0 || idle ? "outline" : "default"}
              className="gap-2"
            >
              <RotateCcw className="h-4 w-4" /> {t("summary.again")}
            </Button>
          )}
          {hasCards && (
            <Button variant={idle ? "default" : "secondary"} onClick={onCram} className={idle ? "order-first gap-2" : "gap-2"}>
              <Sparkles className="h-4 w-4" /> {t("summary.free")}
            </Button>
          )}
          <Link
            to="/vocabulario"
            viewTransition
            className={buttonVariants({ variant: "outline" })}
          >
            {t("summary.seeVocab")}
          </Link>
          {deckId && (
            <Link
              to="/flashcards"
              viewTransition
              className={buttonVariants({ variant: "outline" })}
            >
              {t("summary.reviewAll")}
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}
