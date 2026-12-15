import { Link } from "react-router-dom";
import { ArrowUpRight, Volume2 } from "lucide-react";
import { speak } from "@/lib/speech";
import { useTranslation } from "@/i18n";
import type { Word } from "@/types";

interface WordOfTheDayProps {
  word: Word;
  /** Título del libro donde se encontró, si se conoce. */
  bookTitle?: string | null;
}

/** Resalta la palabra dentro de su frase de ejemplo (sin distinguir mayúsculas). */
function highlight(sentence: string, term: string) {
  const i = sentence.toLowerCase().indexOf(term.toLowerCase());
  if (i < 0) return sentence;
  return (
    <>
      {sentence.slice(0, i)}
      <mark className="rounded-[2px] bg-highlight/30 px-0.5 text-inherit not-italic">
        {sentence.slice(i, i + term.length)}
      </mark>
      {sentence.slice(i + term.length)}
    </>
  );
}

/**
 * Una palabra de tu propio vocabulario, distinta cada día, con la frase del
 * libro donde la encontraste: repasar sin abrir las flashcards.
 */
export default function WordOfTheDay({ word: w, bookTitle }: WordOfTheDayProps) {
  const { t } = useTranslation("dashboard");
  return (
    <section aria-labelledby="wotd-title" className="card-elevated rounded-lg p-6">
      <div className="flex items-start justify-between gap-3">
        <p className="eyebrow">{t("wotd.eyebrow")}</p>
        <button
          onClick={() => speak(w.term, w.language || "en")}
          aria-label={t("wotd.listen", { term: w.term })}
          title={t("wotd.listenShort")}
          className="tap-target -mr-2 -mt-2 grid place-items-center rounded-full text-primary transition-colors hover:bg-primary/10"
        >
          <Volume2 className="h-[18px] w-[18px]" />
        </button>
      </div>
      <h2 id="wotd-title" className="mt-2 break-words font-display text-4xl font-medium leading-tight">
        {w.term}
      </h2>
      <p className="mt-1 text-sm text-muted-foreground">
        {w.phonetic && <span className="mr-2">{w.phonetic}</span>}
        {w.partOfSpeech && <span className="prose-reading italic">{w.partOfSpeech}</span>}
      </p>
      <p className="mt-3 font-display text-xl font-medium text-primary">{w.translation}</p>
      {w.example && (
        <blockquote className="prose-reading mt-4 border-l-2 border-highlight pl-3 text-reading italic text-foreground/85">
          {highlight(w.example, w.term)}
          {bookTitle && (
            <footer className="mt-1.5 not-italic text-xs text-muted-foreground">
              — <cite className="font-display not-italic">{bookTitle}</cite>
            </footer>
          )}
        </blockquote>
      )}
      <Link
        to={`/vocabulario?word=${w.id}`}
        viewTransition
        className="mt-5 inline-flex items-center gap-1 text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
      >
        {t("wotd.seeCard")} <ArrowUpRight className="h-3.5 w-3.5" />
      </Link>
    </section>
  );
}
