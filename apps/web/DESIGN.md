# Diseño de Readmere

Un libro impreso, no un panel SaaS: papel marfil, tinta azul, subrayador ocre,
tipografía editorial. Estas reglas ya las cumple el código; síguelas en lo nuevo.

## Color

- Solo tokens de `src/index.css` (`bg-card`, `text-muted-foreground`, `bg-status-known`…).
  Nada de `text-green-500` ni hex sueltos (la excepción son los colores de lomo
  de los mazos, que se guardan en la base de datos).
- **Azul de tinta (`primary`)**: lo que se pulsa o es "ahora" (botones, enlaces,
  activo, hoy, progreso, foco) y la traducción de una palabra.
- **Ocre (`highlight`)**: lo que hace el lector (racha, meta cumplida, marcadores,
  la palabra subrayada).
- Lo decorativo (iconos de estados vacíos, numerales) va en neutro.
- **Sin degradados ni resplandores.** Profundidad = filete fino + `shadow-sheet`.

## Tipografía

- `font-display` (Fraunces) para títulos y cifras grandes; `prose-reading`
  (Literata) para texto largo (definiciones, ejemplos, sinopsis); Outfit para la interfaz.
- `.eyebrow` (versalitas) para etiquetas de sección, cabeceras de tabla y cifras.
- `figures` en cualquier número que se compare (tablas, contadores).
- Tamaño mínimo: `text-micro` (11 px).

## Piezas — úsalas antes de inventar

| Necesitas… | Usa |
|---|---|
| Contenedor de página | `page page-wide` / `page-medium` / `page-narrow` |
| Cabecera de página | `<PageHeader eyebrow title subtitle actions>` |
| Bloque con título | `<Section>` (hoja) y `<Chapter n="I">` para agrupar (`components/Section.tsx`) |
| Cifras sueltas | `<FigureRow><Figure label value unit hint/></FigureRow>` |
| Barra de progreso | `<ProgressRule>` |
| Serie temporal | `<BarSeries>` (no hay librería de gráficas) |
| Lista vacía / sin resultados | `<EmptyState>` (con `variant="plain"` dentro de una página) |
| Cargando | `<Skeleton>` con la forma real de la página, nunca "Cargando…" |
| Hoja / tarjeta | clase `card-elevated rounded-lg` |
| Volver | enlace de texto `← Sección` sobre el `PageHeader` (ver detalle de mazo) |

No uses `Card`/`CardHeader` de shadcn para páginas nuevas: repite el título del
`PageHeader` y rompe el ritmo.

## Controles

- Altura estándar de inputs/selects: la del componente (36 px, 44 px en táctil).
  No la fuerces con `h-8`.
- Botón solo-icono → siempre `aria-label` (y `title` si no es obvio).
- Acciones que aparecen al pasar el ratón: `opacity-0 group-hover:opacity-100
  focus-visible:opacity-100 touch:opacity-100`.
- Borrar: `useUndoableDelete` (deshacer 5 s) en la app; `AlertDialog` solo en el admin.

## Movimiento

Una curva (`--ease-paper`) y tres duraciones: 150 ms (color/hover), 250 ms
(aparece algo), 400 ms (entradas de contenido). Listas con `stagger`, bloques
con `rise`. Todo respeta `prefers-reduced-motion`.

## Textos

- **Nada de texto en el JSX**: todo pasa por `useTranslation` (`src/i18n/locales/es`
  y `public/locales/en`; un test exige las mismas claves). Fuera de React, `tStatic`.
- Plurales con `_one` / `_other` y `count`, nunca `n === 1 ? … : …`.
- Fechas e idiomas con `Intl` en el idioma de la interfaz (`lib/language-name.ts`).
- Tuteo, frases cortas, sin exclamaciones salvo saludos. Porcentajes con espacio fino: `34 %`.
- El panel de administración es interno y se queda en español.
