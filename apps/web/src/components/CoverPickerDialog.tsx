import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { BookOpen, Check } from "lucide-react";
import { useTranslation } from "@/i18n";

interface Cover {
  url: string;
  source: string;
}

interface CoverPickerDialogProps {
  open: boolean;
  title: string;
  author?: string | null;
  covers: Cover[];
  loading: boolean;
  onSelect: (url: string | null) => void;
}

export function CoverPickerDialog({
  open,
  title,
  author,
  covers,
  loading,
  onSelect,
}: CoverPickerDialogProps) {
  const [selected, setSelected] = useState<string | null>(null);
  const { t } = useTranslation("library");

  function handleConfirm() {
    onSelect(selected);
    setSelected(null);
  }

  function handleSkip() {
    onSelect(null);
    setSelected(null);
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        if (!o) handleSkip();
      }}
    >
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>{t("cover.title")}</DialogTitle>
          <DialogDescription>
            <span className="font-display text-foreground">{title}</span>
            {author && <span> · {author}</span>}
          </DialogDescription>
        </DialogHeader>

        {loading ? (
          <div className="grid grid-cols-3 gap-4 py-2 sm:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="aspect-[2/3] rounded-[3px]" />
            ))}
          </div>
        ) : covers.length === 0 ? (
          <div className="flex flex-col items-center gap-3 py-10 text-center">
            <BookOpen className="h-7 w-7 text-muted-foreground" />
            <p className="text-sm text-muted-foreground">
              {t("cover.none")}
            </p>
          </div>
        ) : (
          <div role="radiogroup" aria-label={t("cover.found")} className="grid grid-cols-3 gap-4 py-2 sm:grid-cols-4">
            {covers.map((c, i) => (
              <button
                key={i}
                role="radio"
                aria-checked={selected === c.url}
                aria-label={t("cover.item", { n: i + 1 })}
                onClick={() => setSelected(c.url === selected ? null : c.url)}
                className={`relative aspect-[2/3] overflow-hidden rounded-[3px] outline-none ring-offset-2 ring-offset-background transition-[box-shadow,opacity] focus-visible:ring-2 focus-visible:ring-ring ${
                  selected === c.url
                    ? "ring-2 ring-primary"
                    : selected
                      ? "opacity-60 hover:opacity-100"
                      : "hover:opacity-90"
                }`}
              >
                <img
                  src={c.url}
                  alt={`Portada ${i + 1}`}
                  className="h-full w-full object-cover"
                  onError={(e) => {
                    (
                      e.currentTarget.parentElement as HTMLElement
                    ).style.display = "none";
                  }}
                />
                {selected === c.url && (
                  <span className="absolute right-1.5 top-1.5 grid h-6 w-6 place-items-center rounded-full bg-primary text-primary-foreground">
                    <Check className="h-3.5 w-3.5" strokeWidth={2.5} />
                  </span>
                )}
              </button>
            ))}
          </div>
        )}

        <div className="flex flex-col-reverse gap-2 border-t border-border pt-4 sm:flex-row sm:justify-end">
          <Button variant="ghost" onClick={handleSkip}>
            {t("cover.noCover")}
          </Button>
          <Button
            onClick={handleConfirm}
            disabled={!selected && covers.length > 0}
          >
            {selected ? t("cover.use") : t("cover.continue")}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export async function searchBookCovers(
  title: string,
  author?: string | null,
): Promise<Cover[]> {
  const covers: Cover[] = [];

  try {
    const query = [title, author].filter(Boolean).join(" ");
    const encoded = encodeURIComponent(query);
    const res = await fetch(
      `https://openlibrary.org/search.json?q=${encoded}&limit=8&fields=cover_i,title,author_name`,
    );
    if (res.ok) {
      const data = await res.json();
      const seen = new Set<number>();
      for (const doc of data.docs ?? []) {
        if (doc.cover_i && !seen.has(doc.cover_i)) {
          seen.add(doc.cover_i);
          covers.push({
            url: `https://covers.openlibrary.org/b/id/${doc.cover_i}-L.jpg`,
            source: "openlibrary",
          });
          if (covers.length >= 6) break;
        }
      }
    }
  } catch (e) {
    console.warn("Cover search failed", e);
  }

  // Fallback: Google Books
  if (covers.length < 3) {
    try {
      const q = encodeURIComponent(
        `intitle:${title}${author ? `+inauthor:${author}` : ""}`,
      );
      const res = await fetch(
        `https://www.googleapis.com/books/v1/volumes?q=${q}&maxResults=6&printType=books`,
      );
      if (res.ok) {
        const data = await res.json();
        for (const item of data.items ?? []) {
          const thumb = item.volumeInfo?.imageLinks?.thumbnail;
          if (thumb) {
            const url = thumb
              .replace("http://", "https://")
              .replace("&zoom=1", "&zoom=3");
            if (!covers.some((c) => c.url === url)) {
              covers.push({ url, source: "google" });
              if (covers.length >= 6) break;
            }
          }
        }
      }
    } catch (e) {
      console.warn("Google Books cover search failed", e);
    }
  }

  return covers;
}
