import { useState } from "react";
import { Link } from "react-router-dom";
import { updateBook } from "@/modules/books";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Field } from "@/components/Field";
import { Textarea } from "@/components/ui/textarea";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { Clock, Pencil, Check, Trash2 } from "lucide-react";
import { BookCover } from "@/components/BookCover";
import { ProgressRule } from "@/components/ProgressRule";
import { toast } from "sonner";
import type { Book } from "@/types";
import { useTranslation, type TFunction } from "@/i18n";

function readingTimeLabel(progress: number, t: TFunction): string | null {
  if (progress <= 0) return null;
  if (progress >= 1) return t("detail.finished");
  const remainingMinutes = Math.round((1 - progress) * 8 * 60);
  if (remainingMinutes < 60) return `~${remainingMinutes} min`;
  const h = Math.floor(remainingMinutes / 60);
  const m = remainingMinutes % 60;
  return m > 0 ? `~${h}h ${m}min` : `~${h}h`;
}

type BookDraft = Partial<
  Pick<
    Book,
    "title" | "author" | "genre" | "publishedYear" | "synopsis" | "coverPath"
  >
>;

interface BookDetailSheetProps {
  book: Book | null;
  onClose: () => void;
  onRemove: (id: string) => void;
  onSaved: (updated: Book) => void;
}

export default function BookDetailSheet({
  book: detailBook,
  onClose,
  onRemove,
  onSaved,
}: BookDetailSheetProps) {
  const [editingBook, setEditingBook] = useState(false);
  const { t } = useTranslation(["library", "errors", "common"]);
  const [bookDraft, setBookDraft] = useState<BookDraft>({});

  async function saveBookEdit() {
    if (!detailBook) return;
    try {
      await updateBook(detailBook.id, bookDraft);
      const updated = { ...detailBook, ...bookDraft };
      setEditingBook(false);
      onSaved(updated);
      toast.success(t("detail.saved"));
    } catch (e) {
      toast.error(e instanceof Error ? e.message : t("errors:saveFailed"));
    }
  }

  function startEdit() {
    setEditingBook(true);
    setBookDraft({
      title: detailBook?.title ?? "",
      author: detailBook?.author ?? "",
      genre: detailBook?.genre ?? "",
      publishedYear: detailBook?.publishedYear ?? undefined,
      synopsis: detailBook?.synopsis ?? "",
      coverPath: detailBook?.coverPath ?? "",
    });
  }

  return (
    <Sheet
      open={!!detailBook}
      onOpenChange={(o) => {
        if (!o) {
          onClose();
          setEditingBook(false);
        }
      }}
    >
      <SheetContent className="flex w-full flex-col gap-0 p-0 sm:max-w-md">
        {detailBook && (
          <>
            <div className="flex items-start justify-between gap-3 border-b border-border p-6 pb-5 pr-14">
              <div className="min-w-0 flex-1">
                {(detailBook.genre || detailBook.publishedYear) && (
                  <p className="eyebrow mb-2 flex flex-wrap items-center gap-x-2">
                    {detailBook.genre && <span>{detailBook.genre}</span>}
                    {detailBook.genre && detailBook.publishedYear && (
                      <span aria-hidden>·</span>
                    )}
                    {detailBook.publishedYear && (
                      <span className="figures">{detailBook.publishedYear}</span>
                    )}
                  </p>
                )}
                <SheetTitle className="text-[1.75rem] leading-tight">
                  {detailBook.title}
                </SheetTitle>
                <p className="mt-1 text-sm text-muted-foreground">
                  {detailBook.author || t("detail.unknownAuthor")}
                </p>
              </div>
              {!editingBook && (
                <button
                  onClick={startEdit}
                  aria-label={t("detail.editAria")}
                  title={t("detail.edit")}
                  className="tap-target -mt-1 grid shrink-0 place-items-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
                >
                  <Pencil className="h-4 w-4" />
                </button>
              )}
            </div>

            {editingBook ? (
              <div className="flex-1 overflow-y-auto p-6 space-y-4">
                {(
                  [
                    { label: t("detail.fields.title"), key: "title", multiline: false },
                    { label: t("detail.fields.author"), key: "author", multiline: false },
                    { label: t("detail.fields.genre"), key: "genre", multiline: false },
                    {
                      label: t("detail.fields.publishedYear"),
                      key: "publishedYear",
                      multiline: false,
                    },
                    {
                      label: t("detail.fields.coverPath"),
                      key: "coverPath",
                      multiline: false,
                    },
                    {
                      label: t("detail.fields.synopsis"),
                      key: "synopsis",
                      multiline: true,
                    },
                  ] as {
                    label: string;
                    key: keyof BookDraft;
                    multiline: boolean;
                  }[]
                ).map(({ label, key, multiline }) => (
                  <Field key={key} label={label}>
                    {(id) =>
                      multiline ? (
                        <Textarea
                          id={id}
                          className="prose-reading"
                          rows={3}
                          value={String(bookDraft[key] ?? "")}
                          onChange={(e) =>
                            setBookDraft((d) => ({
                              ...d,
                              [key]: e.target.value,
                            }))
                          }
                        />
                      ) : (
                        <Input
                          id={id}
                          value={String(bookDraft[key] ?? "")}
                          onChange={(e) =>
                            setBookDraft((d) => ({
                              ...d,
                              [key]: e.target.value,
                            }))
                          }
                        />
                      )
                    }
                  </Field>
                ))}
              </div>
            ) : (
              <div className="flex-1 overflow-y-auto p-6 space-y-6">
                <div className="mx-auto w-40">
                  <BookCover
                    title={detailBook.title}
                    author={detailBook.author}
                    src={detailBook.coverPath}
                  />
                </div>

                <div>
                  <div className="mb-2 flex items-baseline justify-between text-xs text-muted-foreground figures">
                    <span className="eyebrow">{t("detail.progress")}</span>
                    <span className="flex items-center gap-3">
                      {readingTimeLabel(detailBook.progress || 0, t) && (
                        <span className="flex items-center gap-1">
                          <Clock className="h-3 w-3" />
                          {readingTimeLabel(detailBook.progress || 0, t)}
                        </span>
                      )}
                      <span className="text-foreground">
                        {Math.round((detailBook.progress || 0) * 100)} %
                      </span>
                    </span>
                  </div>
                  <ProgressRule
                    value={Math.round((detailBook.progress || 0) * 100)}
                    label={t("detail.progressLabel")}
                  />
                </div>

                {detailBook.synopsis && (
                  <div>
                    <p className="eyebrow mb-3">{t("detail.fields.synopsis")}</p>
                    <p className="prose-reading dropcap text-reading text-foreground/90">
                      {detailBook.synopsis}
                    </p>
                  </div>
                )}
              </div>
            )}

            <div className="flex gap-2 border-t border-border p-6 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
              {editingBook ? (
                <>
                  <Button
                    variant="outline"
                    className="flex-1"
                    onClick={() => setEditingBook(false)}
                  >
                    {t("common:actions.cancel")}
                  </Button>
                  <Button className="flex-1 gap-2" onClick={saveBookEdit}>
                    <Check className="h-4 w-4" /> {t("common:actions.save")}
                  </Button>
                </>
              ) : (
                <>
                  <Link
                    to={`/lector/${detailBook.id}`}
                    viewTransition
                    state={{ coverPath: detailBook.coverPath, title: detailBook.title }}
                    className={buttonVariants({ className: "flex-1" })}
                  >
                    {(detailBook.progress || 0) > 0
                      ? t("detail.continue")
                      : t("detail.readNow")}
                  </Link>
                  <Button
                    variant="outline"
                    size="icon"
                    aria-label={t("detail.delete")}
                    title={t("detail.delete")}
                    className="text-muted-foreground hover:border-destructive/50 hover:bg-destructive/10 hover:text-destructive"
                    onClick={() => onRemove(detailBook.id)}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </>
              )}
            </div>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}
