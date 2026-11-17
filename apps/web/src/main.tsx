import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { createBrowserRouter, RouterProvider } from "react-router-dom";

import { registerSW } from "virtual:pwa-register";

import { toast } from "sonner";
import { I18nProvider, tStatic } from "./i18n";
import { initTheme } from "./lib/theme";
import "./index.css";
import "@fontsource/outfit/400.css";
import "@fontsource/outfit/500.css";
import "@fontsource/outfit/600.css";
import "@fontsource/outfit/700.css";
import "@fontsource-variable/fraunces";
// Literata: serif de lectura para texto largo (definiciones, ejemplos) y
// la opción "Serif" del lector. Con eje de tamaño óptico, redonda y cursiva.
import "@fontsource-variable/literata/opsz.css";
import "@fontsource-variable/literata/opsz-italic.css";

// Layouts que forman el "esqueleto" de la app: se cargan de inicio.
import RootLayout from "./layouts/RootLayout";
import { ErrorBoundary } from "./layouts/components/ErrorBoundary";
import ProtectedRoute from "./routes/_authenticated/route";
import { AppLoader } from "./components/AppLoader";

// Cada pantalla es un fragmento aparte que se descarga al visitarla: el
// lector (epub.js) y el admin ya no pesan en la primera carga,
// que es lo que más se nota en el móvil. La PWA los precachea igualmente.
type PageModule = { default: React.ComponentType };
const page = (load: () => Promise<PageModule>) => async () => ({
  Component: (await load()).default,
});

const router = createBrowserRouter([
  {
    path: "/",
    element: <RootLayout />,
    errorElement: <ErrorBoundary />,
    // Mientras llega el primer fragmento de la página inicial
    hydrateFallbackElement: <AppLoader />,
    children: [
      { index: true, lazy: page(() => import("./routes/index/index")) },
      { path: "auth", lazy: page(() => import("./routes/auth/index")) },
      {
        path: "auth/callback",
        lazy: page(() => import("./routes/auth/callback/index")),
      },
      { path: "*", lazy: page(() => import("./routes/not-found/index")) },
      {
        element: <ProtectedRoute />,
        children: [
          {
            path: "dashboard",
            lazy: page(() => import("./routes/_authenticated/dashboard/index")),
          },
          {
            path: "ajustes",
            lazy: page(() => import("./routes/_authenticated/ajustes/index")),
          },
          {
            path: "estadisticas",
            lazy: page(
              () => import("./routes/_authenticated/estadisticas/index"),
            ),
          },
          {
            path: "flashcards",
            lazy: page(() => import("./routes/_authenticated/flashcards/index")),
          },
          {
            path: "lector",
            lazy: page(() => import("./routes/_authenticated/lector/index")),
          },
          {
            path: "lector/:bookId",
            lazy: page(
              () => import("./routes/_authenticated/lector/$bookId/index"),
            ),
          },
          {
            path: "mazos",
            lazy: page(() => import("./routes/_authenticated/mazos/index")),
          },
          {
            path: "mazos/:deckId",
            lazy: page(
              () => import("./routes/_authenticated/mazos/$deckId/index"),
            ),
          },
          {
            path: "vocabulario",
            lazy: page(
              () => import("./routes/_authenticated/vocabulario/index"),
            ),
          },
        ],
      },
    ],
  },
  {
    path: "/admin",
    lazy: page(() => import("./routes/_admin/route")),
    hydrateFallbackElement: <AppLoader />,
    children: [
      { index: true, lazy: page(() => import("./routes/_admin/index")) },
      { path: "users", lazy: page(() => import("./routes/_admin/users/index")) },
      {
        path: "users/:id",
        lazy: page(() => import("./routes/_admin/users/$id/index")),
      },
      { path: "books", lazy: page(() => import("./routes/_admin/books/index")) },
      { path: "decks", lazy: page(() => import("./routes/_admin/decks/index")) },
      { path: "words", lazy: page(() => import("./routes/_admin/words/index")) },
    ],
  },
]);

// Reconcilia el tema (clase .dark + color-scheme + listener de sistema) con la
// preferencia guardada. El script inline de index.html ya evitó el parpadeo;
// esto activa el seguimiento en vivo del modo "sistema".
initTheme();

// El SW nuevo se descarga en segundo plano y espera: un aviso fijo ofrece
// recargar cuando al lector le venga bien (nunca en mitad de una página).
const updateSW = registerSW({
  immediate: true,
  onNeedRefresh() {
    toast(tStatic("common:update.title"), {
      description: tStatic("common:update.body"),
      duration: Infinity,
      action: {
        label: tStatic("common:update.reload"),
        onClick: () => void updateSW(true),
      },
    });
  },
});

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <I18nProvider>
      <RouterProvider router={router} />
    </I18nProvider>
  </StrictMode>,
);
