import { Link, useViewTransitionState } from "react-router-dom";
import { MoreHorizontal } from "lucide-react";
import { BookCover } from "@/components/BookCover";
import { ProgressRule } from "@/components/ProgressRule";
import type { Book } from "@/types";
import { useTranslation } from "@/i18n";

interface BookCardProps {
  book: Book;
  onOpenDetail: () => void;
}

export default function BookCard({ book: b, onOpenDetail }: BookCardProps) {
  const { t } = useTranslation("library");
  const pct = Math.round((b.progress || 0) * 100);
  const done = pct >= 100;

  // Shared-element transition: solo mientras esta tarjeta es la que navega,
  // su portada recibe un `view-transition-name` que casa con el del lector,
  // de modo que la miniatura "vuela" y se expande al abrir el libro.
  const to = `/lector/${b.id}`;
  const isTransitioning = useViewTransitionState(to);
  const coverName = isTransitioning ? `book-cover-${b.id}` : undefined;

  // h-full + mt-auto en el progreso: en cada fila de la balda las barras
  // quedan a la misma altura aunque los títulos ocupen una o dos líneas.
  return (
    <article className="group flex h-full flex-col">
      {/* La portada entera abre el libro: un solo gesto, igual con ratón que
          con el dedo (antes las acciones vivían en un overlay de hover). */}
      <Link
        to={to}
        viewTransition
        state={{ coverPath: b.coverPath, title: b.title }}
        aria-label={`${pct > 0 ? t("card.continue") : t("card.read")} ${b.title}`}
        className="relative block rounded-[3px] outline-none [perspective:900px] focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-4 focus-visible:ring-offset-background"
      >
        {/* Sombra del libro sobre la balda: se abre al "sacarlo" */}
        <span
          aria-hidden
          className="pointer-events-none absolute -bottom-2.5 left-[8%] right-[4%] h-4 rounded-[50%] bg-black/25 blur-md transition-all duration-400 group-hover:left-[14%] group-hover:bg-black/15 dark:bg-black/60 dark:group-hover:bg-black/45"
        />
        {/* Al pasar el ratón, la portada gira sobre el lomo como al sacar
            un libro de la estantería. */}
        <BookCover
          title={b.title}
          author={b.author}
          src={b.coverPath}
          transitionName={coverName}
          className="origin-left motion-safe:transition-transform motion-safe:duration-400 motion-safe:group-hover:[transform:translateY(-4px)_rotateY(-16deg)] motion-safe:group-active:[transform:none]"
        />
      </Link>

      <div className="mt-3 flex items-start gap-1">
        <div className="min-w-0 flex-1">
          <h3 className="font-display text-reading font-medium leading-snug line-clamp-2">
            {b.title}
          </h3>
          <p className="mt-0.5 truncate text-xs text-muted-foreground">
            {b.author || t("common:noAuthor")}
          </p>
        </div>
        <button
          onClick={onOpenDetail}
          aria-label={t("card.details", { title: b.title })}
          className="tap-target -mr-2 -mt-1.5 grid shrink-0 place-items-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
        >
          <MoreHorizontal className="h-4 w-4" />
        </button>
      </div>

      <div className="mt-auto flex items-center gap-2 pt-2 text-micro text-muted-foreground figures">
        {done ? (
          <span className="eyebrow text-success">{t("card.finished")}</span>
        ) : pct > 0 ? (
          <>
            <ProgressRule value={pct} label={t("card.progress", { title: b.title })} />
            <span className="shrink-0">{pct} %</span>
          </>
        ) : (
          <span className="eyebrow">
            {b.genre || t("card.notStarted")}
          </span>
        )}
      </div>
    </article>
  );
}
