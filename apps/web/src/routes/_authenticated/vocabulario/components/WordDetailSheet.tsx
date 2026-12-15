import { useState } from "react";
import { updateWord } from "@/modules/words";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Field } from "@/components/Field";
import { Textarea } from "@/components/ui/textarea";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { Volume2, Pencil, Check, Eye, EyeOff, Trash2, Bug } from "lucide-react";
import { srsToLevel, levelColor, isLeech } from "@/lib/srs";
import { srsDueLabel } from "../lib/due-label";
import { speak } from "@/lib/speech";
import { toast } from "sonner";
import type { Word } from "@/types";
import { useTranslation } from "@/i18n";


type EditDraft = Partial<
  Pick<
    Word,
    | "translation"
    | "definition"
    | "example"
    | "phonetic"
    | "partOfSpeech"
    | "synonyms"
    | "lemma"
    | "difficulty"
  >
>;

interface WordDetailSheetProps {
  word: Word | null;
  onClose: () => void;
  onDelete: (id: string) => void;
  onToggleIgnore: (id: string, currentStatus: string) => void;
  onSaved: (updated: Word) => void;
}

export default function WordDetailSheet({
  word: detailWord,
  onClose,
  onDelete,
  onToggleIgnore,
  onSaved,
}: WordDetailSheetProps) {
  const [editing, setEditing] = useState(false);
  const { t, i18n } = useTranslation(["study", "errors", "common"]);
  const [editDraft, setEditDraft] = useState<EditDraft>({});

  async function saveEdit() {
    if (!detailWord) return;
    try {
      await updateWord(detailWord.id, editDraft);
      const updated = { ...detailWord, ...editDraft };
      setEditing(false);
      onSaved(updated);
      toast.success(t("word.saved"));
    } catch (e) {
      toast.error(e instanceof Error ? e.message : t("errors:saveFailed"));
    }
  }

  function startEdit() {
    setEditing(true);
    setEditDraft({
      translation: detailWord?.translation ?? "",
      definition: detailWord?.definition ?? "",
      example: detailWord?.example ?? "",
      phonetic: detailWord?.phonetic ?? "",
      partOfSpeech: detailWord?.partOfSpeech ?? "",
      synonyms: detailWord?.synonyms ?? "",
      lemma: detailWord?.lemma ?? "",
      difficulty: detailWord?.difficulty ?? "",
    });
  }

  return (
    <Sheet
      open={!!detailWord}
      onOpenChange={(o) => {
        if (!o) {
          onClose();
          setEditing(false);
        }
      }}
    >
      <SheetContent className="flex w-full flex-col gap-0 p-0 sm:max-w-md">
        {detailWord &&
          (() => {
            const level = srsToLevel(
              detailWord.srsInterval,
              detailWord.srsReps,
            );
            const color =
              detailWord.status === "ignored"
                ? "var(--status-ignored)"
                : levelColor(level);
            const due = srsDueLabel(
              detailWord.srsDue,
              undefined,
              i18n.language,
            );
            return (
              <>
                {/* pr-14: deja sitio a la X de cerrar de la hoja */}
                <div className="flex items-start justify-between gap-3 border-b border-border p-6 pb-5 pr-14">
                  <div className="min-w-0 flex-1">
                    <SheetTitle className="break-words text-4xl leading-tight">
                      {detailWord.term}
                    </SheetTitle>
                    {detailWord.phonetic && (
                      <p className="mt-1 text-sm text-muted-foreground">
                        {detailWord.phonetic}
                      </p>
                    )}
                    <div className="mt-2 flex flex-wrap items-center gap-1.5">
                      {detailWord.partOfSpeech && (
                        <span className="prose-reading text-sm italic text-muted-foreground">
                          {detailWord.partOfSpeech}
                        </span>
                      )}
                      {detailWord.difficulty && (
                        <span className="rounded-full border border-border px-2 py-0.5 text-micro text-muted-foreground">
                          {detailWord.difficulty}
                        </span>
                      )}
                      {detailWord.lemma &&
                        detailWord.lemma !== detailWord.term && (
                        <span className="text-xs text-muted-foreground">
                            {t("word.base")}{" "}
                          <span className="font-medium text-foreground">
                            {detailWord.lemma}
                          </span>
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-0.5">
                    <button
                      onClick={() =>
                        speak(detailWord.term, detailWord.language || "en")
                      }
                      aria-label={t("vocab.pronounce", { term: detailWord.term })}
                      title={t("word.pronounce")}
                      className="tap-target grid place-items-center rounded-md text-primary transition-colors hover:bg-primary/10"
                    >
                      <Volume2 className="h-5 w-5" />
                    </button>
                    {!editing && (
                      <button
                        onClick={startEdit}
                        aria-label={t("word.editAria")}
                        title={t("word.edit")}
                        className="tap-target grid place-items-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                </div>

                {editing ? (
                  <div className="flex-1 overflow-y-auto p-6 space-y-4">
                    {(
                      [
                        {
                          label: t("word.fields.translation"),
                          key: "translation",
                          multiline: false,
                        },
                        {
                          label: t("word.fields.phonetic"),
                          key: "phonetic",
                          multiline: false,
                        },
                        {
                          label: t("word.fields.partOfSpeech"),
                          key: "partOfSpeech",
                          multiline: false,
                        },
                        {
                          label: t("word.fields.lemma"),
                          key: "lemma",
                          multiline: false,
                        },
                        {
                          label: t("word.fields.difficulty"),
                          key: "difficulty",
                          multiline: false,
                        },
                        {
                          label: t("word.fields.definition"),
                          key: "definition",
                          multiline: true,
                        },
                        {
                          label: t("word.fields.example"),
                          key: "example",
                          multiline: true,
                        },
                        {
                          label: t("word.fields.synonyms"),
                          key: "synonyms",
                          multiline: false,
                        },
                      ] as {
                        label: string;
                        key: keyof EditDraft;
                        multiline: boolean;
                      }[]
                    ).map(({ label, key, multiline }) => (
                      <Field key={key} label={label}>
                        {(id) =>
                          multiline ? (
                            <Textarea
                              id={id}
                              className="prose-reading"
                              rows={2}
                              value={editDraft[key] ?? ""}
                              onChange={(e) =>
                                setEditDraft((d) => ({
                                  ...d,
                                  [key]: e.target.value,
                                }))
                              }
                            />
                          ) : (
                            <Input
                              id={id}
                              value={editDraft[key] ?? ""}
                              onChange={(e) =>
                                setEditDraft((d) => ({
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
                  <div className="flex-1 overflow-y-auto p-6 space-y-7">
                    {detailWord.translation && (
                      <p className="font-display text-2xl font-medium text-primary">
                        {detailWord.translation}
                      </p>
                    )}
                    {detailWord.definition && (
                      <p className="prose-reading text-reading text-foreground/85">
                        {detailWord.definition}
                      </p>
                    )}
                    {detailWord.example && (
                      <blockquote className="prose-reading border-l-2 border-highlight pl-4 text-reading italic text-foreground/80">
                        {detailWord.example}
                      </blockquote>
                    )}
                    {detailWord.synonyms && (
                      <div>
                        <p className="eyebrow mb-2">{t("word.fields.synonyms")}</p>
                        <div className="flex flex-wrap gap-1.5">
                          {detailWord.synonyms
                            .split(",")
                            .map((s) => s.trim())
                            .filter(Boolean)
                            .map((s) => (
                              <span
                                key={s}
                                className="rounded-full border border-border px-2.5 py-0.5 text-sm"
                              >
                                {s}
                              </span>
                            ))}
                        </div>
                      </div>
                    )}
                    {isLeech(detailWord) && detailWord.status !== "ignored" && (
                      <div className="flex items-start gap-2.5 rounded-md border border-warning/40 bg-warning/10 p-3.5 text-sm">
                        <Bug className="mt-0.5 h-4 w-4 shrink-0 text-warning" />
                        <p className="leading-relaxed text-muted-foreground">
                          {t("word.leechBody", { count: detailWord.srsLapses })}
                        </p>
                      </div>
                    )}
                    <div>
                      <p className="eyebrow mb-2 flex items-center gap-2">
                        <span
                          aria-hidden
                          className="h-2 w-2 rounded-full"
                          style={{ background: color }}
                        />
                        {t("word.srs")}
                      </p>
                      <dl className="divide-y divide-border border-y border-border">
                        {(
                        [
                          [
                            t("word.nextReview"),
                            detailWord.status === "ignored"
                              ? t("status.ignored")
                              : due.label,
                            due.urgent && detailWord.status !== "ignored",
                          ],
                          [t("word.reviews"), String(detailWord.srsReps ?? 0), false],
                          [t("word.lapses"), String(detailWord.srsLapses ?? 0), false],
                          [
                            t("word.srsLevel"),
                            detailWord.status === "ignored"
                              ? t("status.ignored")
                              : `${level} / 10`,
                            false,
                          ],
                          ...(detailWord.source
                            ? [[t("word.source"), detailWord.source, false]]
                            : []),
                        ] as [string, string, boolean][]
                        ).map(([label, value, highlight]) => (
                          <div
                            key={label}
                            className="flex items-center justify-between gap-4 py-2 text-sm"
                          >
                            <dt className="text-muted-foreground">{label}</dt>
                            <dd
                              className={`truncate figures ${
                                highlight ? "font-medium text-primary" : ""
                              }`}
                            >
                              {value}
                            </dd>
                          </div>
                        ))}
                      </dl>
                    </div>
                  </div>
                )}

                <div className="flex gap-2 border-t border-border p-6 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
                  {editing ? (
                    <>
                      <Button
                        variant="outline"
                        className="flex-1"
                        onClick={() => setEditing(false)}
                      >
                        {t("common:actions.cancel")}
                      </Button>
                      <Button className="flex-1 gap-2" onClick={saveEdit}>
                        <Check className="h-4 w-4" /> {t("common:actions.save")}
                      </Button>
                    </>
                  ) : (
                    <>
                      <Button
                        variant="outline"
                        className="flex-1 gap-2"
                        onClick={() =>
                          onToggleIgnore(detailWord.id, detailWord.status)
                        }
                      >
                        {detailWord.status === "ignored" ? (
                          <>
                            <Eye className="h-4 w-4" /> {t("word.activate")}
                          </>
                        ) : (
                          <>
                            <EyeOff className="h-4 w-4" /> {t("word.ignore")}
                          </>
                        )}
                      </Button>
                      <Button
                        variant="destructive"
                        size="icon"
                        aria-label={t("word.deleteAria", { term: detailWord.term })}
                        onClick={() => onDelete(detailWord.id)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </>
                  )}
                </div>
              </>
            );
          })()}
      </SheetContent>
    </Sheet>
  );
}
