import { useState, useEffect } from "react";
import { Link, useParams } from "react-router-dom";
import { getAdminUserDetail } from "@/modules/admin/users";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { PageHeader } from "@/components/PageHeader";
import { EmptyState } from "@/components/EmptyState";
import { Figure, FigureRow } from "@/components/Figure";
import { Section } from "@/components/Section";
import { ArrowLeft } from "lucide-react";

interface UserDetail {
  id: string;
  email: string;
  role: string;
  status: string;
  createdAt: string;
  displayName: string | null;
  targetLanguage: string | null;
  nativeLanguage: string | null;
  dailyGoal: number;
  streakCurrent: number;
  streakLongest: number;
  booksCount: number;
  wordsCount: number;
  decksCount: number;
  wordsByStatus: { status: string; count: number }[];
  recentSessions: {
    day: string;
    reviews: number;
    wordsAdded: number;
    readingMinutes: number;
  }[];
}

const STATUS_COLORS: Record<string, string> = {
  new: "var(--status-new)",
  learning: "var(--status-learning)",
  known: "var(--status-known)",
  ignored: "var(--status-ignored)",
};
const STATUS_LABELS: Record<string, string> = {
  new: "Nuevas",
  learning: "Aprendiendo",
  known: "Conocidas",
  ignored: "Ignoradas",
};

export default function AdminUserDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [user, setUser] = useState<UserDetail | undefined>();
  const [isLoading, setIsLoading] = useState(true);

  // Si se navega de un usuario a otro sin desmontar, volver al estado de
  // carga (ajuste durante el render, no setState síncrono en el efecto).
  const [prevId, setPrevId] = useState(id);
  if (id !== prevId) {
    setPrevId(id);
    setUser(undefined);
    setIsLoading(true);
  }

  useEffect(() => {
    if (!id) return;
    let cancelled = false;
    getAdminUserDetail(id)
      .then((data) => {
        if (!cancelled) setUser(data as unknown as UserDetail);
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [id]);

  if (isLoading)
    return (
      <div aria-busy="true" className="page page-medium space-y-8">
        <Skeleton className="h-4 w-20" />
        <div className="space-y-3 border-b border-border pb-5">
          <Skeleton className="h-3 w-24" />
          <Skeleton className="h-9 w-2/3" />
          <Skeleton className="h-4 w-1/3" />
        </div>
        <Skeleton className="h-24 rounded-none" />
        <div className="grid gap-6 sm:grid-cols-2">
          <Skeleton className="h-52 rounded-lg" />
          <Skeleton className="h-52 rounded-lg" />
        </div>
      </div>
    );
  if (!user)
    return (
      <div className="page page-medium">
        <EmptyState
          variant="plain"
          title="Usuario no encontrado"
          actions={
            <Button variant="outline" asChild>
              <Link to="/admin/users" viewTransition>
                Volver a usuarios
              </Link>
            </Button>
          }
        >
          Puede que se haya eliminado o que el enlace no sea correcto.
        </EmptyState>
      </div>
    );

  const totalWords = user.wordsByStatus.reduce(
    (s, w) => s + Number(w.count),
    0,
  );
  const suspended = user.status === "suspended";

  return (
    <div className="page page-medium space-y-8">
      <Link
        to="/admin/users"
        viewTransition
        className="-ml-1 inline-flex items-center gap-1 text-sm text-muted-foreground transition-colors hover:text-foreground"
      >
        <ArrowLeft className="h-4 w-4" /> Usuarios
      </Link>

      <PageHeader
        eyebrow={
          <span className="flex items-center gap-2">
            {user.role === "admin" ? "Administrador" : "Usuario"}
            <span aria-hidden>·</span>
            <span className={suspended ? "text-destructive" : undefined}>
              {suspended ? "Suspendido" : "Activo"}
            </span>
          </span>
        }
        title={user.displayName || user.email.split("@")[0]}
        subtitle={user.email}
      />

      <FigureRow>
        <Figure label="Libros" value={user.booksCount} />
        <Figure label="Palabras" value={user.wordsCount} />
        <Figure label="Mazos" value={user.decksCount} />
        <Figure
          label="Racha"
          value={user.streakCurrent}
          unit={user.streakCurrent === 1 ? "día" : "días"}
          hint={`Récord: ${user.streakLongest}`}
        />
      </FigureRow>

      <div className="grid gap-6 sm:grid-cols-2">
        <Section title="Perfil">
          <dl className="divide-y divide-border text-sm">
            {[
              ["Aprende", user.targetLanguage?.toUpperCase()],
              ["Idioma nativo", user.nativeLanguage?.toUpperCase()],
              ["Meta diaria", `${user.dailyGoal} palabras`],
              [
                "Miembro desde",
                new Date(user.createdAt).toLocaleDateString("es-ES", {
                  day: "numeric",
                  month: "long",
                  year: "numeric",
                }),
              ],
            ].map(([k, v]) => (
              <div key={k} className="flex justify-between gap-4 py-2 first:pt-0 last:pb-0">
                <dt className="text-muted-foreground">{k}</dt>
                <dd className="font-medium figures">{v || "—"}</dd>
              </div>
            ))}
          </dl>
        </Section>

        <Section title="Vocabulario" note={totalWords > 0 ? `${totalWords} palabras` : undefined}>
          {totalWords === 0 ? (
            <p className="font-display text-sm italic text-muted-foreground">
              Todavía no ha guardado palabras.
            </p>
          ) : (
            <>
              {/* La misma barra apilada que Estadísticas */}
              <div className="flex h-2 gap-[2px] overflow-hidden rounded-full">
                {user.wordsByStatus.map((ws) =>
                  Number(ws.count) > 0 ? (
                    <div
                      key={ws.status}
                      style={{
                        width: `${(Number(ws.count) / totalWords) * 100}%`,
                        background: STATUS_COLORS[ws.status] || "var(--status-ignored)",
                      }}
                    />
                  ) : null,
                )}
              </div>
              <dl className="mt-4 divide-y divide-border text-sm">
                {user.wordsByStatus.map((ws) => {
                  const pct = Math.round((Number(ws.count) / totalWords) * 100);
                  return (
                    <div key={ws.status} className="flex items-center gap-3 py-2 last:pb-0">
                      <span
                        aria-hidden
                        className="h-2 w-2 shrink-0 rounded-full"
                        style={{
                          background: STATUS_COLORS[ws.status] || "var(--status-ignored)",
                        }}
                      />
                      <dt className="flex-1">{STATUS_LABELS[ws.status] || ws.status}</dt>
                      <dd className="figures">
                        {ws.count}
                        <span className="ml-2 inline-block w-10 text-right text-muted-foreground">
                          {pct} %
                        </span>
                      </dd>
                    </div>
                  );
                })}
              </dl>
            </>
          )}
        </Section>
      </div>

      <section className="space-y-4">
        <h2 className="font-display text-xl font-medium">Sesiones recientes</h2>
        {user.recentSessions.length === 0 ? (
          <p className="font-display text-sm italic text-muted-foreground">
            Sin sesiones registradas.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left">
                  <th>Día</th>
                  <th className="text-right">Repasos</th>
                  <th className="text-right">Palabras</th>
                  <th className="text-right">Lectura</th>
                </tr>
              </thead>
              <tbody>
                {user.recentSessions.map((s) => (
                  <tr key={s.day}>
                    <td className="py-2.5 pr-4">
                      {new Date(`${s.day}T12:00`).toLocaleDateString("es-ES", {
                        weekday: "short",
                        day: "numeric",
                        month: "short",
                      })}
                    </td>
                    <td className="py-2.5 pr-4 text-right">{s.reviews}</td>
                    <td className="py-2.5 pr-4 text-right">{s.wordsAdded}</td>
                    <td className="py-2.5 text-right">
                      {s.readingMinutes}
                      <span className="ml-1 text-muted-foreground">min</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
