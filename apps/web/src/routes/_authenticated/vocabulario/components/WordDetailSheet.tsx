import { useState } from "react";
import { updateWord } from "@/modules/words";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { Volume2, Pencil, Check, Eye, EyeOff, Trash2, Bug } from "lucide-react";
import { srsToLevel, levelColor, isLeech } from "@/lib/srs";
import { speak } from "@/lib/speech";
import { toast } from "sonner";
import type { Word } from "@/types";

function srsDueLabel(due: string): { label: string; urgent: boolean } {
  const d = new Date(due);
  const now = new Date();
  const diff = Math.round(
    (d.getTime() - now.getTime()) / (1000 * 60 * 60 * 24),
  );
  if (diff <= 0) return { label: "Hoy", urgent: true };
  if (diff === 1) return { label: "Mañana", urgent: false };
  if (diff < 7) return { label: `${diff}d`, urgent: false };
  return {
    label: d.toLocaleDateString("es", { day: "numeric", month: "short" }),
    urgent: false,
  };
}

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
  const [editDraft, setEditDraft] = useState<EditDraft>({});

  async function saveEdit() {
    if (!detailWord) return;
    try {
      await updateWord(detailWord.id, editDraft);
      const updated = { ...detailWord, ...editDraft };
      setEditing(false);
      onSaved(updated);
      toast.success("Guardado");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Error al guardar");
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
            const due = srsDueLabel(detailWord.srsDue);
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
                        <span className="prose-reading text-sm italic text-primary">
                          {detailWord.partOfSpeech}
                        </span>
                      )}
                      {detailWord.difficulty && (
                        <span className="rounded-full border border-border px-2 py-0.5 text-[11px] text-muted-foreground">
                          {detailWord.difficulty}
                        </span>
                      )}
                      {detailWord.lemma &&
                        detailWord.lemma !== detailWord.term && (
                        <span className="text-xs text-muted-foreground">
                            base:{" "}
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
                      aria-label={`Pronunciar ${detailWord.term}`}
                      title="Pronunciar"
                      className="tap-target grid place-items-center rounded-md text-primary transition-colors hover:bg-primary/10"
                    >
                      <Volume2 className="h-5 w-5" />
                    </button>
                    {!editing && (
                      <button
                        onClick={startEdit}
                        aria-label="Editar palabra"
                        title="Editar"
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
                          label: "Traducción",
                          key: "translation",
                          multiline: false,
                        },
                        {
                          label: "Fonética",
                          key: "phonetic",
                          multiline: false,
                        },
                        {
                          label: "Categoría gramatical",
                          key: "partOfSpeech",
                          multiline: false,
                        },
                        {
                          label: "Forma base",
                          key: "lemma",
                          multiline: false,
                        },
                        {
                          label: "Nivel CEFR",
                          key: "difficulty",
                          multiline: false,
                        },
                        {
                          label: "Definición",
                          key: "definition",
                          multiline: true,
                        },
                        { label: "Ejemplo", key: "example", multiline: true },
                        {
                          label: "Sinónimos",
                          key: "synonyms",
                          multiline: false,
                        },
                      ] as {
                        label: string;
                        key: keyof EditDraft;
                        multiline: boolean;
                      }[]
                    ).map(({ label, key, multiline }) => (
                      <div key={key}>
                        <Label className="text-xs text-muted-foreground">
                          {label}
                        </Label>
                        {multiline ? (
                          <Textarea
                            className="mt-1"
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
                            className="mt-1"
                            value={editDraft[key] ?? ""}
                            onChange={(e) =>
                              setEditDraft((d) => ({
                                ...d,
                                [key]: e.target.value,
                              }))
                            }
                          />
                        )}
                      </div>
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
                      <p className="prose-reading text-[15px] text-foreground/85">
                        {detailWord.definition}
                      </p>
                    )}
                    {detailWord.example && (
                      <blockquote className="prose-reading border-l-2 border-highlight pl-4 text-[15px] italic text-foreground/80">
                        {detailWord.example}
                      </blockquote>
                    )}
                    {detailWord.synonyms && (
                      <div>
                        <p className="eyebrow mb-2">Sinónimos</p>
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
                          Esta palabra se te resiste ({detailWord.srsLapses}{" "}
                          fallos). Prueba a editar la traducción o el ejemplo
                          para hacerla más memorable, o ignórala por un tiempo.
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
                        Repaso espaciado
                      </p>
                      <dl className="divide-y divide-border border-y border-border">
                        {(
                        [
                          [
                            "Próximo repaso",
                            detailWord.status === "ignored"
                              ? "Ignorada"
                              : due.label,
                            due.urgent && detailWord.status !== "ignored",
                          ],
                          ["Repasos", String(detailWord.srsReps ?? 0), false],
                          ["Fallos", String(detailWord.srsLapses ?? 0), false],
                          [
                            "Nivel SRS",
                            detailWord.status === "ignored"
                              ? "Ignorada"
                              : `${level} / 10`,
                            false,
                          ],
                          ...(detailWord.source
                            ? [["Fuente", detailWord.source, false]]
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
                        Cancelar
                      </Button>
                      <Button className="flex-1 gap-2" onClick={saveEdit}>
                        <Check className="h-4 w-4" /> Guardar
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
                            <Eye className="h-4 w-4" /> Activar
                          </>
                        ) : (
                          <>
                            <EyeOff className="h-4 w-4" /> Ignorar
                          </>
                        )}
                      </Button>
                      <Button
                        variant="destructive"
                        size="icon"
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
