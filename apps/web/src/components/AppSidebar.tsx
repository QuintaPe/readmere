import { useEffect } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useTranslation } from "@/i18n";
import { useDueCount, formatDue } from "@/hooks/useDueCount";
import { clearSession } from "@/auth/auth-storage";
import {
  LayoutDashboard,
  Library,
  Brain,
  BookText,
  LogOut,
  Layers,
  BarChart3,
  Settings,
  ShieldCheck,
  Keyboard,
} from "lucide-react";
import { OPEN_SHORTCUTS_EVENT } from "@/components/KeyboardShortcuts";
import { useAuth } from "@/auth/auth-context";
import { BrandLogo } from "@/components/BrandLogo";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarFooter,
  SidebarMenu,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarSeparator,
  useSidebar,
} from "@/components/ui/sidebar";
// La etiqueta es una clave del namespace `nav`; se traduce al renderizar.
const navItems = [
  { key: "dashboard", url: "/dashboard", icon: LayoutDashboard },
  { key: "library", url: "/lector", icon: Library },
  { key: "vocabulary", url: "/vocabulario", icon: BookText },
  { key: "decks", url: "/mazos", icon: Layers },
  { key: "flashcards", url: "/flashcards", icon: Brain },
  { key: "stats", url: "/estadisticas", icon: BarChart3 },
] as const;

export function AppSidebar() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { t } = useTranslation(["nav", "common"]);
  const { isMobile, setOpenMobile } = useSidebar();

  // En móvil el sidebar es un panel superpuesto: al navegar a otra página hay
  // que cerrarlo (si no, se queda abierto tapando el contenido nuevo).
  useEffect(() => {
    if (isMobile) setOpenMobile(false);
  }, [pathname, isMobile, setOpenMobile]);

  // Repasos vencidos, para el badge de Flashcards.
  const dueCount = useDueCount();

  function signOut() {
    clearSession();
    navigate("/auth", { replace: true });
  }

  return (
    <Sidebar collapsible="icon">
      <SidebarHeader>
        <div className="flex items-center overflow-hidden px-2 pb-1 pt-3 group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:px-0">
          <span className="group-data-[collapsible=icon]:hidden">
            <BrandLogo size="md" to="/dashboard" />
          </span>
          <span className="hidden group-data-[collapsible=icon]:inline-flex">
            <BrandLogo size="md" to="/dashboard" markOnly />
          </span>
        </div>
        <p className="eyebrow truncate px-2 pb-2 group-data-[collapsible=icon]:hidden">
          {t("common:tagline")}
        </p>
      </SidebarHeader>

      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>{t("nav:groupStudy")}</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {navItems.map((it) => (
                <SidebarMenuItem key={it.url}>
                  <SidebarMenuButton
                    asChild
                    isActive={pathname.startsWith(it.url)}
                    tooltip={t(`nav:${it.key}`)}
                  >
                    <Link to={it.url} viewTransition>
                      <it.icon className="h-4 w-4" />
                      <span>{t(`nav:${it.key}`)}</span>
                    </Link>
                  </SidebarMenuButton>
                  {it.url === "/flashcards" && dueCount > 0 && (
                    <SidebarMenuBadge className="bg-primary/15 text-primary figures">
                      {formatDue(dueCount)}
                    </SidebarMenuBadge>
                  )}
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter>
        <SidebarSeparator />
        <SidebarMenu>
          {user?.role === "admin" && (
            <SidebarMenuItem>
              <SidebarMenuButton
                asChild
                isActive={pathname.startsWith("/admin")}
                tooltip={t("nav:admin")}
              >
                <Link to="/admin" viewTransition>
                  <ShieldCheck className="h-4 w-4" />
                  <span>{t("nav:admin")}</span>
                </Link>
              </SidebarMenuButton>
            </SidebarMenuItem>
          )}
          <SidebarMenuItem>
            <SidebarMenuButton
              asChild
              isActive={pathname.startsWith("/ajustes")}
              tooltip={t("nav:settings")}
            >
              <Link to="/ajustes" viewTransition>
                <Settings className="h-4 w-4" />
                <span>{t("nav:settings")}</span>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
          {/* Solo con teclado físico: en táctil no hay atajos que enseñar */}
          <SidebarMenuItem className="touch:hidden">
            <SidebarMenuButton
              onClick={() => window.dispatchEvent(new Event(OPEN_SHORTCUTS_EVENT))}
              className="text-muted-foreground"
              tooltip={t("common:shortcuts.open")}
            >
              <Keyboard className="h-4 w-4" />
              <span>{t("common:shortcuts.title")}</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
          <SidebarMenuItem>
            <SidebarMenuButton
              onClick={signOut}
              className="text-muted-foreground hover:text-destructive hover:bg-destructive/10"
              tooltip={t("nav:signOut")}
            >
              <LogOut className="h-4 w-4" />
              <span>{t("nav:signOut")}</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
    </Sidebar>
  );
}
