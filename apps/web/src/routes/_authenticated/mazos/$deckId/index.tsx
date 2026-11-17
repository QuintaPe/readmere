import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PageHeader } from "@/components/PageHeader";
import { EmptyState } from "@/components/EmptyState";
import { Dialog, DialogTrigger } from "@/components/ui/dialog";
import { ArrowLeft, Brain, Search, Trash2, Plus, Pencil } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { StatusBar, STATUS_ORDER, masteredPct, type StatusCounts } from "@/components/StatusBar";
import NewDeckDialog from "../components/NewDeckDialog";
import { invalidateDecks } from "@/hooks/useCollections";
import AddWordsDialog from "./components/AddWordsDialog";
import { useDeckDetail } from "./hooks/useDeckDetail";
import { useTranslation } from "@/i18n";

const STATUS_COLOR: Record<string, string> = {
  new: "var(--status-new)",
  learning: "var(--status-learning)",
  known: "var(--status-known)",
  ignored: "var(--status-ignored)",
};

export default function DeckDetail() {
  const { deckId } = useParams();
  const { user, deck, words, loaded, removeWord, invalidateWords } =
    useDeckDetail(deckId);
  const [q, setQ] = useState("");
  const [statusFilter, setStatusFilter] = useState<keyof StatusCounts | "all">("all");
  const [addOpen, setAddOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const { t } = useTranslation("study");

  const counts: StatusCounts = { new: 0, learning: 0, known: 0, ignored: 0 };
  for (const w of words) {
    const k = (w.status in counts ? w.status : "new") as keyof StatusCounts;
    counts[k]++;
  }

  const filtered = words.filter(
    (w) =>
      (statusFilter === "all" || w.status === statusFilter) &&
      (!q || w.term.toLowerCase().includes(q.toLowerCase())),
  );

  return (
    <div className="page page-medium space-y-8">
      <Link
        to="/mazos"
        viewTransition
        className="-ml-1 inline-flex items-center gap-1 text-sm text-muted-foreground transition-colors hover:text-foreground"
      >
        <ArrowLeft className="h-4 w-4" /> {t("deck.back")}
      </Link>

      <PageHeader
        eyebrow={
          <span className="flex items-center gap-2.5">
            {/* Filete del color del mazo, como el lomo de su cuaderno */}
            {deck && (
              <span
                aria-hidden
                className="h-[3px] w-7 rounded-full"
                style={{ background: deck.color }}
              />
            )}
            {t("decks.words", { count: words.length })}
          </span>
        }
        title={deck?.name ?? t("deck.fallbackTitle")}
        subtitle={deck?.description || undefined}
        actions={
          <>
            {deck && (
              <Dialog open={editOpen} onOpenChange={setEditOpen}>
                <DialogTrigger asChild>
                  <Button variant="ghost" className="gap-2 text-muted-foreground">
                    <Pencil className="h-4 w-4" /> {t("deck.edit")}
                  </Button>
                </DialogTrigger>
                <NewDeckDialog
                  deck={deck}
                  onDone={() => {
                    setEditOpen(false);
                    invalidateDecks();
                    invalidateWords();
                  }}
                />
              </Dialog>
            )}
            <Dialog open={addOpen} onOpenChange={setAddOpen}>
              <DialogTrigger asChild>
                <Button variant="outline" className="gap-2">
                  <Plus className="h-4 w-4" /> {t("deck.add")}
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
                  <Brain className="h-4 w-4" /> {t("deck.review")}
                </Link>
              </Button>
            )}
          </>
        }
      />

      {!loaded ? (
        <div aria-busy="true" className="space-y-3">
          <Skeleton className="h-1.5 w-full rounded-full" />
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-11 w-full rounded-md" />
          ))}
        </div>
      ) : words.length === 0 ? (
        <EmptyState
          variant="plain"
          className="border-b border-border"
          title={t("deck.emptyTitle")}
          actions={
            <Button className="gap-2" onClick={() => setAddOpen(true)}>
              <Plus className="h-4 w-4" /> {t("deck.addWords")}
            </Button>
          }
        >
          {t("deck.emptyBody")}
        </EmptyState>
      ) : (
        <>
          {/* Estado del mazo: barra apilada y filtro por estado */}
          <div className="space-y-3">
            <div className="flex items-center gap-3">
              <StatusBar counts={counts} className="h-2 flex-1" />
              <span className="shrink-0 text-xs text-muted-foreground figures">
                {t("decks.mastered", { pct: masteredPct(counts) })}
              </span>
            </div>
            <div
              role="radiogroup"
              aria-label={t("deck.filterLabel")}
              className="no-scrollbar -mx-1 flex gap-1.5 overflow-x-auto px-1"
            >
              {(["all", ...STATUS_ORDER] as const).map((k) => {
                const n = k === "all" ? words.length : counts[k];
                if (k !== "all" && n === 0) return null;
                const active = statusFilter === k;
                return (
                  <button
                    key={k}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => setStatusFilter(k)}
                    className={`flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1 text-xs transition-colors touch:py-2 ${
                      active
                        ? "border-foreground bg-foreground text-background"
                        : "border-border text-muted-foreground hover:border-foreground/40 hover:text-foreground"
                    }`}
                  >
                    {k !== "all" && (
                      <span
                        aria-hidden
                        className="h-1.5 w-1.5 rounded-full"
                        style={{ background: STATUS_COLOR[k] }}
                      />
                    )}
                    {k === "all" ? t("deck.all") : t(`statusPlural.${k}`)}
                    <span className="figures opacity-70">{n}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {words.length > 8 && (
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                className="h-10 pl-9 touch:h-11"
                aria-label={t("deck.searchLabel")}
                placeholder={t("deck.searchPlaceholder")}
                value={q}
                onChange={(e) => setQ(e.target.value)}
              />
            </div>
          )}

          {filtered.length === 0 ? (
            <EmptyState variant="plain" title={t("vocab.noMatchesTitle")}>
              {t("deck.noMatchesBody", { q })}
            </EmptyState>
          ) : (
            <ul className="rise divide-y divide-border border-y border-border">
              {filtered.map((w) => {
                const status = w.status in STATUS_COLOR ? w.status : "new";
                return (
                  <li
                    key={w.id}
                    className="group flex items-center gap-4 py-3"
                  >
                    <div className="min-w-0 flex-1 sm:grid sm:grid-cols-2 sm:gap-4">
                      <p className="truncate font-display text-lg font-medium">
                        {w.term}
                      </p>
                      <p className="prose-reading truncate text-reading text-muted-foreground">
                        {w.translation || "—"}
                      </p>
                    </div>
                    <span className="hidden shrink-0 items-center gap-1.5 text-xs text-muted-foreground sm:flex">
                      <span
                        aria-hidden
                        className="h-2 w-2 rounded-full"
                        style={{ background: STATUS_COLOR[status] }}
                      />
                      {t(`status.${status}`)}
                    </span>
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label={t("deck.removeAria", { term: w.term })}
                      title={t("deck.removeTitle")}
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
