import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { ChevronLeft, ChevronRight, Download, Search } from "lucide-react";
import { useEffect, useState } from "react";

interface Props {
  search: string;
  onSearch: (v: string) => void;
  page: number;
  total: number;
  limit: number;
  onPage: (p: number) => void;
  onExport?: () => void;
  placeholder?: string;
}

export function TableControls({
  search,
  onSearch,
  page,
  total,
  limit,
  onPage,
  onExport,
  placeholder = "Buscar...",
}: Props) {
  const [draft, setDraft] = useState(search);
  const totalPages = Math.ceil(total / limit);

  useEffect(() => {
    const t = setTimeout(() => onSearch(draft), 300);
    return () => clearTimeout(t);
  }, [draft]);

  // Mismo lenguaje que las barras de la app (Vocabulario, Biblioteca):
  // búsqueda con lupa a 40 px, cifras tabulares y paginación con nombre.
  return (
    <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
      <div className="relative w-full max-w-xs">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder={placeholder}
          aria-label={placeholder}
          className="h-10 pl-9"
        />
      </div>
      <div className="flex items-center gap-3">
        {onExport && (
          <Button variant="outline" size="sm" className="gap-1.5" onClick={onExport}>
            <Download className="h-3.5 w-3.5" />
            CSV
          </Button>
        )}
        <span className="whitespace-nowrap text-xs text-muted-foreground figures">
          {total} resultados
        </span>
        <div className="flex items-center rounded-md border border-border">
          <Button
            size="icon"
            variant="ghost"
            className="h-8 w-8 rounded-r-none"
            aria-label="Página anterior"
            disabled={page <= 1}
            onClick={() => onPage(page - 1)}
          >
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <span className="border-x border-border px-2.5 text-xs leading-8 text-muted-foreground figures">
            {page} / {Math.max(1, totalPages)}
          </span>
          <Button
            size="icon"
            variant="ghost"
            className="h-8 w-8 rounded-l-none"
            aria-label="Página siguiente"
            disabled={page >= totalPages}
            onClick={() => onPage(page + 1)}
          >
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </div>
  );
}
