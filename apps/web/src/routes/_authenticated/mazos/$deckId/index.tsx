import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PageHeader } from "@/components/PageHeader";
import { EmptyState } from "@/components/EmptyState";
import { Dialog, DialogTrigger } from "@/components/ui/dialog";
import { ArrowLeft, Brain, Search, Trash2, Plus } from "lucide-react";
import AddWordsDialog from "./components/AddWordsDialog";
import { useDeckDetail } from "./hooks/useDeckDetail";

const STATUS: Record<string, { label: string; color: string }> = {
  new: { label: "Nueva", color: "var(--status-new)" },
  learning: { label: "Aprendiendo", color: "var(--status-learning)" },
  known: { label: "Conocida", color: "var(--status-known)" },
  ignored: { label: "Ignorada", color: "var(--status-ignored)" },
};

export default function DeckDetail() {
  const { deckId } = useParams();
  const { user, deck, words, removeWord, invalidateWords } =
    useDeckDetail(deckId);
  const [q, setQ] = useState("");
  const [addOpen, setAddOpen] = useState(false);

  const filtered = words.filter(
    (w) => !q || w.term.toLowerCase().includes(q.toLowerCase()),
  );

  return (
    <div className="mx-auto max-w-4xl space-y-8 px-4 py-6 sm:px-6 sm:py-10">
      <Link
        to="/mazos"
        viewTransition
        className="-ml-1 inline-flex items-center gap-1 text-sm text-muted-foreground transition-colors hover:text-foreground"
      >
        <ArrowLeft className="h-4 w-4" /> Mazos
      </Link>

      <PageHeader
        eyebrow={
          <span className="flex items-center gap-2">
            {deck && (
              <span
                aria-hidden
                className="h-2.5 w-2.5 rounded-full"
                style={{ background: deck.color }}
              />
            )}
            {words.length} {words.length === 1 ? "palabra" : "palabras"}
          </span>
        }
        title={deck?.name ?? "Mazo"}
        subtitle={deck?.description || undefined}
        actions={
          <>
            <Dialog open={addOpen} onOpenChange={setAddOpen}>
              <DialogTrigger asChild>
                <Button variant="outline" className="gap-2">
                  <Plus className="h-4 w-4" /> Añadir
                </Button>
              </DialogTrigger>
              <AddWordsDialog
                userId={user.id}
                deckId={deckId!}
                existingIds={new Set(words.map((w) => w.id))}
                onDone={() => {
                  setAddOpen(false);
                  invalidateWords();
                }}
              />
            </Dialog>
            {words.length > 0 && (
              <Button className="gap-2" asChild>
                <Link to={`/flashcards?deck=${deckId}`} viewTransition>
                  <Brain className="h-4 w-4" /> Repasar mazo
                </Link>
              </Button>
            )}
          </>
        }
      />

      {words.length === 0 ? (
        <EmptyState
          title="Mazo vacío"
          actions={
            <Button className="gap-2" onClick={() => setAddOpen(true)}>
              <Plus className="h-4 w-4" /> Añadir palabras
            </Button>
          }
        >
          Añade palabras de tu vocabulario para repasarlas juntas.
        </EmptyState>
      ) : (
        <>
          {words.length > 8 && (
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                className="h-10 pl-9 touch:h-11"
                aria-label="Buscar en el mazo"
                placeholder="Buscar en el mazo..."
                value={q}
                onChange={(e) => setQ(e.target.value)}
              />
            </div>
          )}

          {filtered.length === 0 ? (
            <EmptyState variant="plain" title="Sin coincidencias">
              Ninguna palabra del mazo coincide con «{q}».
            </EmptyState>
          ) : (
            <ul className="rise divide-y divide-border border-y border-border">
              {filtered.map((w) => {
                const st = STATUS[w.status] ?? STATUS.new;
                return (
                  <li
                    key={w.id}
                    className="group flex items-center gap-4 py-3"
                  >
                    <div className="min-w-0 flex-1 sm:grid sm:grid-cols-2 sm:gap-4">
                      <p className="truncate font-display text-lg font-medium">
                        {w.term}
                      </p>
                      <p className="prose-reading truncate text-[15px] text-muted-foreground">
                        {w.translation || "—"}
                      </p>
                    </div>
                    <span className="hidden shrink-0 items-center gap-1.5 text-xs text-muted-foreground sm:flex">
                      <span
                        aria-hidden
                        className="h-2 w-2 rounded-full"
                        style={{ background: st.color }}
                      />
                      {st.label}
                    </span>
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label={`Quitar ${w.term} del mazo`}
                      title="Quitar del mazo"
                      onClick={() => removeWord(w.id)}
                      className="shrink-0 text-muted-foreground opacity-0 transition-opacity hover:text-destructive group-hover:opacity-100 focus-visible:opacity-100 touch:opacity-100"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </li>
                );
              })}
            </ul>
          )}
        </>
      )}
    </div>
  );
}
