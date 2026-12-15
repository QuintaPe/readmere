# 📚 Readmere — Aprende idiomas leyendo

<div align="center">

![Readmere](https://img.shields.io/badge/Readmere-Lector%20%2B%20SRS-4F46E5?style=for-the-badge)
![React](https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react)
![TypeScript](https://img.shields.io/badge/TypeScript-6-3178C6?style=for-the-badge&logo=typescript)
![Vite](https://img.shields.io/badge/Vite-8-646CFF?style=for-the-badge&logo=vite)
![Express](https://img.shields.io/badge/Express-5-000000?style=for-the-badge&logo=express)
![Drizzle](https://img.shields.io/badge/Drizzle-Turso-C5F74F?style=for-the-badge&logo=drizzle&logoColor=black)
![PWA](https://img.shields.io/badge/PWA-Offline-5A0FC8?style=for-the-badge&logo=pwa)

**Para quien aprende leyendo, no repitiendo.**

📖 [**Abrir Readmere**](https://readmere.alejandroquintana.dev)

[Descripción](#-descripción) • [Características](#-características) • [Monorepo](#-monorepo) • [Puesta en marcha](#-puesta-en-marcha) • [Arquitectura](#️-arquitectura) • [Despliegue](#-despliegue)

</div>

---

## 📖 Descripción

**Readmere** es un lector de EPUBs pensado para aprender idiomas. Abres el libro que ya querías leer, tocas la palabra que se te resiste y Readmere la guarda con su traducción, su definición y la frase en la que apareció. Después, las **flashcards con repetición espaciada (SRS)** te la preguntan justo antes de que la olvides.

De una página cualquiera a una palabra que ya es tuya.

---

## ✨ Características

### 📖 Lectura
- ✅ **Lector de EPUB** con temas, tipografía editorial, índice, marcadores y búsqueda
- ✅ **Busca una palabra con un toque**: traducción y definición según el contexto de la frase
- ✅ **Palabras guardadas resaltadas** en el propio libro
- ✅ **Modo audiolibro** sincronizado con el texto
- ✅ **Sincronización de la posición** entre dispositivos

### 🧠 Vocabulario y repaso
- ✅ **Flashcards con SM-2**: cada tarjeta vuelve cuando toca
- ✅ **Mazos** para organizar el vocabulario
- ✅ **Estadísticas y racha** de lectura y repaso
- ✅ **Importar y exportar** vocabulario en CSV

### 🛠️ Técnicas
- 📱 **PWA instalable** que funciona **offline**: libros en caché y repasos que se sincronizan al volver la conexión
- 🌍 **Multiidioma** (español e inglés)
- 🤖 **IA desde el cliente** (Groq, con Gemini de respaldo) y metadatos de Open Library
- 🔐 **Login con email o Google**, panel de administración y suplantación para soporte

---

## 📦 Monorepo

| App | Paquete | Qué es | Stack | Despliegue |
|-----|---------|--------|-------|------------|
| [`apps/web`](apps/web) | `@readmere/web` | Lector y app (PWA) | React 19 · Vite 8 · React Router 7 · Tailwind 4 · shadcn/ui · epub.js | ▲ Vercel |
| [`apps/api`](apps/api) | `@readmere/api` | API REST | Express 5 · Drizzle ORM · Turso (libSQL) · Supabase Storage · zod | 🖥️ VPS (PM2 + nginx) |

```
readmere/
├── apps/
│   ├── api/                  # API REST
│   │   ├── src/
│   │   │   ├── db/           # Schema de Drizzle
│   │   │   ├── routes/       # Libros, palabras, mazos, perfiles, auth…
│   │   │   ├── middleware/   # Auth (JWT) y validación
│   │   │   └── lib/
│   │   ├── drizzle/          # Migraciones SQL
│   │   └── scripts/          # Scripts puntuales (make-admin…)
│   └── web/                  # Lector y app
│       ├── src/
│       │   ├── routes/       # Lector, vocabulario, flashcards, mazos, estadísticas…
│       │   ├── components/   # UI (shadcn/ui)
│       │   ├── modules/      # Cliente de la API por recurso
│       │   ├── lib/          # SRS, caché, cola offline, IA
│       │   └── i18n/
│       ├── public/           # Iconos PWA, traducciones, libro de demo
│       └── DESIGN.md         # Reglas de diseño
├── .github/workflows/        # CI por app y despliegue de la API
├── package.json              # npm workspaces y scripts globales
└── package-lock.json         # Un único lockfile
```

---

## 🚀 Puesta en marcha

### Requisitos

- **Node.js** 22+ (`nvm use` / `fnm use` leen el `.nvmrc`)
- **npm** 10+

### Instalación

```bash
git clone https://github.com/QuintaPe/readmere.git
cd readmere
npm install

cp apps/api/.env.example apps/api/.env   # y rellena las variables
cp apps/web/.env.example apps/web/.env

npm run dev
```

📖 Web en `http://localhost:8080` · 🔌 API en `http://localhost:3000`

Las variables de cada app están documentadas en su README: [API](apps/api/README.md#requisitos) · [web](apps/web/README.md#requisitos).

### 🧪 Scripts

| Comando | Qué hace |
|---------|----------|
| `npm run dev` | Arranca API y web a la vez |
| `npm run dev:api` / `npm run dev:web` | Arranca solo una |
| `npm run build` | Compila las dos apps |
| `npm run check` | Typecheck + lint + tests de todo (lo mismo que la CI) |
| `npm run db:generate` | Genera una migración en `apps/api/drizzle/` |
| `npm run db:push` | Aplica el schema a la base de datos |

Para una sola app: `npm run <script> -w @readmere/api`.

---

## 🏗️ Arquitectura

```
┌───────────────────────────┐        REST + JWT        ┌───────────────────────────┐
│      apps/web (PWA)       │ ◄──────────────────────► │     apps/api (Express)    │
│                           │                          │                           │
│  routes → modules (API)   │                          │  routes → zod → Drizzle   │
│  caché SWR · cola offline │                          │                           │
└─────────────┬─────────────┘                          └──────┬──────────────┬─────┘
              │                                               │              │
     EPUBs en IndexedDB                                  ┌────▼────┐   ┌─────▼──────┐
     IA (Groq / Gemini)                                  │  Turso  │   │  Supabase  │
                                                         │ (libSQL)│   │  Storage   │
                                                         └─────────┘   └────────────┘
```

- 🔐 **Auth**: JWT de 7 días con renovación silenciosa; una cuenta suspendida se expulsa al momento.
- 📁 **Libros**: el bucket de Supabase es privado. Se sube con URL firmada y se descarga a través de la API.
- 🧠 **SRS**: SM-2 en `apps/web/src/lib/srs.ts`. El umbral de tarjeta "dominada" debe coincidir con el de la API.
- 📶 **Offline**: EPUBs en IndexedDB y repasos en cola hasta recuperar la conexión.

📚 Más detalle en los READMEs de la [API](apps/api/README.md) y de la [web](apps/web/README.md), y en las [reglas de diseño](apps/web/DESIGN.md).

---

## 🌍 Despliegue

| Qué | Dónde | Cómo |
|-----|-------|------|
| 📖 Web | [readmere.alejandroquintana.dev](https://readmere.alejandroquintana.dev) | Vercel, Root Directory `apps/web`, en cada push a `main` |
| 🔌 API | [api.readmere.alejandroquintana.dev](https://api.readmere.alejandroquintana.dev) | VPS con PM2 detrás de nginx; `deploy-api.yml` al cambiar `apps/api/**` |

La **CI** (`.github/workflows/ci.yml`) ejecuta typecheck, lint, tests y build **solo de las apps que cambian**; el job `ci-ok` es el que se marca como obligatorio.

---

## 🤝 Contribución

Lee la [guía de contribución](CONTRIBUTING.md). En resumen: rama desde `main`, commits convencionales (`feat(web): …`, `fix(api): …`), `npm run check` en verde y PR. Si cambia el contrato de la API, front y back van en el mismo PR.

---

## 🗂️ Historial

El repo nació de unir `readmere-backend` y `readmere-frontend` sin perder historial: `git log -- apps/api/...` y `git blame` funcionan con normalidad.

---

<div align="center">

**¿Te gustó el proyecto? ¡Dale una ⭐!**

Hecho con ❤️ y ☕ por [Alejandro Quintana](https://github.com/QuintaPe)

</div>
