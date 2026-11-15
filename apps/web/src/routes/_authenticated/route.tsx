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
import { AppLoader } from "@/components/AppLoader";
import { useTranslation } from "@/i18n";
import { ShieldCheck } from "lucide-react";

function ImpersonationBanner() {
  const navigate = useNavigate();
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
        Estás impersonando a un usuario como administrador
      </div>
      <button
        onClick={exitImpersonation}
        className="font-semibold underline hover:no-underline"
      >
        Volver al admin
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
    <span className="truncate font-display text-[15px] font-medium text-foreground/80">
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
        <div className="flex min-h-screen w-full">
          {!chromeHidden && <AppSidebar />}
          <div className="flex min-w-0 flex-1 flex-col">
            {!chromeHidden && (
              <header className="sticky top-0 z-20 flex h-14 items-center gap-3 border-b border-border bg-background/85 px-3 backdrop-blur sm:px-5">
                <SidebarTrigger />
                <span aria-hidden className="h-4 w-px bg-border" />
                <SectionTitle />
                <GlobalSearch />
              </header>
            )}
            <main className="app-main min-w-0 flex-1">
              <Outlet context={{ setChromeHidden } satisfies ProtectedOutletContext} />
            </main>
          </div>
        </div>
      </SidebarProvider>
    </AuthContext.Provider>
  );
}
