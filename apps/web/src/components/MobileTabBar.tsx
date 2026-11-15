import { Link, useLocation } from "react-router-dom";
import { Home, Library, Brain, BookText, Menu } from "lucide-react";
import { useTranslation } from "@/i18n";
import { useSidebar } from "@/components/ui/sidebar";
import { useDueCount, formatDue } from "@/hooks/useDueCount";
import { cn } from "@/lib/utils";

const TABS = [
  { key: "tabHome", url: "/dashboard", icon: Home },
  { key: "library", url: "/lector", icon: Library },
  { key: "tabReview", url: "/flashcards", icon: Brain },
  { key: "vocabulary", url: "/vocabulario", icon: BookText },
] as const;

const ITEM =
  "relative flex min-w-0 flex-1 flex-col items-center justify-center gap-1 pt-2 pb-1.5 text-[11px] outline-none transition-colors focus-visible:bg-accent";

/**
 * Barra inferior para teléfono y tablet en vertical (mismo rango en que la
 * barra lateral se pliega): las cuatro secciones de uso diario al alcance
 * del pulgar, y "Más" abre la barra lateral con el resto (Mazos,
 * Estadísticas, Ajustes, cerrar sesión).
 */
export function MobileTabBar() {
  const { pathname } = useLocation();
  const { t } = useTranslation("nav");
  const { setOpenMobile, openMobile } = useSidebar();
  const due = useDueCount();

  return (
    <nav
      aria-label={t("mainNav")}
      className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-background/92 pb-[env(safe-area-inset-bottom)] backdrop-blur-md lg:hidden"
    >
      <ul className="mx-auto flex max-w-xl">
        {TABS.map(({ key, url, icon: Icon }) => {
          const active = pathname.startsWith(url);
          return (
            <li key={url} className="flex min-w-0 flex-1">
              <Link
                to={url}
                viewTransition
                aria-current={active ? "page" : undefined}
                className={cn(
                  ITEM,
                  active
                    ? "font-semibold text-primary"
                    : "text-muted-foreground active:text-foreground",
                )}
              >
                {/* Filete de tinta sobre la pestaña activa */}
                <span
                  aria-hidden
                  className={cn(
                    "absolute inset-x-5 top-0 h-[2px] rounded-b-full bg-primary transition-opacity",
                    active ? "opacity-100" : "opacity-0",
                  )}
                />
                <span className="relative">
                  <Icon className="h-[22px] w-[22px]" strokeWidth={active ? 2.2 : 1.8} />
                  {url === "/flashcards" && due > 0 && (
                    <span className="absolute -right-2.5 -top-1.5 min-w-[18px] rounded-full bg-highlight px-1 text-center text-[10px] font-semibold leading-[18px] text-[oklch(0.2_0.02_60)] figures">
                      {formatDue(due)}
                    </span>
                  )}
                </span>
                <span className="max-w-full truncate px-1">{t(key)}</span>
              </Link>
            </li>
          );
        })}
        <li className="flex min-w-0 flex-1">
          <button
            onClick={() => setOpenMobile(true)}
            aria-expanded={openMobile}
            className={cn(ITEM, "text-muted-foreground active:text-foreground")}
          >
            <Menu className="h-[22px] w-[22px]" strokeWidth={1.8} />
            <span>{t("tabMore")}</span>
          </button>
        </li>
      </ul>
    </nav>
  );
}
