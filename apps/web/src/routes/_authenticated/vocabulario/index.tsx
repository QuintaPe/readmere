import { useState, useMemo, useRef, useCallback } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { createWordsBatch, updateWord, deleteWord } from "@/modules/words";
import { addWordToDeck } from "@/modules/decks";
import { useWords, useBooks, useDeckList, invalidateWords } from "@/hooks/useCollections";
import {
  exportWordsCsv,
  exportWordsAnki,
  parseWordsCsv,
} from "./lib/word-transfer";
import { useUndoableDelete } from "@/hooks/useUndoableDelete";
import { useEnrichWords } from "./hooks/useEnrichWords";
import { Button, buttonVariants } from "@/components/ui/button";
import { PageHeader } from "@/components/PageHeader";
import { useTranslation, Trans } from "@/i18n";
import { EmptyState } from "@/components/EmptyState";
import { Input } from "@/components/ui/input";
import {
  Plus,
  Download,
  Upload,
  BookOpen,
  Search,
  LayoutGrid,
  List as ListIcon,
} from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { srsToLevel, isLeech, levelColor } from "@/lib/srs";
import WordCard from "./components/WordCard";
import WordRow from "./components/WordRow";
import SelectionBar from "./components/SelectionBar";
import WordDetailSheet from "./components/WordDetailSheet";
import AddWordDialog from "./components/AddWordDialog";
import type { Word } from "@/types";

// Filtros por nivel; el punto usa la tinta del tramo (misma rampa que las fichas).
const LEVEL_FILTERS = [
  { key: "all", label: "all", dot: null },
  { key: "1-3", label: "l13", dot: levelColor(2) },
  { key: "4-6", label: "l46", dot: levelColor(5) },
  { key: "7-9", label: "l79", dot: levelColor(8) },
  { key: "10", label: "l10", dot: levelColor(10) },
  { key: "leech", label: "leech", dot: "var(--warning)" },
] as const;

const VIEW_KEY = "vocab-view";

/** Botón dentro del grupo con filetes de importar / exportar. */
const GROUP_BTN =
  "flex items-center gap-1.5 px-3 text-xs font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground";

export default function VocabularyPage() {
  const { t } = useTranslation("study");
  // ?q= permite llegar con la búsqueda ya puesta (p. ej. desde la búsqueda global)
  const [searchParams] = useSearchParams();
  const [q, setQ] = useState(() => searchParams.get("q") ?? "");
  // Si la URL cambia con la página ya montada (nueva búsqueda global),
  // adoptar el nuevo ?q=. Ajuste durante el render, no setState en efecto.
  const urlQ = searchParams.get("q");
  const [prevUrlQ, setPrevUrlQ] = useState(urlQ);
  if (urlQ !== prevUrlQ) {
    setPrevUrlQ(urlQ);
    if (urlQ) setQ(urlQ);
  }
  const [levelFilter, setLevelFilter] = useState<string>("all");
  const [langFilter, setLangFilter] = useState<string>("all");
  const [bookFilter, setBookFilter] = useState<string>("all");
  const [sortBy, setSortBy] = useState<"recent" | "due" | "alpha">("recent");
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [deckOpen, setDeckOpen] = useState(false);
  const [detailWord, setDetailWord] = useState<Word | null>(null);
  // Fichas o lista compacta; se recuerda en este dispositivo
  const [view, setView] = useState<"cards" | "list">(() => {
    try {
      return localStorage.getItem(VIEW_KEY) === "list" ? "list" : "cards";
    } catch {
      return "cards";
    }
  });
  function changeView(v: "cards" | "list") {
    setView(v);
    try {
      localStorage.setItem(VIEW_KEY, v);
    } catch { /* noop */ }
  }
  const fileRef = useRef<HTMLInputElement>(null);

  const { pendingDelete, queueDelete } = useUndoableDelete({
    onDelete: deleteWord,
    onDeleted: invalidateWords,
    label: t("vocab.deleted"),
  });
  const { enriching, enrichWords } = useEnrichWords();

  const { words, loading } = useWords();
  const { books } = useBooks();
  const { decks: rawDecks } = useDeckList();
  const decks = useMemo(
    () => [...rawDecks].sort((a, b) => a.name.localeCompare(b.name)),
    [rawDecks],
  );
  const invalidate = invalidateWords;

  // ?word=<id> abre directamente la ficha de esa palabra (p. ej. desde el
  // resumen de una sesión de flashcards). Una vez por id, cuando ya hay datos.
  const urlWordId = searchParams.get("word");
  const [openedUrlWord, setOpenedUrlWord] = useState<string | null>(null);
  if (urlWordId && urlWordId !== openedUrlWord && words.length > 0) {
    setOpenedUrlWord(urlWordId);
    const w = words.find((x) => x.id === urlWordId);
    if (w) setDetailWord(w);
  }

  const sourceBooks = useMemo(() => {
    const ids = new Set<string>(
      words.map((w) => w.sourceBookId).filter(Boolean) as string[],
    );
    return books.filter((b) => ids.has(b.id));
  }, [words, books]);

  const levelGroups = useMemo(() => {
    const g = { all: words.length, "1-3": 0, "4-6": 0, "7-9": 0, "10": 0, leech: 0 };
    for (const w of words) {
      const lv = srsToLevel(w.srsInterval, w.srsReps);
      if (lv <= 3) g["1-3"]++;
      else if (lv <= 6) g["4-6"]++;
      else if (lv <= 9) g["7-9"]++;
      else g["10"]++;
      if (isLeech(w) && w.status !== "ignored") g.leech++;
    }
    return g;
  }, [words]);

  const languages = useMemo(
    () => [...new Set<string>(words.map((w) => w.language))].sort(),
    [words],
  );

  const filtered = useMemo(() => {
    let list = words.filter((w) => !pendingDelete.has(w.id));
    if (levelFilter !== "all") {
      list = list.filter((w) => {
        const lv = srsToLevel(w.srsInterval, w.srsReps);
        if (levelFilter === "1-3") return lv <= 3;
        if (levelFilter === "4-6") return lv >= 4 && lv <= 6;
        if (levelFilter === "7-9") return lv >= 7 && lv <= 9;
        if (levelFilter === "10") return lv === 10;
        if (levelFilter === "leech") return isLeech(w) && w.status !== "ignored";
        return true;
      });
    }
    if (langFilter !== "all")
      list = list.filter((w) => w.language === langFilter);
    if (bookFilter !== "all")
      list = list.filter((w) => w.sourceBookId === bookFilter);
    if (q) {
      const lq = q.toLowerCase();
      list = list.filter(
        (w) =>
          w.term.toLowerCase().includes(lq) ||
          (w.translation ?? "").toLowerCase().includes(lq) ||
          (w.definition ?? "").toLowerCase().includes(lq),
      );
    }
    if (sortBy === "recent")
      list.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    if (sortBy === "due") list.sort((a, b) => a.srsDue.localeCompare(b.srsDue));
    if (sortBy === "alpha") list.sort((a, b) => a.term.localeCompare(b.term));
    return list;
  }, [words, q, levelFilter, langFilter, bookFilter, sortBy, pendingDelete]);

  function handleDeleteWord(id: string) {
    if (!queueDelete(id)) return;
    if (detailWord?.id === id) setDetailWord(null);
  }

  async function toggleIgnore(id: string, currentStatus: string) {
    const status = currentStatus === "ignored" ? "new" : "ignored";
    try {
      await updateWord(id, { status });
      invalidate();
      if (detailWord?.id === id)
        setDetailWord((w) => (w ? { ...w, status } : null));
    } catch (e) {
      toast.error(e instanceof Error ? e.message : t("errors:updateFailed"));
    }
  }

  function exportCsv() {
    exportWordsCsv(filtered);
  }

  function openImport() {
    fileRef.current?.click();
  }

  function exportAnki() {
    exportWordsAnki(filtered);
    toast.success(t("vocab.exportedAnki", { count: filtered.length }));
  }

  async function importCsv(file: File) {
    const parsed = parseWordsCsv(await file.text());
    if ("error" in parsed) return toast.error(t(parsed.error));
    // Una sola request para todo el archivo; el servidor salta duplicados.
    try {
      const { imported } = await createWordsBatch(parsed.rows);
      toast.success(t("vocab.imported", { count: imported }));
    } catch (e) {
      toast.error(e instanceof Error ? e.message : t("errors:importFailed"));
    }
    invalidate();
  }

  function toggleSel(id: string) {
    setSelected((s) => {
      const n = new Set(s);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });
  }

  const clearSelection = useCallback(() => setSelected(new Set()), []);

  async function enrichSelected() {
    const ok = await enrichWords(words.filter((w) => selected.has(w.id)));
    if (ok) {
      setSelected(new Set());
      invalidate();
    }
  }

  async function addSelectedToDeck(deckId: string) {
    if (!selected.size) return;
    let ok = 0;
    for (const wid of Array.from(selected)) {
      try {
        await addWordToDeck(deckId, wid);
        ok++;
      } catch {
        /* skip */
      }
    }
    toast.success(t("vocab.addedToDeck", { count: ok }));
    setSelected(new Set());
    setDeckOpen(false);
  }

  return (
    <div
      className="page page-wide space-y-6"
    >
      <PageHeader
        eyebrow={`${t("vocab.count", { count: words.length })}${
          selected.size > 0 ? t("vocab.selectedSuffix", { count: selected.size }) : ""
        }`}
        title={t("vocab.title")}
        actions={
          <>
            <input
              ref={fileRef}
              type="file"
              accept=".csv"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) importCsv(f);
                e.target.value = "";
              }}
            />
            {/* Importar y exportar son secundarios: un solo grupo con filetes,
                para que "Añadir" sea la única acción que destaca. */}
            <div
              role="group"
              aria-label={t("vocab.import")}
              className="flex h-8 items-stretch divide-x divide-border overflow-hidden rounded-md border border-border touch:h-10"
            >
              <button onClick={openImport} className={GROUP_BTN}>
                <Upload className="h-3.5 w-3.5" /> {t("vocab.import")}
              </button>
              <button onClick={exportCsv} className={GROUP_BTN}>
                <Download className="h-3.5 w-3.5" /> CSV
              </button>
              <button onClick={exportAnki} className={GROUP_BTN}>
                <Download className="h-3.5 w-3.5" /> Anki
              </button>
            </div>
            <Dialog open={open} onOpenChange={setOpen}>
              <DialogTrigger asChild>
                <Button size="sm" className="gap-2">
                  <Plus className="h-4 w-4" /> {t("vocab.add")}
                </Button>
              </DialogTrigger>
              <AddWordDialog
                onDone={() => {
                  setOpen(false);
                  invalidate();
                }}
              />
            </Dialog>
          </>
        }
      />

      {/* Filtros solo cuando hay algo que filtrar */}
      {words.length > 0 && (
        <>
          <div
            role="group"
            aria-label={t("vocab.filterLevel")}
            className="no-scrollbar -mx-4 flex gap-1.5 overflow-x-auto px-4 sm:mx-0 sm:flex-wrap sm:px-0"
          >
            {LEVEL_FILTERS.map(({ key, label, dot }) => {
              const count = levelGroups[key];
              const active = levelFilter === key;
              return (
                <button
                  key={key}
                  aria-pressed={active}
                  onClick={() => setLevelFilter(key)}
                  className={`flex shrink-0 items-center gap-2 rounded-full border px-3 py-1 text-xs transition-colors touch:py-2 ${
                    active
                      ? "border-foreground bg-foreground text-background"
                      : "border-border text-muted-foreground hover:border-foreground/40 hover:text-foreground"
                  }`}
                >
                  {dot && (
                    <span
                      aria-hidden
                      className="h-1.5 w-1.5 rounded-full"
                      style={{ background: dot }}
                    />
                  )}
                  {t(`vocab.filters.${label}`)}
                  <span className="opacity-60 figures">{count}</span>
                </button>
              );
            })}
          </div>

          {/* Móvil: búsqueda + vista en una fila y los desplegables en dos
              columnas debajo (antes eran cuatro filas apiladas).
              Escritorio: todo en una fila, con la vista al final. */}
          <div className="flex flex-wrap items-center gap-2 sm:flex-nowrap">
            <div className="relative min-w-0 flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                className="h-10 pl-9 touch:h-11"
                aria-label={t("study:vocab.searchLabel")}
                placeholder={t("vocab.searchPlaceholder")}
                value={q}
                onChange={(e) => setQ(e.target.value)}
              />
            </div>
            <div className="order-3 grid w-full grid-cols-2 gap-2 sm:order-2 sm:flex sm:w-auto [&>*:last-child:nth-child(odd)]:col-span-2">
              {languages.length > 1 && (
                <Select value={langFilter} onValueChange={setLangFilter}>
                  <SelectTrigger className="h-10 touch:h-11 sm:w-32">
                    <SelectValue placeholder={t("vocab.language")} />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">{t("vocab.allLanguages")}</SelectItem>
                    {languages.map((l) => (
                      <SelectItem key={l} value={l}>
                        {l.toUpperCase()}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
              {sourceBooks.length > 0 && (
                <Select value={bookFilter} onValueChange={setBookFilter}>
                  <SelectTrigger className="h-10 touch:h-11 sm:w-44">
                    <SelectValue placeholder={t("vocab.book")} />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">{t("vocab.allBooks")}</SelectItem>
                    {sourceBooks.map((b) => (
                      <SelectItem key={b.id} value={b.id}>
                        {b.title}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
              <Select
                value={sortBy}
                onValueChange={(v) => setSortBy(v as "recent" | "due" | "alpha")}
              >
                <SelectTrigger className="h-10 touch:h-11 sm:w-44">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="recent">{t("vocab.sort.recent")}</SelectItem>
                  <SelectItem value="due">{t("vocab.sort.due")}</SelectItem>
                  <SelectItem value="alpha">{t("vocab.sort.alpha")}</SelectItem>
                </SelectContent>
              </Select>
            </div>
            {/* Fichas o lista compacta */}
            <div
              role="group"
              aria-label={t("study:vocab.view")}
              className="order-2 flex shrink-0 rounded-md border border-input bg-card p-0.5 sm:order-3"
            >
              {(
                [
                  { v: "cards", label: t("study:vocab.cards"), Icon: LayoutGrid },
                  { v: "list", label: t("study:vocab.list"), Icon: ListIcon },
                ] as const
              ).map(({ v, label, Icon }) => (
                <button
                  key={v}
                  onClick={() => changeView(v)}
                  aria-pressed={view === v}
                  aria-label={t("study:vocab.viewOf", { name: label.toLowerCase() })}
                  title={label}
                  className={`grid h-9 w-9 place-items-center rounded-[5px] transition-colors touch:h-10 touch:w-10 ${
                    view === v
                      ? "bg-foreground text-background"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  <Icon className="h-4 w-4" />
                </button>
              ))}
            </div>
          </div>
        </>
      )}

      {loading && (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-[112px] w-full rounded-lg" />
          ))}
        </div>
      )}

      {!loading && filtered.length === 0 && words.length === 0 && (
        <EmptyState
          title={t("vocab.emptyTitle")}
          actions={
            <>
              <Link
                to="/lector"
                viewTransition
                className={buttonVariants({ className: "gap-2" })}
              >
                <BookOpen className="h-4 w-4" /> {t("vocab.goLibrary")}
              </Link>
              <Button
                variant="outline"
                onClick={() => setOpen(true)}
                className="gap-2"
              >
                <Plus className="h-4 w-4" /> {t("vocab.addManually")}
              </Button>
            </>
          }
        >
          <Trans
            t={t}
            i18nKey="vocab.emptyBody"
            components={{ b: <strong className="font-medium text-foreground" /> }}
          />
        </EmptyState>
      )}

      {!loading && filtered.length === 0 && words.length > 0 && (
        <EmptyState variant="plain" title={t("vocab.noMatchesTitle")}>
          {t("vocab.noMatchesBody")}
        </EmptyState>
      )}

      <Dialog open={deckOpen} onOpenChange={setDeckOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {t("vocab.toDeckTitle", { count: selected.size })}
            </DialogTitle>
          </DialogHeader>
          {decks.length === 0 ? (
            <p className="text-sm text-muted-foreground">{t("vocab.noDecks")}</p>
          ) : (
            <div className="space-y-1">
              {decks.map((d) => (
                <button
                  key={d.id}
                  onClick={() => addSelectedToDeck(d.id)}
                  className="flex w-full items-center gap-3 rounded-md p-2.5 text-left hover:bg-accent touch:p-3.5"
                >
                  <span className="h-4 w-4 rounded-full" style={{ background: d.color }} />
                  <span className="text-sm">{d.name}</span>
                </button>
              ))}
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Hueco para que la barra de selección no tape las últimas palabras */}
      {selected.size > 0 && <div aria-hidden className="h-20" />}

      {selected.size > 0 && (
        <SelectionBar
          count={selected.size}
          visibleCount={filtered.length}
          enriching={enriching}
          onEnrich={enrichSelected}
          onAddToDeck={() => setDeckOpen(true)}
          onSelectAll={() => setSelected(new Set(filtered.map((w) => w.id)))}
          onClear={clearSelection}
        />
      )}

      <WordDetailSheet
        word={detailWord}
        onClose={() => setDetailWord(null)}
        onDelete={handleDeleteWord}
        onToggleIgnore={toggleIgnore}
        onSaved={(updated) => setDetailWord(updated)}
      />

      {view === "list" ? (
        filtered.length > 0 && (
          <ul className="rise divide-y divide-border border-y border-border">
            {filtered.map((w) => (
              <WordRow
                key={w.id}
                word={w}
                isSelected={selected.has(w.id)}
                onToggleSelect={() => toggleSel(w.id)}
                onOpenDetail={() => setDetailWord(w)}
              />
            ))}
          </ul>
        )
      ) : (
        <div className="stagger grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((w) => (
            <WordCard
              key={w.id}
              word={w}
              isSelected={selected.has(w.id)}
              onToggleSelect={() => toggleSel(w.id)}
              onOpenDetail={() => setDetailWord(w)}
              onToggleIgnore={() => toggleIgnore(w.id, w.status)}
              onDelete={() => handleDeleteWord(w.id)}
            />
          ))}
        </div>
      )}
    </div>
  );
}
