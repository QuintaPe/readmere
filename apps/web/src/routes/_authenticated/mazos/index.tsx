import { useState } from "react";
import { Link } from "react-router-dom";
import { Button, buttonVariants } from "@/components/ui/button";
import { Dialog, DialogTrigger } from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { PageHeader } from "@/components/PageHeader";
import { EmptyState } from "@/components/EmptyState";
import { Plus, Trash2, Pencil } from "lucide-react";
import { StatusBar, masteredPct } from "@/components/StatusBar";
import type { Deck } from "@/types";
import NewDeckDialog from "./components/NewDeckDialog";
import { COLORS } from "./constants";
import { useDecks } from "./hooks/useDecks";
import { useTranslation } from "@/i18n";

const GRID = "grid gap-5 sm:grid-cols-2 lg:grid-cols-3";

/** Tres cuadernos apoyados, en los colores de mazo: dice qué es un mazo
 *  mejor que un icono. Decorativo. */
function DeckSketch() {
  return (
    <span aria-hidden className="flex items-end gap-1.5">
      {COLORS.slice(0, 3).map((c, i) => (
        <span
          key={c.hex}
          className="relative h-16 w-11 overflow-hidden rounded-[3px] border border-border bg-card shadow-[0_8px_16px_-10px_rgb(0_0_0/0.5)]"
          style={{
            transform: `rotate(${[-6, 0, 5][i]}deg) translateY(${[2, 0, 3][i]}px)`,
            opacity: [0.75, 1, 0.75][i],
          }}
        >
          <span className="absolute inset-y-0 left-0 w-2" style={{ background: c.hex }} />
          <span className="absolute inset-x-3.5 top-3 h-px bg-border" />
          <span className="absolute inset-x-3.5 top-5 h-px bg-border" />
        </span>
      ))}
    </span>
  );
}

export default function DecksPage() {
  const { decks, loading, remove, invalidate } = useDecks();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Deck | null>(null);
  const { t } = useTranslation("study");

  return (
    <div className="page page-wide space-y-8">
      <PageHeader
        eyebrow={t("decks.count", { count: decks.length })}
        title={t("decks.title")}
        subtitle={t("decks.subtitle")}
        actions={
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
              <Button className="gap-2">
                <Plus className="h-4 w-4" /> {t("decks.new")}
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

      {/* Un único diálogo de edición para todas las tarjetas */}
      <Dialog open={!!editing} onOpenChange={(o) => !o && setEditing(null)}>
        {editing && (
          <NewDeckDialog
            deck={editing}
            onDone={() => {
              setEditing(null);
              invalidate();
            }}
          />
        )}
      </Dialog>

      {loading ? (
        <div className={GRID}>
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-[168px] w-full rounded-lg" />
          ))}
        </div>
      ) : decks.length === 0 ? (
        <EmptyState
          variant="plain"
          icon={DeckSketch}
          title={t("decks.emptyTitle")}
          actions={
            <Button className="gap-2" onClick={() => setOpen(true)}>
              <Plus className="h-4 w-4" /> {t("decks.createFirst")}
            </Button>
          }
        >
          {t("decks.emptyBody")}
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
                <div className="card-elevated relative flex h-full flex-col overflow-hidden rounded-lg py-5 pl-7 pr-5 transition-transform duration-250 group-hover:-translate-y-0.5">
                  {/* Lomo de tela con su costura */}
                  <span
                    aria-hidden
                    className="absolute inset-y-0 left-0 w-3 shadow-[inset_-1px_0_0_rgb(255_255_255/0.22),inset_-3px_0_4px_-2px_rgb(0_0_0/0.25)]"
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
                        {t("decks.words", { count })}
                      </p>
                    </div>
                    <div className="relative z-10 -mr-2 -mt-2 flex opacity-0 transition-opacity group-hover:opacity-100 group-focus-within:opacity-100 touch:opacity-100">
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label={t("decks.editAria", { name: d.name })}
                        onClick={() => setEditing(d)}
                        className="text-muted-foreground hover:text-foreground"
                      >
                        <Pencil className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label={t("decks.deleteAria", { name: d.name })}
                        onClick={() => remove(d.id)}
                        className="text-muted-foreground hover:text-destructive"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                  <p className="mt-3 min-h-10 text-sm leading-snug text-muted-foreground line-clamp-2">
                    {d.description}
                  </p>
                  {/* Cuánto del mazo ya se domina (si el backend da el
                      desglose; si no, solo el pie con el botón). */}
                  <div className="relative z-10 mt-auto flex items-center justify-between gap-4 border-t border-border pt-4">
                    <div className="min-w-0 flex-1">
                      {d.statusCount && count > 0 ? (
                        <>
                          <StatusBar counts={d.statusCount} />
                          <p className="mt-1.5 text-micro text-muted-foreground figures">
                            {t("decks.mastered", { pct: masteredPct(d.statusCount) })}
                          </p>
                        </>
                      ) : (
                        <span className="text-xs text-muted-foreground">
                          {count > 0 ? t("decks.open") : t("decks.empty")}
                        </span>
                      )}
                    </div>
                    <Link
                      to={`/flashcards?deck=${d.id}`}
                      viewTransition
                      className={buttonVariants({ size: "sm" })}
                    >
                      {t("decks.review")}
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
