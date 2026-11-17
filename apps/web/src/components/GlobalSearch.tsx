import { useState, useEffect, useMemo, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { useWords, useBooks, useDeckList } from "@/hooks/useCollections";
import { Search, BookOpen, Layers, BookText } from "lucide-react";
import { useTranslation } from "@/i18n";

interface Result {
  id: string;
  /** Clave de common:globalSearch.groups */
  group: "words" | "books" | "decks";
  label: string;
  sublabel?: string;
  to: string;
}

const MAX_PER_GROUP = 6;

// El contenido vive en su propio componente para que los datos (palabras,
// libros, mazos) solo se pidan cuando el buscador se abre por primera vez.
function SearchContent({ onClose }: { onClose: () => void }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [q, setQ] = useState("");
  const [highlight, setHighlight] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const { words } = useWords();
  const { books } = useBooks();
  const { decks } = useDeckList();

  const results = useMemo<Result[]>(() => {
    const lq = q.trim().toLowerCase();
    if (!lq) return [];
    const out: Result[] = [];
    for (const w of words) {
      if (out.filter((r) => r.group === "words").length >= MAX_PER_GROUP)
        break;
      if (
        w.term.toLowerCase().includes(lq) ||
        (w.translation ?? "").toLowerCase().includes(lq)
      )
        out.push({
          id: `w-${w.id}`,
          group: "words",
          label: w.term,
          sublabel: w.translation ?? undefined,
          to: `/vocabulario?q=${encodeURIComponent(w.term)}`,
        });
    }
    for (const b of books) {
      if (out.filter((r) => r.group === "books").length >= MAX_PER_GROUP)
        break;
      if (
        b.title.toLowerCase().includes(lq) ||
        (b.author ?? "").toLowerCase().includes(lq)
      )
        out.push({
          id: `b-${b.id}`,
          group: "books",
          label: b.title,
          sublabel: b.author ?? undefined,
          to: `/lector/${b.id}`,
        });
    }
    for (const d of decks) {
      if (out.filter((r) => r.group === "decks").length >= MAX_PER_GROUP) break;
      if (d.name.toLowerCase().includes(lq))
        out.push({
          id: `d-${d.id}`,
          group: "decks",
          label: d.name,
          to: `/mazos/${d.id}`,
        });
    }
    return out;
  }, [q, words, books, decks]);

  function go(r: Result) {
    onClose();
    navigate(r.to, { viewTransition: true });
  }

  function onKeyDown(e: React.KeyboardEvent) {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setHighlight((h) => Math.min(h + 1, results.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setHighlight((h) => Math.max(h - 1, 0));
    } else if (e.key === "Enter" && results[highlight]) {
      e.preventDefault();
      go(results[highlight]);
    }
  }

  const icons = { words: BookText, books: BookOpen, decks: Layers } as const;
  let lastGroup = "";

  return (
    <div onKeyDown={onKeyDown}>
      <div className="flex items-center gap-2 border-b border-border pb-3 pl-4 pr-12">
        <Search className="h-4 w-4 shrink-0 text-muted-foreground" />
        <input
          ref={inputRef}
          autoFocus
          value={q}
          onChange={(e) => {
            setQ(e.target.value);
            // Nueva búsqueda → resaltar el primer resultado (antes en un
            // useEffect, que provocaba un render extra en cascada).
            setHighlight(0);
          }}
          placeholder={t("globalSearch.placeholder")}
          className="h-9 flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
        />
        <kbd className="hidden rounded border border-border bg-muted px-1.5 py-0.5 text-micro text-muted-foreground sm:inline touch:hidden">
          esc
        </kbd>
      </div>
      <div className="max-h-80 overflow-y-auto p-2">
        {q && results.length === 0 && (
          <p className="px-3 py-6 text-center text-sm text-muted-foreground">
            {t("globalSearch.noResults", { q })}
          </p>
        )}
        {results.map((r, i) => {
          const showHeader = r.group !== lastGroup;
          lastGroup = r.group;
          const Icon = icons[r.group];
          return (
            <div key={r.id}>
              {showHeader && (
                <p className="eyebrow px-3 pb-1 pt-3">
                  {t(`globalSearch.groups.${r.group}`)}
                </p>
              )}
              <button
                onClick={() => go(r)}
                onMouseEnter={() => setHighlight(i)}
                className={`flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-sm ${
                  i === highlight ? "bg-accent" : ""
                }`}
              >
                <Icon className="h-4 w-4 shrink-0 text-muted-foreground" />
                <span className="min-w-0 flex-1 truncate">{r.label}</span>
                {r.sublabel && (
                  <span className="max-w-[40%] truncate text-xs text-muted-foreground">
                    {r.sublabel}
                  </span>
                )}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default function GlobalSearch() {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((o) => !o);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        aria-label={t("actions.search")}
        className="ml-auto flex h-10 w-10 items-center justify-center gap-2 rounded-md text-muted-foreground transition-colors hover:text-foreground sm:h-9 sm:w-64 sm:justify-start sm:border sm:border-border sm:bg-card sm:px-3 sm:text-sm sm:hover:border-foreground/30"
      >
        <Search className="h-5 w-5 sm:h-3.5 sm:w-3.5" />
        <span className="hidden flex-1 text-left sm:inline">
          {t("globalSearch.short")}
        </span>
        <kbd className="hidden rounded border border-border bg-muted px-1.5 py-0.5 font-sans text-micro sm:inline touch:hidden">
          Ctrl K
        </kbd>
      </button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="gap-0 p-0 pt-4 max-sm:top-3 max-sm:translate-y-0 sm:max-w-lg">
          <DialogTitle className="sr-only">{t("globalSearch.title")}</DialogTitle>
          {open && <SearchContent onClose={() => setOpen(false)} />}
        </DialogContent>
      </Dialog>
    </>
  );
}
