import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { TooltipProvider } from "@/components/ui/tooltip";
import {
  ArrowLeft,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Type,
  List,
  Search,
  Bookmark,
  Maximize2,
  Minimize2,
  MoreHorizontal,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useTranslation } from "@/i18n";
import Tip from "./Tip";
import type { ReaderThemeColors } from "@/types/reader";

// El hover se pinta con `currentColor` (la tinta del tema del lector), así
// no hace falta tocar estilos desde eventos de ratón.
const ICON_BTN =
  "grid h-9 w-9 shrink-0 place-items-center rounded-md outline-none transition-colors hover:bg-[color-mix(in_srgb,currentColor_10%,transparent)] focus-visible:ring-2 focus-visible:ring-[currentColor]/40 disabled:opacity-30 disabled:hover:bg-transparent touch:h-11 touch:w-11";

interface ReaderToolbarProps {
  theme: ReaderThemeColors;
  ready: boolean;
  toolbarVisible: boolean;
  fullscreen: boolean;
  currentChapter: string;
  bookTitle: string | undefined;
  currentChapterIdx: number;
  chaptersLength: number;
  bookmarksCount: number;
  showSearch: boolean;
  showBookmarks: boolean;
  showSettings: boolean;
  showToc: boolean;
  onPrevChapter: () => void;
  onNextChapter: () => void;
  onToggleSearch: () => void;
  onToggleBookmarks: () => void;
  onToggleSettings: () => void;
  onToggleToc: () => void;
  onToggleFullscreen: () => void;
  onMouseEnter: () => void;
}

/**
 * Barra del lector.
 * - El título del capítulo es el botón que abre el índice: "¿dónde estoy?"
 *   lleva a los capítulos.
 * - En el teléfono solo quedan volver, Aa (ajustes de lectura) y "más"
 *   (buscar, marcadores, capítulo anterior/siguiente, pantalla completa):
 *   antes eran 8 botones y el capítulo quedaba en "78. Co…". Cambiar de
 *   capítulo en el móvil se hace además deslizando.
 * - Desde `sm` todo sigue a la vista.
 */
export default function ReaderToolbar({
  theme: t,
  ready,
  toolbarVisible,
  fullscreen,
  currentChapter,
  bookTitle,
  currentChapterIdx,
  chaptersLength,
  bookmarksCount,
  showSearch,
  showBookmarks,
  showSettings,
  showToc,
  onPrevChapter,
  onNextChapter,
  onToggleSearch,
  onToggleBookmarks,
  onToggleSettings,
  onToggleToc,
  onToggleFullscreen,
  onMouseEnter,
}: ReaderToolbarProps) {
  const { t: tr } = useTranslation("reader");
  // Altura real de la barra para ocultarla del todo al leer (con botones
  // táctiles de 44 px medía más que los 44 px fijos de antes y asomaba).
  const barRef = useRef<HTMLDivElement>(null);
  const [barHeight, setBarHeight] = useState(44);
  useLayoutEffect(() => {
    const el = barRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setBarHeight(el.offsetHeight));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const canPrev = ready && currentChapterIdx > 0;
  const canNext = ready && currentChapterIdx < chaptersLength - 1;
  const activeStyle = (on: boolean) =>
    on ? { color: t.link, background: `${t.link}1f` } : undefined;

  return (
    <TooltipProvider delayDuration={400}>
      <div
        ref={barRef}
        className="relative z-30 flex shrink-0 items-center gap-1 border-b px-2 py-1.5 transition-transform duration-250 sm:gap-2 sm:px-3"
        style={{
          color: t.text,
          borderColor: `${t.text}1f`,
          background: `${t.bg}f0`,
          transform: toolbarVisible ? "translateY(0)" : "translateY(-100%)",
          marginBottom: toolbarVisible ? 0 : -barHeight,
        }}
        onMouseEnter={onMouseEnter}
      >
        <Tip label={tr("back")}>
          <Link
            to="/lector"
            viewTransition
            aria-label={tr("back")}
            className={cn(ICON_BTN, "sm:flex sm:w-auto sm:items-center sm:gap-1.5 sm:px-2.5")}
          >
            <ArrowLeft className="h-4 w-4" />
            <span className="hidden text-sm sm:inline">{tr("library")}</span>
          </Link>
        </Tip>

        <div className="hidden items-center sm:flex">
          <Tip label={tr("prevChapter")} shortcut="←">
            <button
              onClick={onPrevChapter}
              disabled={!canPrev}
              aria-label={tr("prevChapter")}
              className={ICON_BTN}
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
          </Tip>
          <Tip label={tr("nextChapter")} shortcut="→">
            <button
              onClick={onNextChapter}
              disabled={!canNext}
              aria-label={tr("nextChapter")}
              className={ICON_BTN}
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </Tip>
        </div>

        {/* El capítulo actual: tocarlo abre el índice */}
        <button
          onClick={onToggleToc}
          aria-expanded={showToc}
          aria-label={tr("chaptersNow", { chapter: currentChapter || bookTitle || tr("loading") })}
          className="mx-auto flex min-w-0 max-w-full items-center justify-center gap-1 rounded-md px-2 py-1.5 outline-none transition-colors hover:bg-[color-mix(in_srgb,currentColor_8%,transparent)] focus-visible:ring-2 focus-visible:ring-[currentColor]/40"
          style={showToc ? { color: t.link } : { color: `${t.text}d9` }}
        >
          <span className="truncate font-display text-sm font-medium">
            {currentChapter || bookTitle || tr("loading")}
          </span>
          <ChevronDown
            className={cn(
              "h-3.5 w-3.5 shrink-0 opacity-60 transition-transform",
              showToc && "rotate-180",
            )}
          />
        </button>

        <div className="hidden items-center sm:flex">
          <Tip label={tr("search")} shortcut="Ctrl+F">
            <button
              onClick={onToggleSearch}
              aria-pressed={showSearch}
              aria-label={tr("search")}
              className={ICON_BTN}
              style={activeStyle(showSearch)}
            >
              <Search className="h-4 w-4" />
            </button>
          </Tip>
          <Tip label={tr("bookmarks")}>
            <button
              onClick={onToggleBookmarks}
              aria-pressed={showBookmarks}
              aria-label={tr("bookmarks")}
              className={ICON_BTN}
              style={activeStyle(showBookmarks)}
            >
              <Bookmark
                className="h-4 w-4"
                style={{ fill: bookmarksCount > 0 ? `${t.link}60` : "none" }}
              />
            </button>
          </Tip>
        </div>

        <Tip label={tr("settings")}>
          <button
            onClick={onToggleSettings}
            aria-pressed={showSettings}
            aria-label={tr("settings")}
            className={ICON_BTN}
            style={activeStyle(showSettings)}
          >
            <Type className="h-4 w-4" />
          </button>
        </Tip>

        <div className="hidden sm:flex">
          <Tip label={tr("chapters")}>
            <button
              onClick={onToggleToc}
              aria-pressed={showToc}
              aria-label={tr("chapters")}
              className={ICON_BTN}
              style={activeStyle(showToc)}
            >
              <List className="h-4 w-4" />
            </button>
          </Tip>
          <Tip
            label={fullscreen ? tr("exitFullscreen") : tr("fullscreen")}
            shortcut={fullscreen ? "Esc" : "F"}
          >
            <button
              onClick={onToggleFullscreen}
              aria-pressed={fullscreen}
              aria-label={fullscreen ? tr("exitFullscreen") : tr("fullscreen")}
              className={ICON_BTN}
              style={activeStyle(fullscreen)}
            >
              {fullscreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
            </button>
          </Tip>
        </div>

        {/* Teléfono: el resto de acciones en un menú */}
        <MoreMenu
          theme={t}
          items={[
            { label: tr("search"), icon: Search, active: showSearch, onSelect: onToggleSearch },
            {
              label: bookmarksCount > 0 ? tr("bookmarksCount", { count: bookmarksCount }) : tr("bookmarks"),
              icon: Bookmark,
              active: showBookmarks,
              onSelect: onToggleBookmarks,
            },
            { label: tr("prevChapter"), icon: ChevronLeft, disabled: !canPrev, onSelect: onPrevChapter },
            { label: tr("nextChapter"), icon: ChevronRight, disabled: !canNext, onSelect: onNextChapter },
            {
              label: fullscreen ? tr("exitFullscreen") : tr("fullscreen"),
              icon: fullscreen ? Minimize2 : Maximize2,
              active: fullscreen,
              onSelect: onToggleFullscreen,
            },
          ]}
        />
      </div>
    </TooltipProvider>
  );
}

interface MenuItem {
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  onSelect: () => void;
  active?: boolean;
  disabled?: boolean;
}

/** Menú "más" del teléfono, con los colores del tema de lectura. */
function MoreMenu({ theme: t, items }: { theme: ReaderThemeColors; items: MenuItem[] }) {
  const { t: tr } = useTranslation("reader");
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    // Foco al primer elemento para manejarlo con teclado
    rootRef.current?.querySelector<HTMLElement>("[role=menuitem]:not(:disabled)")?.focus();
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div ref={rootRef} className="relative sm:hidden">
      <button
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={tr("more")}
        className={ICON_BTN}
        style={open ? { color: t.link, background: `${t.link}1f` } : undefined}
      >
        <MoreHorizontal className="h-5 w-5" />
      </button>
      {open && (
        <div
          role="menu"
          aria-label={tr("more")}
          className="popup-rise absolute right-0 top-full z-40 mt-1.5 w-60 overflow-hidden rounded-lg border py-1 shadow-xl"
          style={{
            background: t.bg,
            color: t.text,
            borderColor: `${t.text}26`,
            boxShadow: "0 16px 40px -16px rgb(0 0 0 / 0.45)",
          }}
        >
          {items.map(({ label, icon: Icon, onSelect, active, disabled }) => (
            <button
              key={label}
              role="menuitem"
              disabled={disabled}
              onClick={() => {
                setOpen(false);
                onSelect();
              }}
              className="flex w-full items-center gap-3 px-4 py-3 text-left text-reading outline-none transition-colors hover:bg-[color-mix(in_srgb,currentColor_8%,transparent)] focus-visible:bg-[color-mix(in_srgb,currentColor_10%,transparent)] disabled:opacity-35"
              style={active ? { color: t.link } : undefined}
            >
              <Icon className="h-4 w-4 shrink-0 opacity-80" />
              {label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
