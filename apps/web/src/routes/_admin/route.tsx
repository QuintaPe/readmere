import { useEffect } from "react";
import {
  Navigate,
  Outlet,
  Link,
  useLocation,
  useNavigate,
} from "react-router-dom";
import { AdminAuthContext } from "@/auth/auth-context";
import { AppLoader } from "@/components/AppLoader";
import { BrandLogo } from "@/components/BrandLogo";
import { useSessionGuard } from "@/auth/useSessionGuard";
import { clearSession } from "@/auth/auth-storage";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarSeparator,
  SidebarTrigger,
  useSidebar,
} from "@/components/ui/sidebar";
import {
  LayoutDashboard,
  Users,
  LogOut,
  BookOpen,
  Library,
  Layers,
  BookText,
} from "lucide-react";

// Mismos iconos que las secciones equivalentes de la app (Vocabulario usa
// BookText en el sidebar principal).
const navItems = [
  { title: "Resumen", url: "/admin", icon: LayoutDashboard, exact: true },
  { title: "Usuarios", url: "/admin/users", icon: Users },
  { title: "Libros", url: "/admin/books", icon: Library },
  { title: "Mazos", url: "/admin/decks", icon: Layers },
  { title: "Vocabulario", url: "/admin/words", icon: BookText },
];

function isActive(pathname: string, item: (typeof navItems)[number]) {
  return item.exact ? pathname === item.url : pathname.startsWith(item.url);
}

/** Barra lateral del panel: la misma pieza que la de la app (plegable a
 *  iconos en escritorio, hoja superpuesta en móvil) con otro índice. */
function AdminSidebar() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { isMobile, setOpenMobile } = useSidebar();

  useEffect(() => {
    if (isMobile) setOpenMobile(false);
  }, [pathname, isMobile, setOpenMobile]);

  function signOut() {
    clearSession();
    navigate("/auth", { replace: true });
  }

  return (
    <Sidebar collapsible="icon">
      <SidebarHeader>
        <div className="flex items-center overflow-hidden px-2 pb-1 pt-3 group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:px-0">
          <span className="group-data-[collapsible=icon]:hidden">
            <BrandLogo size="md" to="/admin" />
          </span>
          <span className="hidden group-data-[collapsible=icon]:inline-flex">
            <BrandLogo size="md" to="/admin" markOnly />
          </span>
        </div>
        <p className="eyebrow truncate px-2 pb-2 group-data-[collapsible=icon]:hidden">
          Administración
        </p>
      </SidebarHeader>

      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>Plataforma</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {navItems.map((item) => (
                <SidebarMenuItem key={item.url}>
                  <SidebarMenuButton
                    asChild
                    isActive={isActive(pathname, item)}
                    tooltip={item.title}
                  >
                    <Link to={item.url} viewTransition>
                      <item.icon className="h-4 w-4" />
                      <span>{item.title}</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter>
        <SidebarSeparator />
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton asChild tooltip="Ir a la app">
              <Link to="/dashboard" viewTransition>
                <BookOpen className="h-4 w-4" />
                <span>Ir a la app</span>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
          <SidebarMenuItem>
            <SidebarMenuButton
              onClick={signOut}
              className="text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
              tooltip="Cerrar sesión"
            >
              <LogOut className="h-4 w-4" />
              <span>Cerrar sesión</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
    </Sidebar>
  );
}

function SectionTitle() {
  const { pathname } = useLocation();
  const item = [...navItems].reverse().find((it) => isActive(pathname, it));
  return (
    <span className="truncate font-display text-reading font-medium text-foreground/80">
      {item?.title ?? "Administración"}
    </span>
  );
}

export default function AdminRoute() {
  const { isAuthenticated, user } = useSessionGuard("admin");

  if (isAuthenticated === null) {
    return <AppLoader />;
  }

  if (!isAuthenticated || !user) {
    return <Navigate to="/dashboard" replace />;
  }

  return (
    <AdminAuthContext.Provider value={{ user }}>
      <SidebarProvider>
        <div className="flex min-h-screen w-full">
          <AdminSidebar />
          <div className="flex min-w-0 flex-1 flex-col">
            <header className="sticky top-0 z-20 flex h-[calc(3.5rem+env(safe-area-inset-top))] items-center gap-3 border-b border-border bg-background/85 px-4 pt-[env(safe-area-inset-top)] backdrop-blur sm:px-5">
              <SidebarTrigger />
              <span aria-hidden className="h-4 w-px bg-border" />
              <SectionTitle />
              <span className="eyebrow ml-auto hidden sm:inline">Panel de administración</span>
            </header>
            <main className="app-main admin-main min-w-0 flex-1">
              <Outlet />
            </main>
          </div>
        </div>
      </SidebarProvider>
    </AdminAuthContext.Provider>
  );
}
