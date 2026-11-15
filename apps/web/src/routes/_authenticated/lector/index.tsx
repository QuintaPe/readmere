import { useAuth } from "@/auth/auth-context";
import { useRef, useState, useMemo } from "react";
import { Link, useNavigate } from "react-router-dom";
import { uploadBook, deleteBook } from "@/modules/books";
import { useBooks, invalidateBooks } from "@/hooks/useCollections";
import { useUndoableDelete } from "@/hooks/useUndoableDelete";
import { uploadEpubToStorage, deleteEpubFromStorage } from "@/lib/supabase";
import { deleteEpubFromCache } from "./$bookId/lib/epub-cache";
import { addDemoBook, findDemoBook } from "@/lib/demo-book";
import { activeAiProvider } from "@/lib/ai.functions";
import { Button, buttonVariants } from "@/components/ui/button";
import { PageHeader } from "@/components/PageHeader";
import { useTranslation } from "@/i18n";
import { EmptyState } from "@/components/EmptyState";
import { BookCover } from "@/components/BookCover";
import { ProgressRule } from "@/components/ProgressRule";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Upload, BookOpen, Search, ArrowRight } from "lucide-react";
import { toast } from "sonner";
import {
  CoverPickerDialog,
  searchBookCovers,
} from "@/components/CoverPickerDialog";
import { fetchBookMetadata } from "@/lib/ai.functions";
import BookCard from "./components/BookCard";
import { usePrefetch } from "@/lib/prefetch";
import BookDetailSheet from "./components/BookDetailSheet";
import type { Book } from "@/types";

// Estantería: portadas estrechas, mucho aire vertical para título y autor.
const SHELF_GRID =
  "mt-8 grid grid-cols-2 gap-x-5 gap-y-9 sm:grid-cols-3 sm:gap-x-7 md:grid-cols-4 lg:grid-cols-5";

interface Cover {
  url: string;
  source: string;
}

interface PendingUpload {
  file: File;
  title: string;
  author: string | null;
}

export default function Library() {
  const { user } = useAuth();
  const fileRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [pending, setPending] = useState<PendingUpload | null>(null);
  const [covers, setCovers] = useState<Cover[]>([]);
  const [searchingCovers, setSearchingCovers] = useState(false);
  const [detailBook, setDetailBook] = useState<Book | null>(null);
  const [q, setQ] = useState("");
  const [genreFilter, setGenreFilter] = useState("all");
  const [sortBy, setSortBy] = useState<
    "recent" | "alpha" | "progress" | "year"
  >("recent");

  const { books, loading } = useBooks();
  const { t } = useTranslation("library");
  usePrefetch("reader");

  // Borrado con deshacer: el libro desaparece al instante y el DELETE real
  // (fila + copia local + archivo en Storage) se difiere 5s.
  const { pendingDelete, queueDelete } = useUndoableDelete({
    onDelete: async (id) => {
      // Capturar filePath antes de borrar la fila: luego ya no hay de dónde.
      const filePath = books.find((b) => b.id === id)?.filePath;
      await deleteBook(id);
      // Limpieza best-effort del EPUB: copia local y archivo en Storage
      // (antes ambos quedaban huérfanos para siempre).
      void deleteEpubFromCache(id);
      // Y el índice de posiciones (locations) que el lector guardó en local
      try {
        Object.keys(localStorage)
          .filter((k) => k.startsWith(`epub-locations:v1:${id}:`))
          .forEach((k) => localStorage.removeItem(k));
      } catch { /* noop */ }
      if (filePath) deleteEpubFromStorage(filePath).catch(() => {});
    },
    onDeleted: invalidateBooks,
    label: "Libro eliminado",
  });

  const genres = useMemo(
    () =>
      [
        ...new Set<string>(books.map((b) => b.genre ?? "").filter(Boolean)),
      ].sort(),
    [books],
  );

  const filtered = useMemo(() => {
    let list = books.filter((b) => !pendingDelete.has(b.id));
    if (q) {
      const lq = q.toLowerCase();
      list = list.filter(
        (b) =>
          b.title.toLowerCase().includes(lq) ||
          (b.author ?? "").toLowerCase().includes(lq),
      );
    }
    if (genreFilter !== "all")
      list = list.filter((b) => b.genre === genreFilter);
    if (sortBy === "recent")
      list.sort(
        (a, b) =>
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
      );
    if (sortBy === "alpha") list.sort((a, b) => a.title.localeCompare(b.title));
    if (sortBy === "progress")
      list.sort((a, b) => (b.progress || 0) - (a.progress || 0));
    if (sortBy === "year")
      list.sort((a, b) => (b.publishedYear || 0) - (a.publishedYear || 0));
    return list;
  }, [books, q, genreFilter, sortBy, pendingDelete]);

  // "Leyendo ahora": el libro a medias abierto más recientemente. Solo se
  // destaca con la estantería sin filtrar (para no competir con una
  // búsqueda) y con al menos 3 libros: con menos, repetiría lo que ya se
  // ve en la estantería justo debajo.
  const reading = useMemo(() => {
    if (q || genreFilter !== "all" || books.length < 3) return null;
    return (
      books
        .filter(
          (b) =>
            !pendingDelete.has(b.id) &&
            (b.progress || 0) > 0 &&
            (b.progress || 0) < 1,
        )
        .sort(
          (a, b) =>
            new Date(b.lastOpenedAt || 0).getTime() -
            new Date(a.lastOpenedAt || 0).getTime(),
        )[0] ?? null
    );
  }, [books, q, genreFilter, pendingDelete]);
  const readingPct = Math.round((reading?.progress || 0) * 100);

  async function handleUpload(file: File) {
    if (!file.name.toLowerCase().endsWith(".epub"))
      return toast.error("Solo archivos EPUB");
    if (file.size > 50 * 1024 * 1024) return toast.error("Máximo 50MB");

    let title = file.name.replace(/\.epub$/i, "");
    let author: string | null = null;
    try {
      const ePubModule = await import("epubjs");
      const ePub = (ePubModule as { default: (input: ArrayBuffer) => unknown })
        .default;
      const buf = await file.arrayBuffer();
      const book = ePub(buf) as {
        loaded: { metadata: Promise<{ title?: string; creator?: string }> };
      };
      const meta = await book.loaded.metadata;
      if (meta.title) title = meta.title;
      if (meta.creator) author = meta.creator;
    } catch (e) {
      console.warn("epub meta failed", e);
    }

    setPending({ file, title, author });
    setSearchingCovers(true);
    setCovers([]);

    const found = await searchBookCovers(title, author);
    setCovers(found);
    setSearchingCovers(false);
  }

  async function handleCoverSelected(coverUrl: string | null) {
    if (!pending) return;
    const { file, title, author } = pending;
    setPending(null);

    setUploading(true);
    try {
      const [metadata, filePath] = await Promise.all([
        fetchBookMetadata({ title, author }),
        uploadEpubToStorage(file, user.id),
      ]);

      await uploadBook({
        filePath,
        title,
        author,
        coverPath: coverUrl,
        synopsis: metadata?.synopsis,
        genre: metadata?.genre,
        publishedYear: metadata?.publishedYear,
      });
      toast.success("Libro añadido");
      invalidateBooks();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Error al subir");
    } finally {
      setUploading(false);
    }
  }

  const navigate = useNavigate();
  const [addingDemo, setAddingDemo] = useState(false);

  // Onboarding: un clásico de dominio público listo en un clic, para poder
  // probar el lector sin tener un EPUB a mano.
  async function tryDemoBook() {
    const existing = findDemoBook(books);
    if (existing)
      return navigate(`/lector/${existing.id}`, {
        viewTransition: true,
        state: { coverPath: existing.coverPath, title: existing.title },
      });
    setAddingDemo(true);
    try {
      const created = await addDemoBook();
      invalidateBooks();
      navigate(`/lector/${created.id}`, {
        viewTransition: true,
        state: { coverPath: created.coverPath, title: created.title },
      });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Error al añadir el libro");
    } finally {
      setAddingDemo(false);
    }
  }

  function removeBook(id: string) {
    if (!queueDelete(id)) return;
    if (detailBook?.id === id) setDetailBook(null);
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8">
      <input
        ref={fileRef}
        type="file"
        accept=".epub,application/epub+zip"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) handleUpload(f);
          e.target.value = "";
        }}
      />
      <PageHeader
        eyebrow={
          books.length > 0
            ? t("count", { count: books.length })
            : t("shelfEyebrow")
        }
        title={t("title")}
        subtitle={
          books.length > 0
            ? t("subtitle")
            : t("subtitleEmpty")
        }
        actions={
          <Button
            disabled={uploading}
            onClick={() => fileRef.current?.click()}
            className="gap-2"
          >
            <Upload className="h-4 w-4" />
            {uploading ? t("uploading") : t("upload")}
          </Button>
        }
      />

      {reading && (
        <section className="rise mt-8 flex items-center gap-5 sm:gap-7">
          <Link
            to={`/lector/${reading.id}`}
            viewTransition
            state={{ coverPath: reading.coverPath, title: reading.title }}
            className="w-24 shrink-0 sm:w-28"
            tabIndex={-1}
            aria-hidden
          >
            <BookCover
              title={reading.title}
              author={reading.author}
              src={reading.coverPath}
            />
          </Link>
          <div className="min-w-0 flex-1">
            <p className="eyebrow">{t("readingNow")}</p>
            <h2 className="mt-2 font-display text-2xl font-medium leading-tight line-clamp-2 sm:text-3xl">
              {reading.title}
            </h2>
            <p className="mt-1 truncate text-sm text-muted-foreground">
              {reading.author || t("common:noAuthor")}
            </p>
            <div className="mt-4 flex max-w-sm items-center gap-3 text-xs text-muted-foreground figures">
              <ProgressRule value={readingPct} />
              <span className="shrink-0">{readingPct} %</span>
            </div>
            <Link
              to={`/lector/${reading.id}`}
              viewTransition
              state={{ coverPath: reading.coverPath, title: reading.title }}
              className={buttonVariants({ className: "mt-5 gap-2" })}
            >
              {t("continueReading")} <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </section>
      )}

      {books.length > 0 && (
        <div className="mt-8 space-y-3">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                className="h-10 pl-9 touch:h-11"
                aria-label={t("searchLabel")}
                placeholder={t("searchPlaceholder")}
                value={q}
                onChange={(e) => setQ(e.target.value)}
              />
            </div>
            <Select
              value={sortBy}
              onValueChange={(v) =>
                setSortBy(v as "recent" | "alpha" | "progress" | "year")
              }
            >
              <SelectTrigger className="h-10 w-full touch:h-11 sm:w-44">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="recent">{t("sort.recent")}</SelectItem>
                <SelectItem value="alpha">{t("sort.alpha")}</SelectItem>
                <SelectItem value="progress">{t("sort.progress")}</SelectItem>
                <SelectItem value="year">{t("sort.year")}</SelectItem>
              </SelectContent>
            </Select>
          </div>
          {genres.length > 0 && (
            <div
              role="group"
              aria-label={t("genreFilter")}
              className="-mx-4 flex gap-1.5 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0"
            >
              {["all", ...genres].map((g) => {
                const active = genreFilter === g;
                return (
                  <button
                    key={g}
                    aria-pressed={active}
                    onClick={() => setGenreFilter(g)}
                    className={`shrink-0 rounded-full border px-3 py-1 text-xs transition-colors touch:py-2 ${
                      active
                        ? "border-foreground bg-foreground text-background"
                        : "border-border text-muted-foreground hover:border-foreground/40 hover:text-foreground"
                    }`}
                  >
                    {g === "all" ? t("allGenres") : g}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}

      <CoverPickerDialog
        open={!!pending}
        title={pending?.title ?? ""}
        author={pending?.author}
        covers={covers}
        loading={searchingCovers}
        onSelect={handleCoverSelected}
      />

      <BookDetailSheet
        book={detailBook}
        onClose={() => setDetailBook(null)}
        onRemove={removeBook}
        onSaved={(updated) => setDetailBook(updated)}
      />

      {loading ? (
        <div className={SHELF_GRID}>
          {Array.from({ length: 10 }).map((_, i) => (
            <div key={i} className="space-y-2.5">
              <Skeleton className="aspect-[2/3] w-full rounded-[3px]" />
              <Skeleton className="h-4 w-3/4" />
              <Skeleton className="h-3 w-1/2" />
            </div>
          ))}
        </div>
      ) : books.length === 0 ? (
        <EmptyState
          className="mt-10"
          title="Así funciona Readmere"
          actions={
            <>
              <Button
                disabled={uploading || addingDemo}
                onClick={() => fileRef.current?.click()}
                className="gap-2"
              >
                <Upload className="h-4 w-4" />
                {uploading ? "Subiendo..." : "Subir mi primer libro"}
              </Button>
              <Button
                variant="outline"
                disabled={uploading || addingDemo}
                onClick={tryDemoBook}
                className="gap-2"
              >
                <BookOpen className="h-4 w-4" />
                {addingDemo
                  ? "Preparando..."
                  : "Probar con Alicia en el País de las Maravillas"}
              </Button>
            </>
          }
        >
          <ol className="mx-auto mt-4 grid max-w-2xl gap-6 text-left sm:grid-cols-3">
            {[
              "Sube un EPUB (o abre el libro de ejemplo).",
              "Toca cualquier palabra mientras lees para traducirla y guardarla.",
              "Repásala con flashcards justo cuando la ibas a olvidar.",
            ].map((text, i) => (
              <li key={i} className="border-t border-border pt-3">
                <span className="font-display text-2xl font-medium text-primary figures">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <p className="mt-1.5 text-sm leading-relaxed">{text}</p>
              </li>
            ))}
          </ol>

          {!activeAiProvider() && (
            <p className="mx-auto mt-8 max-w-sm text-xs leading-relaxed">
              Las traducciones al tocar una palabra usan una clave de IA
              gratuita (Groq o Gemini).{" "}
              <Link
                to="/ajustes"
                className="font-medium text-primary underline-offset-4 hover:underline"
              >
                Configúrala en Ajustes
              </Link>{" "}
              en un minuto.
            </p>
          )}
        </EmptyState>
      ) : (
        <>
          {/* Título solo para lectores de pantalla: ordena la jerarquía
            (h1 Biblioteca → h2 Estantería → h3 cada libro). */}
          <h2 className="sr-only">{t("shelf")}</h2>
          <div className={`stagger ${SHELF_GRID}`}>
            {filtered.length === 0 ? (
              <div className="col-span-full py-16 text-center">
                <span aria-hidden className="asterism">
                ⁂
                </span>
                <p className="mt-4 text-sm text-muted-foreground">
                  {t("noMatches")}
                </p>
              </div>
            ) : null}
            {filtered.map((b) => (
              <BookCard
                key={b.id}
                book={b}
                onOpenDetail={() => setDetailBook(b)}
              />
            ))}
          </div>
        </>
      )}
    </div>
  );
}
