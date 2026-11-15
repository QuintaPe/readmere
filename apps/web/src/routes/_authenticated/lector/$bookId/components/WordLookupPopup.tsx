import { useLayoutEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { X, Plus, Volume2, BookmarkPlus, BookOpen, Bookmark, Settings } from "lucide-react";
import { speak } from "@/lib/speech";
import { useTranslation, Trans } from "@/i18n";
import type { Lookup, ReaderThemeColors } from "@/types/reader";

interface WordLookupPopupProps {
  theme: ReaderThemeColors;
  lookup: Lookup;
  bookLanguage: string;
  onClose: () => void;
  onSave: () => void;
  onAddBookmark: () => void;
  raised?: boolean;
  /** Rectángulo (en coordenadas de la ventana) de la palabra tocada. */
  getAnchorRect?: () => DOMRect | null;
  /** Elemento que hace scroll del texto del libro. */
  getScrollContainer?: () => HTMLElement | null;
}

const PHONE_QUERY = "(max-width: 639px)";
// Arrastrar el panel más de esto hacia abajo lo cierra
const DISMISS_PX = 90;

/**
 * Ficha de diccionario de la palabra tocada.
 * - Escritorio/tablet: tarjeta flotante sobre el texto.
 * - Teléfono: panel inferior (como las hojas nativas) que se cierra
 *   arrastrándolo hacia abajo; y si la palabra quedaría tapada, desplaza el
 *   texto lo justo para que siga a la vista por encima del panel.
 */
export default function WordLookupPopup({
  theme: t,
  lookup,
  bookLanguage,
  onClose,
  onSave,
  onAddBookmark,
  raised = false,
  getAnchorRect,
  getScrollContainer,
}: WordLookupPopupProps) {
  const navigate = useNavigate();
  const { t: tr } = useTranslation("reader");
  const panelRef = useRef<HTMLDivElement>(null);
  const [dragY, setDragY] = useState(0);
  const [dragging, setDragging] = useState(false);
  const dragStart = useRef<number | null>(null);

  // Que la palabra no quede debajo del panel (solo en teléfono, donde el
  // panel ocupa el ancho entero). Se recalcula al cambiar la altura (pasa de
  // "cargando" a la definición completa).
  useLayoutEffect(() => {
    if (!window.matchMedia(PHONE_QUERY).matches) return;
    const panel = panelRef.current;
    const anchor = getAnchorRect?.();
    const scroller = getScrollContainer?.();
    if (!panel || !anchor || !scroller) return;
    const panelTop = panel.getBoundingClientRect().top;
    const overlap = anchor.bottom - (panelTop - 24);
    if (overlap > 0) scroller.scrollBy({ top: overlap, behavior: "smooth" });
  }, [lookup.loading, getAnchorRect, getScrollContainer]);

  const onDragStart = (e: React.PointerEvent) => {
    dragStart.current = e.clientY;
    setDragging(true);
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  };
  const onDragMove = (e: React.PointerEvent) => {
    if (dragStart.current === null) return;
    setDragY(Math.max(0, e.clientY - dragStart.current));
  };
  const onDragEnd = () => {
    if (dragStart.current === null) return;
    dragStart.current = null;
    setDragging(false);
    if (dragY > DISMISS_PX) onClose();
    else setDragY(0);
  };

  return (
    <div
      ref={panelRef}
      role="dialog"
      aria-label={tr("lookup.dialog", { term: lookup.term })}
      className={`popup-rise absolute z-[60] flex flex-col overflow-hidden shadow-2xl
        inset-x-0 bottom-0 max-h-[65dvh] rounded-t-2xl pb-[env(safe-area-inset-bottom)]
        sm:inset-x-auto sm:left-1/2 sm:max-h-[70%] sm:w-[min(520px,calc(100%-2rem))] sm:-translate-x-1/2 sm:rounded-lg sm:pb-0
        ${raised ? "sm:bottom-28" : "sm:bottom-4"}`}
      style={{
        background: t.bg,
        border: `1px solid ${t.text}18`,
        color: t.text,
        // `translate` (no `transform`): la animación de entrada ocupa
        // transform y, como animación, ganaría al estilo en línea.
        translate: dragY ? `0 ${dragY}px` : undefined,
        transition: dragging ? "none" : "translate var(--motion-base) var(--motion-ease)",
      }}
    >
      {/* Asa para arrastrar (teléfono) */}
      <div
        className="flex shrink-0 cursor-grab touch-none justify-center pb-1 pt-2.5 sm:hidden"
        onPointerDown={onDragStart}
        onPointerMove={onDragMove}
        onPointerUp={onDragEnd}
        onPointerCancel={onDragEnd}
        aria-hidden
      >
        <span className="h-1 w-10 rounded-full" style={{ background: `${t.text}33` }} />
      </div>

      {/* Header */}
      <div
        className="flex shrink-0 items-start justify-between gap-3 px-5 pb-4 pt-2 sm:pt-5"
        style={{ borderBottom: `1px solid ${t.text}14` }}
      >
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
            <span className="break-words font-display text-[30px] font-medium leading-tight">
              {lookup.term}
            </span>
            {!lookup.loading && lookup.difficulty && (
              <span
                className="rounded-full border px-2 py-0.5 text-micro font-medium"
                style={{ borderColor: `${t.text}26`, color: `${t.text}99` }}
              >
                {lookup.difficulty}
              </span>
            )}
          </div>
          {!lookup.loading && (lookup.phonetic || lookup.partOfSpeech) && (
            <div className="mt-1 flex flex-wrap items-center gap-x-2">
              {lookup.phonetic && (
                <span className="text-sm" style={{ color: `${t.text}80` }}>
                  {lookup.phonetic}
                </span>
              )}
              {lookup.partOfSpeech && (
                <span className="prose-reading text-sm italic" style={{ color: `${t.text}99` }}>
                  {lookup.partOfSpeech}
                </span>
              )}
            </div>
          )}
        </div>
        <div className="flex shrink-0 items-center gap-1">
          <button
            onClick={() => speak(lookup.term, bookLanguage)}
            aria-label={tr("lookup.listen", { term: lookup.term })}
            title={tr("lookup.listenShort")}
            className="tap-target grid place-items-center rounded-full transition-opacity hover:opacity-75"
            style={{ background: `${t.link}1a`, color: t.link }}
          >
            <Volume2 className="h-[18px] w-[18px]" />
          </button>
          <button
            onClick={onClose}
            aria-label={tr("lookup.close")}
            className="tap-target grid place-items-center rounded-full transition-opacity hover:opacity-75"
            style={{ color: `${t.text}b3` }}
          >
            <X className="h-[18px] w-[18px]" />
          </button>
        </div>
      </div>

      {/* Body */}
      <div className="min-h-0 overflow-y-auto overscroll-contain px-5 py-4">
        {lookup.missingAi ? (
          // Sin clave de IA no hay traducción posible: explicarlo aquí, en el
          // momento exacto en que el usuario lo nota, y llevarle a Ajustes.
          <div className="space-y-3">
            <p className="text-sm leading-relaxed" style={{ color: `${t.text}b3` }}>
              <Trans t={tr} i18nKey="lookup.missingAi" components={{ b: <strong /> }} />
            </p>
            <button
              onClick={() => navigate("/ajustes", { viewTransition: true })}
              className="flex w-full items-center justify-center gap-2 rounded-md py-2.5 text-sm font-semibold transition-opacity hover:opacity-85 touch:py-3"
              style={{ background: t.link, color: t.selText }}
            >
              <Settings className="h-4 w-4" /> {tr("lookup.setupAi")}
            </button>
          </div>
        ) : lookup.loading ? (
          <div className="space-y-3 py-1" aria-busy="true" aria-label={tr("lookup.translating")}>
            <div className="h-6 w-2/5 animate-pulse rounded-md" style={{ background: `${t.text}24` }} />
            <div className="h-3.5 w-full animate-pulse rounded" style={{ background: `${t.text}12` }} />
            <div className="h-3.5 w-11/12 animate-pulse rounded" style={{ background: `${t.text}12` }} />
            <div className="h-3.5 w-3/5 animate-pulse rounded" style={{ background: `${t.text}12` }} />
          </div>
        ) : (
          <div className="space-y-3">
            {lookup.translation && (
              <p className="font-display text-2xl font-medium leading-snug" style={{ color: t.link }}>
                {lookup.translation}
              </p>
            )}
            {lookup.lemma && lookup.lemma !== lookup.term && (
              <p className="text-xs" style={{ color: `${t.text}80` }}>
                {tr("lookup.lemma")}{" "}
                <span className="font-medium" style={{ color: `${t.text}cc` }}>
                  {lookup.lemma}
                </span>
              </p>
            )}
            {lookup.definition && (
              <p className="prose-reading text-reading" style={{ color: `${t.text}d9` }}>
                {lookup.definition}
              </p>
            )}
            {lookup.example && (
              <p
                className="prose-reading border-l-2 pl-3 text-reading italic"
                style={{ borderColor: "#d19936", color: `${t.text}b3` }}
              >
                {lookup.example}
              </p>
            )}
            {lookup.synonyms && (
              <div className="flex flex-wrap gap-1.5 pt-1">
                {lookup.synonyms
                  .split(",")
                  .map((s) => s.trim())
                  .filter(Boolean)
                  .map((s) => (
                    <span
                      key={s}
                      className="rounded-full border px-2.5 py-0.5 text-xs"
                      style={{ borderColor: `${t.text}26`, color: `${t.text}b3` }}
                    >
                      {s}
                    </span>
                  ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Footer */}
      {!lookup.loading && !lookup.missingAi && (
        <div
          className="flex shrink-0 items-center gap-2 px-5 pb-5 pt-3"
          style={{ borderTop: `1px solid ${t.text}10` }}
        >
          {lookup.bookmarkNote !== undefined ? (
            <div
              className="flex flex-1 items-center gap-2 rounded-md px-4 py-2.5 text-sm"
              style={{ background: `${t.link}15`, color: t.link }}
            >
              <Bookmark className="h-4 w-4 shrink-0" />
              <span className="truncate">{lookup.bookmarkNote || tr("lookup.noteless")}</span>
            </div>
          ) : lookup.alreadySaved ? (
            <div
              className="flex flex-1 items-center justify-center gap-2 rounded-md py-2.5 text-sm font-semibold"
              style={{ background: `${t.link}15`, color: t.link }}
            >
              <BookOpen className="h-4 w-4" /> {tr("lookup.saved")}
            </div>
          ) : (
            <button
              onClick={onSave}
              className="flex flex-1 items-center justify-center gap-2 rounded-md py-2.5 text-sm font-semibold transition-opacity hover:opacity-85 touch:py-3"
              style={{ background: t.link, color: t.selText }}
            >
              <Plus className="h-4 w-4" /> {tr("lookup.save")}
            </button>
          )}
          {!lookup.bookmarkNote && (
            <button
              onClick={onAddBookmark}
              aria-label={tr("lookup.addBookmark")}
              title={tr("lookup.addBookmark")}
              className="tap-target grid place-items-center rounded-md transition-opacity hover:opacity-85"
              style={{ background: `${t.text}14`, color: t.text }}
            >
              <BookmarkPlus className="h-4 w-4" />
            </button>
          )}
        </div>
      )}
    </div>
  );
}
