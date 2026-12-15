import { useEffect, useState } from "react";
import { getSession } from "@/modules/auth";
import { hasToken, clearSession } from "./auth-storage";
import type { SessionUser } from "@/types";

/**
 * Bootstrapping de sesión compartido por los layouts protegidos: valida el
 * token contra /auth/session y devuelve el usuario. Con `requireRole` solo
 * deja pasar a ese rol (el token se conserva: no cumplir el rol no es lo
 * mismo que una sesión inválida).
 */
export function useSessionGuard(requireRole?: "admin") {
  const [isAuthenticated, setIsAuthenticated] = useState<boolean | null>(null);
  const [user, setUser] = useState<SessionUser | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      if (!hasToken()) {
        setIsAuthenticated(false);
        return;
      }
      try {
        const { user } = await getSession();
        if (cancelled) return;
        setUser(user);
        setIsAuthenticated(requireRole ? user?.role === requireRole : true);
      } catch (err) {
        if (cancelled) return;
        // Solo un 401 significa que el token ya no vale. Un corte de red, un
        // 5xx o la petición cancelada por una recarga no deben cerrar la
        // sesión: antes borraban el token y echaban al login sin motivo.
        if ((err as { status?: number }).status === 401) clearSession();
        setIsAuthenticated(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [requireRole]);

  return { isAuthenticated, user };
}
