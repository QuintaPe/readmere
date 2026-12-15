# Readmere

Lector de EPUBs con vocabulario inteligente y flashcards SRS.

Monorepo con npm workspaces:

| Ruta | Paquete | Qué es | Stack | Despliegue |
|---|---|---|---|---|
| [`apps/web`](apps/web) | `@readmere/web` | Frontend (PWA) | React 19, Vite, React Router 7, Tailwind 4, shadcn/ui | Vercel |
| [`apps/api`](apps/api) | `@readmere/api` | API REST | Express 5, Drizzle ORM, Turso/libSQL, Supabase Storage | VPS (GitHub Actions + SSH) |

```
readmere/
├── apps/
│   ├── api/          # Backend: src/, drizzle/ (migraciones), scripts/
│   └── web/          # Frontend: src/, public/, DESIGN.md
├── .github/
│   ├── workflows/    # ci.yml (por app, según lo que cambie) y deploy-api.yml
│   └── dependabot.yml
├── package.json      # workspaces y scripts globales
└── package-lock.json # un único lockfile para todo el repo
```

## Puesta en marcha

Requisitos: Node 22+ (`nvm use` / `fnm use` lee `.nvmrc`).

```bash
npm install                              # instala las dos apps
cp apps/api/.env.example apps/api/.env   # y rellena las variables
cp apps/web/.env.example apps/web/.env
npm run dev                              # API en :3000 y web en :8080 a la vez
```

Las variables de cada app están documentadas en su README:
[API](apps/api/README.md#requisitos) · [web](apps/web/README.md#requisitos).

## Scripts

Desde la raíz:

| Comando | Qué hace |
|---|---|
| `npm run dev` | Arranca API y web en paralelo |
| `npm run dev:api` / `npm run dev:web` | Arranca solo una |
| `npm run build` | Compila las dos apps |
| `npm run check` | Typecheck + lint + tests de todo (lo mismo que CI) |
| `npm run db:push` | Aplica el schema de Drizzle a la base de datos |
| `npm run db:generate` | Genera una migración SQL en `apps/api/drizzle/` |

Para ejecutar cualquier script de una sola app: `npm run <script> -w @readmere/api`.
Para añadir una dependencia: `npm install <paquete> -w @readmere/web`.

## CI/CD

- **CI** (`.github/workflows/ci.yml`): en cada PR y push a `main` ejecuta
  typecheck, lint, tests y build **solo de las apps que han cambiado**. El job
  `ci-ok` resume el resultado: es el que hay que marcar como obligatorio en la
  protección de la rama.
- **API**: `deploy-api.yml` despliega al VPS cuando cambia `apps/api/**` en `main`
  (también se puede lanzar a mano desde Actions).
- **Web**: Vercel, con *Root Directory* = `apps/web`.

## Historial

El repo se creó uniendo `readmere-backend` y `readmere-frontend` sin perder
historial: cada commit antiguo aparece con sus rutas ya movidas a `apps/api` o
`apps/web`, así que `git log -- apps/api/src/...` y `git blame` funcionan con
normalidad.

Más detalles para contribuir en [CONTRIBUTING.md](CONTRIBUTING.md).
