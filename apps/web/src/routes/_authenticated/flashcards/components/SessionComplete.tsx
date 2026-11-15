import { Link } from "react-router-dom";
import { Button, buttonVariants } from "@/components/ui/button";
import { EmptyState } from "@/components/EmptyState";
import { Figure, FigureRow } from "@/components/Figure";
import { RotateCcw, Sparkles, BookOpen } from "lucide-react";

interface SessionCompleteProps {
  cramMode: boolean;
  sessionDone: number;
  sessionAgain: number;
  sessionLevelUps: number;
  hasCards: boolean;
  deckId: string | null;
  onRefetch: () => void;
  onCram: () => void;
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
}: SessionCompleteProps) {
  // Sin una sola tarjeta y sin sesión hecha no hay nada que celebrar: guiar
  // al lector en vez de mostrar un "Todo al día" engañoso.
  if (!hasCards && sessionDone === 0) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 sm:px-6">
        <EmptyState
          variant="plain"
          headingLevel="h1"
          title="Aún no hay tarjetas"
          actions={
            deckId ? (
              <Link
                to="/vocabulario"
                viewTransition
                className={buttonVariants()}
              >
                Ir al vocabulario
              </Link>
            ) : (
              <Link
                to="/lector"
                viewTransition
                className={buttonVariants({ className: "gap-2" })}
              >
                <BookOpen className="h-4 w-4" /> Ir a la biblioteca
              </Link>
            )
          }
        >
          {deckId
            ? "Este mazo está vacío. Añádele palabras desde tu vocabulario."
            : "Las flashcards se crean solas: abre un libro y toca las palabras que no conozcas."}
        </EmptyState>
      </div>
    );
  }

  return (
    <div className="rise mx-auto flex max-w-xl flex-col items-center px-4 py-16 text-center sm:px-6 sm:py-24">
      <span aria-hidden className="asterism">
        ⁂
      </span>
      <p className="eyebrow mt-6">Fin de la sesión</p>
      <h1 className="mt-3 font-display text-4xl font-medium leading-tight md:text-5xl">
        {cramMode ? "Sesión libre completada" : "Todo al día"}
      </h1>

      {sessionDone > 0 && (
        <FigureRow className="mt-10 w-full text-left">
          <Figure label="Repasadas" value={sessionDone} />
          <Figure
            label="Falladas"
            value={sessionAgain}
            tone={sessionAgain > 0 ? "destructive" : "default"}
          />
          <Figure
            label="Suben de nivel"
            value={sessionLevelUps}
            tone={sessionLevelUps > 0 ? "primary" : "default"}
          />
        </FigureRow>
      )}

      <div className="mt-10 flex flex-wrap justify-center gap-2">
        {hasCards && (
          <Button onClick={onRefetch} className="gap-2">
            <RotateCcw className="h-4 w-4" /> Repasar de nuevo
          </Button>
        )}
        {hasCards && (
          <Button variant="secondary" onClick={onCram} className="gap-2">
            <Sparkles className="h-4 w-4" /> Modo libre
          </Button>
        )}
        <Link
          to="/vocabulario"
          viewTransition
          className={buttonVariants({ variant: "outline" })}
        >
          Ver vocabulario
        </Link>
        {deckId && (
          <Link
            to="/flashcards"
            viewTransition
            className={buttonVariants({ variant: "outline" })}
          >
            Repasar todo
          </Link>
        )}
      </div>
    </div>
  );
}
