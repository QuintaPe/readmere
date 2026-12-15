import { useState } from "react";
import { Search, Loader2 } from "lucide-react";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { escapeRegex } from "../lib/epub-highlight";
import type { ReaderThemeColors } from "@/types/reader";
import ReaderPanel from "./ReaderPanel";
import { useTranslation } from "@/i18n";

interface SearchResult {
  cfi: string;
  excerpt: string;
  chapter: string;
}

/**
 * Resalta las apariciones de `query` en el fragmento con elementos de React.
 * Antes se usaba dangerouslySetInnerHTML con el texto del EPUB: un libro con
 * "<img onerror=…>" en su texto podía ejecutar código en la app.
 */
function highlightMatches(text: string, query: string, color: string) {
  if (!query.trim()) return text;
  const parts = text.split(new RegExp(`(${escapeRegex(query)})`, "gi"));
  return parts.map((part, i) =>
    i % 2 === 1 ? (
      <mark
        key={i}
        className="rounded-[2px] px-px text-inherit"
        style={{ background: `${color}40` }}
      >
        {part}
      </mark>
    ) : (
      part
    ),
  );
}

interface SearchPanelProps {
  theme: ReaderThemeColors;
  results: SearchResult[];
  loading: boolean;
  onClose: () => void;
  onGoToResult: (cfi: string) => void;
  onSearch: (query: string) => void;
}

export default function SearchPanel({
  theme: t,
  results,
  loading,
  onClose,
  onGoToResult,
  onSearch,
}: SearchPanelProps) {
  const { t: tr } = useTranslation("reader");
  const [query, setQuery] = useState("");

  return (
    <ReaderPanel
      theme={t}
      title={tr("search")}
      onClose={onClose}
    >
      <div className="shrink-0 border-b px-4 py-3" style={{ borderColor: `${t.text}14` }}>
        <form
          role="search"
          onSubmit={(e) => {
            e.preventDefault();
            onSearch(query);
          }}
          className="relative"
        >
          <Search
            aria-hidden
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2"
            style={{ color: `${t.text}80` }}
          />
          <Input
            autoFocus
            type="search"
            aria-label={tr("search")}
            placeholder={tr("searchPanel.placeholder")}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="h-10 pl-9 text-sm"
            style={{
              background: `${t.text}0a`,
              color: t.text,
              borderColor: `${t.text}26`,
            }}
          />
        </form>
      </div>
      <ScrollArea className="h-0 flex-1">
        <div aria-live="polite">
          {loading && (
            <p className="flex items-center justify-center gap-2 px-4 py-8 text-sm" style={{ color: `${t.text}99` }}>
              <Loader2 className="h-4 w-4 animate-spin" /> {tr("searchPanel.searching")}
            </p>
          )}
          {!loading && results.length === 0 && (
            <p className="px-6 py-8 text-center text-sm" style={{ color: `${t.text}99` }}>
              {query ? tr("searchPanel.noResults") : tr("searchPanel.hint")}
            </p>
          )}
          {results.length > 0 && (
            <ul className="divide-y" style={{ borderColor: `${t.text}14` }}>
              {results.map((r, i) => (
                <li key={i} style={{ borderColor: `${t.text}14` }}>
                  <button
                    onClick={() => onGoToResult(r.cfi)}
                    className="w-full px-4 py-3 text-left outline-none transition-colors hover:bg-[color-mix(in_srgb,currentColor_7%,transparent)] focus-visible:bg-[color-mix(in_srgb,currentColor_10%,transparent)]"
                  >
                    {r.chapter && (
                      <span
                        className="mb-1 block truncate text-micro font-semibold uppercase tracking-[0.14em]"
                        style={{ color: `${t.text}99` }}
                      >
                        {r.chapter}
                      </span>
                    )}
                    <span className="prose-reading line-clamp-3 block text-sm" style={{ color: `${t.text}d9` }}>
                      {highlightMatches(r.excerpt, query, t.link)}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
          {results.length === 50 && (
            <p className="py-3 text-center text-micro" style={{ color: `${t.text}99` }}>
              {tr("searchPanel.capped")}
            </p>
          )}
        </div>
      </ScrollArea>
    </ReaderPanel>
  );
}
