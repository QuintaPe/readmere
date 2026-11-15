import { Link, useViewTransitionState } from "react-router-dom";
import { MoreHorizontal } from "lucide-react";
import { BookCover } from "@/components/BookCover";
import { ProgressRule } from "@/components/ProgressRule";
import type { Book } from "@/types";

interface BookCardProps {
  book: Book;
  onOpenDetail: () => void;
}

export default function BookCard({ book: b, onOpenDetail }: BookCardProps) {
  const pct = Math.round((b.progress || 0) * 100);
  const done = pct >= 100;

  // Shared-element transition: solo mientras esta tarjeta es la que navega,
  // su portada recibe un `view-transition-name` que casa con el del lector,
  // de modo que la miniatura "vuela" y se expande al abrir el libro.
  const to = `/lector/${b.id}`;
  const isTransitioning = useViewTransitionState(to);
  const coverName = isTransitioning ? `book-cover-${b.id}` : undefined;

  return (
    <article className="group flex flex-col">
      {/* La portada entera abre el libro: un solo gesto, igual con ratón que
          con el dedo (antes las acciones vivían en un overlay de hover). */}
      <Link
        to={to}
        viewTransition
        state={{ coverPath: b.coverPath, title: b.title }}
        aria-label={`${pct > 0 ? "Continuar" : "Leer"} ${b.title}`}
        className="block rounded-[3px] outline-none transition-transform duration-300 ease-out hover:-translate-y-1 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-4 focus-visible:ring-offset-background active:translate-y-0"
      >
        <BookCover
          title={b.title}
          author={b.author}
          src={b.coverPath}
          transitionName={coverName}
        />
      </Link>

      <div className="mt-3 flex items-start gap-1">
        <div className="min-w-0 flex-1">
          <h3 className="font-display text-[15px] font-medium leading-snug line-clamp-2">
            {b.title}
          </h3>
          <p className="mt-0.5 truncate text-xs text-muted-foreground">
            {b.author || "Sin autor"}
          </p>
        </div>
        <button
          onClick={onOpenDetail}
          aria-label={`Detalles de ${b.title}`}
          className="tap-target -mr-2 -mt-1.5 grid shrink-0 place-items-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
        >
          <MoreHorizontal className="h-4 w-4" />
        </button>
      </div>

      <div className="mt-2 flex items-center gap-2 text-[11px] text-muted-foreground figures">
        {done ? (
          <span className="eyebrow !text-[10px] !text-success">Leído</span>
        ) : pct > 0 ? (
          <>
            <ProgressRule value={pct} label={`Progreso de ${b.title}`} />
            <span className="shrink-0">{pct} %</span>
          </>
        ) : (
          <span className="eyebrow !text-[10px]">
            {b.genre || "Sin empezar"}
          </span>
        )}
      </div>
    </article>
  );
}
