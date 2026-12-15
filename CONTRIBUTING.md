# Cómo contribuir

## Flujo

1. Crea una rama desde `main`: `feat/…`, `fix/…`, `chore/…`.
2. Haz commits con [Conventional Commits](https://www.conventionalcommits.org/es/)
   y el ámbito de la app cuando aplique: `feat(api): …`, `fix(web): …`,
   `ci: …`, `docs: …`.
3. Antes de abrir el PR: `npm run check`.
4. Abre el PR contra `main`; la CI tiene que quedar en verde (`ci-ok`).

## Cambios que tocan front y back

Esa es la razón de ser del monorepo: si cambia el contrato de la API (rutas,
forma de las respuestas, validaciones), el cambio del backend y el del
frontend van **en el mismo PR**, así nunca hay un `main` en el que no encajen.

Hay valores que deben coincidir en las dos apps. Si tocas uno, toca el otro:

- `KNOWN_INTERVAL_DAYS` en `apps/api/src/routes/words.ts` y `apps/web/src/lib/srs.ts`.
- Los tipos de `apps/web/src/types/index.ts` reflejan las respuestas de la API
  (`apps/api/src/db/schema.ts`).

## Base de datos

- El schema está en `apps/api/src/db/schema.ts`.
- Genera la migración con `npm run db:generate` y súbela junto al cambio del schema.
- Lee la advertencia sobre índices y `drizzle-kit push` en el
  [README de la API](apps/api/README.md#migraciones).

## Dependencias

- Instálalas siempre en la app que las usa: `npm install <pkg> -w @readmere/api`.
- Hay un único `package-lock.json`, en la raíz. No crees lockfiles dentro de `apps/`.
- Los `overrides` solo funcionan en el `package.json` raíz.

## Variables de entorno

Si añades una variable, actualiza el `.env.example` y la tabla del README de
esa app. Las `VITE_*` acaban en el bundle público: nunca pongas ahí secretos.
