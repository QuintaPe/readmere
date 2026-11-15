import { useState } from "react";
import { Link } from "react-router-dom";
import { Button, buttonVariants } from "@/components/ui/button";
import { Dialog, DialogTrigger } from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { PageHeader } from "@/components/PageHeader";
import { EmptyState } from "@/components/EmptyState";
import { Plus, Trash2 } from "lucide-react";
import NewDeckDialog from "./components/NewDeckDialog";
import { useDecks } from "./hooks/useDecks";

const GRID = "grid gap-5 sm:grid-cols-2 lg:grid-cols-3";

export default function DecksPage() {
  const { decks, loading, remove, invalidate } = useDecks();
  const [open, setOpen] = useState(false);

  return (
    <div className="mx-auto max-w-6xl space-y-8 px-4 py-6 sm:px-6 sm:py-10">
      <PageHeader
        eyebrow={`${decks.length} ${decks.length === 1 ? "mazo" : "mazos"}`}
        title="Mis mazos"
        subtitle="Agrupa tu vocabulario por temas o libros para repasarlo."
        actions={
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
              <Button className="gap-2">
                <Plus className="h-4 w-4" /> Nuevo mazo
              </Button>
            </DialogTrigger>
            <NewDeckDialog
              onDone={() => {
                setOpen(false);
                invalidate();
              }}
            />
          </Dialog>
        }
      />

      {loading ? (
        <div className={GRID}>
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-[168px] w-full rounded-lg" />
          ))}
        </div>
      ) : decks.length === 0 ? (
        <EmptyState
          title="Sin mazos todavía"
          actions={
            <Button className="gap-2" onClick={() => setOpen(true)}>
              <Plus className="h-4 w-4" /> Crear mi primer mazo
            </Button>
          }
        >
          Crea tu primer mazo para organizar tu vocabulario por temas o libros
          y repasarlo con flashcards.
        </EmptyState>
      ) : (
        <div className={`stagger ${GRID}`}>
          {decks.map((d) => {
            const count = d.wordCount ?? 0;
            return (
              // Un cuaderno: lomo del color del mazo y hojas asomando detrás.
              <article
                key={d.id}
                className="group relative before:absolute before:inset-x-2 before:-bottom-1.5 before:h-3 before:rounded-b-lg before:border before:border-t-0 before:border-border before:bg-card"
              >
                <div className="card-elevated relative flex h-full flex-col overflow-hidden rounded-lg py-5 pl-7 pr-5 transition-transform duration-300 group-hover:-translate-y-0.5">
                  <span
                    aria-hidden
                    className="absolute inset-y-0 left-0 w-2.5"
                    style={{ background: d.color }}
                  />
                  <div className="flex items-start gap-2">
                    <div className="min-w-0 flex-1">
                      <h2 className="truncate font-display text-xl font-medium leading-tight">
                        <Link
                          to={`/mazos/${d.id}`}
                          viewTransition
                          className="outline-none after:absolute after:inset-0 focus-visible:underline"
                        >
                          {d.name}
                        </Link>
                      </h2>
                      <p className="eyebrow mt-1.5">
                        {count} {count === 1 ? "palabra" : "palabras"}
                      </p>
                    </div>
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label={`Eliminar ${d.name}`}
                      onClick={() => remove(d.id)}
                      className="relative z-10 -mr-2 -mt-2 text-muted-foreground opacity-0 transition-opacity hover:text-destructive group-hover:opacity-100 focus-visible:opacity-100 touch:opacity-100"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                  <p className="mt-3 min-h-10 text-sm leading-snug text-muted-foreground line-clamp-2">
                    {d.description}
                  </p>
                  <div className="relative z-10 mt-auto flex items-center justify-between gap-2 border-t border-border pt-4">
                    <span className="text-xs text-muted-foreground">
                      Abrir mazo
                    </span>
                    <Link
                      to={`/flashcards?deck=${d.id}`}
                      viewTransition
                      className={buttonVariants({ size: "sm" })}
                    >
                      Repasar
                    </Link>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
