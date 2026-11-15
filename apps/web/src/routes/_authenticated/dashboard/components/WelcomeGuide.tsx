import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Check, X, ArrowRight, BookOpen, Upload, KeyRound } from "lucide-react";
import { toast } from "sonner";
import { Button, buttonVariants } from "@/components/ui/button";
import { ProgressRule } from "@/components/ProgressRule";
import { activeAiProvider } from "@/lib/ai.functions";
import { addDemoBook, findDemoBook } from "@/lib/demo-book";
import { invalidateBooks } from "@/hooks/useCollections";
import { updateProfile } from "@/modules/profiles";
import { LANGS } from "../../ajustes/constants";
import { useTranslation, Trans } from "@/i18n";
import type { Book } from "@/types";
import {
  GUIDE_DISMISSED_KEY,
  GUIDE_LANG_KEY,
  readFlag,
  writeFlag,
} from "../lib/onboarding";

interface WelcomeGuideProps {
  books: Book[];
  nativeLanguage: string;
  targetLanguage: string;
  onDismiss: () => void;
}

/**
 * Primeros pasos para una cuenta nueva: idioma → traducción → libro →
 * primera palabra. Cada paso se marca solo al cumplirse, y solo el paso en
 * curso muestra su acción, para que siempre haya una única cosa que hacer.
 */
export default function WelcomeGuide({
  books,
  nativeLanguage,
  targetLanguage,
  onDismiss,
}: WelcomeGuideProps) {
  const navigate = useNavigate();
  const { t, i18n } = useTranslation("dashboard");
  // Nombre de cada idioma en el idioma de la interfaz ("Inglés" / "English")
  const langName = (code: string, fallback: string) => {
    try {
      const n = new Intl.DisplayNames([i18n.language], { type: "language" }).of(code);
      return n ? n.charAt(0).toUpperCase() + n.slice(1) : fallback;
    } catch {
      return fallback;
    }
  };
  const [lang, setLang] = useState(targetLanguage);
  const [langChosen, setLangChosen] = useState(readFlag(GUIDE_LANG_KEY) === "1");
  const [busy, setBusy] = useState(false);

  const aiReady = !!activeAiProvider();
  const recent = [...books].sort(
    (a, b) =>
      new Date(b.lastOpenedAt || b.createdAt).getTime() -
      new Date(a.lastOpenedAt || a.createdAt).getTime(),
  )[0];

  async function chooseLanguage(v: string) {
    setLang(v);
    try {
      await updateProfile({ targetLanguage: v });
      writeFlag(GUIDE_LANG_KEY, "1");
      setLangChosen(true);
    } catch {
      toast.error(t("guide.langError"));
    }
  }

  async function openDemo() {
    setBusy(true);
    try {
      const book = findDemoBook(books) ?? (await addDemoBook());
      invalidateBooks();
      navigate(`/lector/${book.id}`, { viewTransition: true });
    } catch {
      toast.error(t("guide.demoError"));
      setBusy(false);
    }
  }

  const steps = [
    { key: "lang", title: t("guide.steps.lang"), done: langChosen },
    { key: "ai", title: t("guide.steps.ai"), done: aiReady },
    { key: "book", title: t("guide.steps.book"), done: books.length > 0 },
    { key: "word", title: t("guide.steps.word"), done: false },
  ] as const;
  const current = steps.findIndex((s) => !s.done);
  const doneCount = steps.filter((s) => s.done).length;

  return (
    <section
      aria-labelledby="guide-title"
      className="card-elevated rise relative overflow-hidden rounded-lg p-6 sm:p-8"
    >
      <button
        onClick={() => {
          writeFlag(GUIDE_DISMISSED_KEY, "1");
          onDismiss();
        }}
        aria-label={t("guide.hide")}
        title={t("guide.hideShort")}
        className="tap-target absolute right-3 top-3 grid place-items-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
      >
        <X className="h-4 w-4" />
      </button>

      <p className="eyebrow">{t("guide.eyebrow")}</p>
      <h2 id="guide-title" className="mt-2 pr-10 font-display text-3xl font-medium leading-tight">
        {t("guide.title")}
      </h2>
      <div className="mt-4 flex max-w-sm items-center gap-3 text-xs text-muted-foreground figures">
        <ProgressRule value={(doneCount / steps.length) * 100} label={t("guide.progressLabel")} />
        <span className="shrink-0">
          {t("guide.progress", { done: doneCount, total: steps.length })}
        </span>
      </div>

      <ol className="mt-6 divide-y divide-border border-y border-border">
        {steps.map((s, i) => {
          const isCurrent = i === current;
          return (
            <li key={s.key} className="flex gap-4 py-4" aria-current={isCurrent ? "step" : undefined}>
              <span
                aria-hidden
                className={`mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-full text-sm font-semibold figures ${
                  s.done
                    ? "bg-success text-background"
                    : isCurrent
                      ? "bg-primary text-primary-foreground"
                      : "border border-border text-muted-foreground"
                }`}
              >
                {s.done ? <Check className="h-4 w-4" strokeWidth={2.5} /> : i + 1}
              </span>
              <div className="min-w-0 flex-1">
                <p
                  className={`font-medium ${
                    s.done ? "text-muted-foreground line-through decoration-border" : ""
                  }`}
                >
                  {s.title}
                  <span className="sr-only">{s.done ? t("guide.done") : ""}</span>
                </p>

                {isCurrent && s.key === "lang" && (
                  <div className="mt-3">
                    <div className="flex flex-wrap gap-1.5" role="group" aria-label={t("guide.langGroup")}>
                      {LANGS.filter((l) => l.v !== nativeLanguage).map((l) => (
                        <button
                          key={l.v}
                          onClick={() => chooseLanguage(l.v)}
                          aria-pressed={lang === l.v}
                          className={`rounded-full border px-3 py-1.5 text-sm transition-colors touch:py-2 ${
                            lang === l.v
                              ? "border-foreground bg-foreground text-background"
                              : "border-border hover:border-foreground/40"
                          }`}
                        >
                          <span aria-hidden className="mr-1">{l.flag}</span>
                          {langName(l.v, l.label)}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {isCurrent && s.key === "ai" && (
                  <div className="mt-2 space-y-3">
                    <p className="max-w-prose text-sm text-muted-foreground">
                      {t("guide.aiBody")}
                    </p>
                    <Link to="/ajustes" viewTransition className={buttonVariants({ className: "gap-2" })}>
                      <KeyRound className="h-4 w-4" /> {t("guide.aiCta")}
                    </Link>
                  </div>
                )}

                {isCurrent && s.key === "book" && (
                  <div className="mt-3 flex flex-wrap gap-2">
                    <Button onClick={openDemo} disabled={busy} className="gap-2">
                      <BookOpen className="h-4 w-4" />
                      {busy ? t("guide.preparing") : t("guide.demo")}
                    </Button>
                    <Link
                      to="/lector"
                      viewTransition
                      className={buttonVariants({ variant: "outline", className: "gap-2" })}
                    >
                      <Upload className="h-4 w-4" /> {t("guide.upload")}
                    </Link>
                  </div>
                )}

                {isCurrent && s.key === "word" && recent && (
                  <div className="mt-2 space-y-3">
                    <p className="max-w-prose text-sm text-muted-foreground">
                      <Trans
                        t={t}
                        i18nKey="guide.wordBody"
                        values={{ title: recent.title }}
                        components={{ title: <span className="font-display text-foreground" /> }}
                      />
                    </p>
                    <Link
                      to={`/lector/${recent.id}`}
                      viewTransition
                      state={{ coverPath: recent.coverPath, title: recent.title }}
                      className={buttonVariants({ className: "gap-2" })}
                    >
                      {t("guide.openBook")} <ArrowRight className="h-4 w-4" />
                    </Link>
                  </div>
                )}
              </div>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
