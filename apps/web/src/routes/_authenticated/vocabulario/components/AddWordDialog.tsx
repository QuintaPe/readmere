import { useState } from "react";
import { createWord } from "@/modules/words";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Field } from "@/components/Field";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Loader2, Sparkles } from "lucide-react";
import { translateWord } from "@/lib/ai.functions";
import { toast } from "sonner";
import { useTranslation } from "@/i18n";

interface AddWordDialogProps {
  onDone: () => void;
}

export default function AddWordDialog({ onDone }: AddWordDialogProps) {
  const [term, setTerm] = useState("");
  const { t } = useTranslation(["study", "errors"]);
  const [translation, setTranslation] = useState("");
  const [definition, setDefinition] = useState("");
  const [example, setExample] = useState("");
  const [language, setLanguage] = useState("en");
  const [lemma, setLemma] = useState("");
  const [difficulty, setDifficulty] = useState("");
  const [loadingAi, setLoadingAi] = useState(false);
  const [loading, setLoading] = useState(false);

  async function fillWithAi() {
    if (!term.trim()) return toast.error(t("addWord.needTerm"));
    setLoadingAi(true);
    try {
      const result = await translateWord({
        data: {
          term: term.trim(),
          sourceLanguage: language,
          targetLanguage: "es",
        },
      });
      if (result.translation) setTranslation(result.translation);
      if (result.definition) setDefinition(result.definition);
      if (result.example) setExample(result.example);
      if (result.lemma && result.lemma !== term.trim()) setLemma(result.lemma);
      if (result.difficulty) setDifficulty(result.difficulty);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : t("errors:aiFailed"));
    } finally {
      setLoadingAi(false);
    }
  }

  async function save() {
    if (!term.trim()) return;
    setLoading(true);
    try {
      await createWord({
        term: term.trim(),
        translation: translation.trim() || null,
        definition: definition.trim() || null,
        example: example.trim() || null,
        language,
        source: "manual",
        lemma: lemma.trim() || null,
        difficulty: difficulty || null,
      });
      toast.success(t("addWord.added"));
      onDone();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : t("errors:saveFailed"));
    } finally {
      setLoading(false);
    }
  }

  return (
    <DialogContent className="sm:max-w-lg">
      <DialogHeader>
        <DialogTitle>{t("addWord.title")}</DialogTitle>
        <DialogDescription>
          {t("addWord.description")}
        </DialogDescription>
      </DialogHeader>
      <form
        className="space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          save();
        }}
      >
        <div className="grid grid-cols-[1fr_auto] gap-3">
          <Field label={t("addWord.term")} required>
            {(id) => (
              <Input
                id={id}
                value={term}
                onChange={(e) => setTerm(e.target.value)}
                autoFocus
                required
                className="font-display text-base"
                onKeyDown={(e) => {
                  // Intro en la palabra: rellenar con IA (no enviar)
                  if (e.key === "Enter") {
                    e.preventDefault();
                    fillWithAi();
                  }
                }}
              />
            )}
          </Field>
          <Field label={t("addWord.language")}>
            {(id) => (
              <Select value={language} onValueChange={setLanguage}>
                <SelectTrigger id={id} className="w-24">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {["en", "fr", "de", "it", "pt", "ja"].map((l) => (
                    <SelectItem key={l} value={l}>
                      {l.toUpperCase()}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          </Field>
        </div>

        <Button
          type="button"
          variant="outline"
          className="w-full gap-2"
          onClick={fillWithAi}
          disabled={loadingAi || !term.trim()}
        >
          {loadingAi ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Sparkles className="h-4 w-4" />
          )}
          {loadingAi ? t("addWord.filling") : t("addWord.fill")}
        </Button>

        <Field label={t("word.fields.translation")}>
          {(id) => (
            <Input id={id} value={translation} onChange={(e) => setTranslation(e.target.value)} />
          )}
        </Field>

        <div className="grid grid-cols-[1fr_auto] gap-3">
          <Field label={t("word.fields.lemma")}>
            {(id) => (
              <Input
                id={id}
                value={lemma}
                onChange={(e) => setLemma(e.target.value)}
                placeholder={t("addWord.lemmaPlaceholder")}
              />
            )}
          </Field>
          <Field label={t("word.fields.difficulty")}>
            {(id) => (
              <Select value={difficulty} onValueChange={setDifficulty}>
                <SelectTrigger id={id} className="w-24">
                  <SelectValue placeholder="—" />
                </SelectTrigger>
                <SelectContent>
                  {["A1", "A2", "B1", "B2", "C1", "C2"].map((l) => (
                    <SelectItem key={l} value={l}>
                      {l}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          </Field>
        </div>

        <Field label={t("word.fields.definition")}>
          {(id) => (
            <Textarea
              id={id}
              value={definition}
              onChange={(e) => setDefinition(e.target.value)}
              rows={2}
              className="prose-reading"
            />
          )}
        </Field>
        <Field
          label={t("word.fields.example")}
          hint={t("addWord.exampleHint")}
        >
          {(id) => (
            <Textarea
              id={id}
              value={example}
              onChange={(e) => setExample(e.target.value)}
              rows={2}
              className="prose-reading italic"
            />
          )}
        </Field>

        <DialogFooter>
          <Button type="submit" disabled={loading || !term.trim()}>
            {loading ? t("addWord.saving") : t("addWord.save")}
          </Button>
        </DialogFooter>
      </form>
    </DialogContent>
  );
}
