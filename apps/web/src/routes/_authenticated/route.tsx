import { Navigate, Outlet, useLocation, useNavigate } from "react-router-dom";
import { useEffect, useState } from "react";
import { refreshTokenIfNeeded } from "@/modules/auth";
import { AuthContext } from "@/auth/auth-context";
import { useSessionGuard } from "@/auth/useSessionGuard";
import { isImpersonating, stopImpersonation } from "@/auth/auth-storage";
import { startReviewQueueSync } from "@/lib/review-queue";
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/AppSidebar";
import GlobalSearch from "@/components/GlobalSearch";
import { ConnectionStatus } from "@/components/ConnectionStatus";
import { KeyboardShortcuts } from "@/components/KeyboardShortcuts";
import { AppLoader } from "@/components/AppLoader";
import { BrandLogo } from "@/components/BrandLogo";
import { MobileTabBar } from "@/components/MobileTabBar";
import { cn } from "@/lib/utils";
import { useTranslation } from "@/i18n";
import { ShieldCheck } from "lucide-react";

function ImpersonationBanner() {
  const navigate = useNavigate();
  const { t } = useTranslation();
  if (!isImpersonating()) return null;

  function exitImpersonation() {
    stopImpersonation();
    navigate("/admin/users", { replace: true });
    window.location.reload();
  }

  return (
    <div className="flex items-center justify-between border-b border-warning/40 bg-warning/15 px-4 py-1.5 text-xs text-foreground">
      <div className="flex items-center gap-2">
        <ShieldCheck className="h-3.5 w-3.5" />
        {t("impersonation.banner")}
      </div>
      <button
        onClick={exitImpersonation}
        className="font-semibold underline hover:no-underline"
      >
        {t("impersonation.exit")}
      </button>
    </div>
  );
}

// Sección actual → clave del namespace `nav`, para el título de la cabecera.
const SECTION_KEYS: Array<[prefix: string, key: string]> = [
  ["/dashboard", "dashboard"],
  ["/lector", "library"],
  ["/vocabulario", "vocabulary"],
  ["/mazos", "decks"],
  ["/flashcards", "flashcards"],
  ["/estadisticas", "stats"],
  ["/ajustes", "settings"],
];

function SectionTitle() {
  const { pathname } = useLocation();
  const { t } = useTranslation("nav");
  const key = SECTION_KEYS.find(([prefix]) => pathname.startsWith(prefix))?.[1];
  if (!key) return null;
  return (
    <span className="truncate font-display text-reading font-medium text-foreground/80">
      {t(key)}
    </span>
  );
}

// El lector, en pantalla completa, oculta la cabecera y el sidebar (que si no
// se pintan por encima, porque `main.app-main` crea un contexto de apilamiento
// con view-transition-name). Se comunica vía el context del Outlet.
export interface ProtectedOutletContext {
  setChromeHidden: (hidden: boolean) => void;
}

export default function ProtectedRoute() {
  const { isAuthenticated, user } = useSessionGuard();
  const [chromeHidden, setChromeHidden] = useState(false);
  const { pathname } = useLocation();
  // Dentro de un libro el lector tiene su propia barra (con "volver"): en
  // móvil/tablet se ocultan la cabecera de la app y la barra inferior para
  // dejarle toda la altura de la pantalla al texto.
  const inReader = /^\/lector\/[^/]+/.test(pathname);

  useEffect(() => {
    if (!isAuthenticated) return;
    // Sincroniza repasos hechos offline en sesiones anteriores
    startReviewQueueSync();
    // Renueva el JWT si está cerca de caducar
    void refreshTokenIfNeeded();
  }, [isAuthenticated]);

  if (isAuthenticated === null) {
    return <AppLoader />;
  }

  if (!isAuthenticated || !user) {
    return <Navigate to="/auth" replace />;
  }

  return (
    <AuthContext.Provider value={{ user }}>
      {!chromeHidden && <ImpersonationBanner />}
      <SidebarProvider>
        {/* --app-header-h: alto de la cabecera visible; el lector lo resta
            de la altura de pantalla. 0 cuando la cabecera está oculta. */}
        <div
          className={cn(
            "flex min-h-screen w-full",
            chromeHidden
              ? "[--app-header-h:0px]"
              : inReader
                ? "[--app-header-h:0px] lg:[--app-header-h:calc(3.5rem+env(safe-area-inset-top))]"
                : "[--app-header-h:calc(3.5rem+env(safe-area-inset-top))]",
          )}
        >
          {!chromeHidden && <AppSidebar />}
          <div className="flex min-w-0 flex-1 flex-col">
            {!chromeHidden && (
              <header
                className={cn(
                  "sticky top-0 z-20 flex h-[calc(3.5rem+env(safe-area-inset-top))] items-center gap-3 border-b border-border bg-background/85 px-4 pt-[env(safe-area-inset-top)] backdrop-blur sm:px-5",
                  inReader && "max-lg:hidden",
                )}
              >
                {/* En móvil la barra inferior ("Más") abre el menú */}
                <SidebarTrigger className="max-lg:hidden" />
                <span aria-hidden className="h-4 w-px bg-border max-lg:hidden" />
                <span className="flex lg:hidden">
                  <BrandLogo size="sm" to="/dashboard" markOnly />
                </span>
                <SectionTitle />
                <div className="ml-auto flex items-center gap-2">
                  <ConnectionStatus />
                  <GlobalSearch />
                </div>
              </header>
            )}
            <main
              className={cn(
                "app-main min-w-0 flex-1",
                // Hueco para que la barra inferior no tape el final de la página
                !chromeHidden &&
                  !inReader &&
                  "max-lg:pb-[calc(4rem+env(safe-area-inset-bottom))]",
              )}
            >
              <Outlet context={{ setChromeHidden } satisfies ProtectedOutletContext} />
            </main>
          </div>
        </div>
        {!chromeHidden && !inReader && <MobileTabBar />}
        <KeyboardShortcuts />
      </SidebarProvider>
    </AuthContext.Provider>
  );
}
