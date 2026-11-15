import type { CSSProperties } from "react";
import type { ReaderSettings, ReaderTheme, FontFamily, ReaderThemeColors } from "@/types/reader";

export const FONT_MAP: Record<FontFamily, string> = {
  sans: "Outfit, system-ui, sans-serif",
  // Literata llega al iframe del EPUB vía injectAppFonts(); las demás son
  // serifas de libro del sistema por si aún no ha cargado.
  serif:
    "'Literata Variable', 'Iowan Old Style', 'Palatino Linotype', Palatino, Georgia, serif",
  mono: "'Courier New', Courier, monospace",
};

// Familias de la app que el lector ofrece y que hay que llevar al iframe.
const READER_FONT_FAMILIES = ["Literata Variable", "Outfit"];

let fontFaceCss: string | null = null;

/** Reúne las @font-face de las familias del lector con URLs absolutas. */
function collectFontFaces(): string {
  if (fontFaceCss !== null) return fontFaceCss;
  const rules: string[] = [];
  for (const sheet of Array.from(document.styleSheets)) {
    let cssRules: CSSRuleList;
    try {
      cssRules = sheet.cssRules;
    } catch {
      continue; // hoja de otro origen: no se puede leer
    }
    const base = sheet.href || document.baseURI;
    for (const rule of Array.from(cssRules)) {
      if (!(rule instanceof CSSFontFaceRule)) continue;
      const family = rule.style
        .getPropertyValue("font-family")
        .replace(/["']/g, "")
        .trim();
      if (!READER_FONT_FAMILIES.includes(family)) continue;
      // El iframe del EPUB no comparte la URL base de la app: resolvemos
      // cada url() a absoluta para que las fuentes carguen dentro.
      rules.push(
        rule.cssText.replace(
          /url\((["']?)([^"')]+)\1\)/g,
          (_m, q, u) => `url(${q}${new URL(u, base).href}${q})`,
        ),
      );
    }
  }
  // Solo se cachea si se encontró algo (en el arranque puede no haber CSS).
  const css = rules.join("\n");
  if (css) fontFaceCss = css;
  return css;
}

/**
 * Lleva las fuentes web de la app (Literata, Outfit) al documento del EPUB,
 * que vive en un iframe aislado y no ve las @font-face del documento padre.
 */
export function injectAppFonts(doc: Document) {
  const css = collectFontFaces();
  if (!css || doc.getElementById("readmere-fonts")) return;
  const style = doc.createElement("style");
  style.id = "readmere-fonts";
  style.textContent = css;
  doc.head.appendChild(style);
}

// Los tres papeles del lector, en hex de 6 dígitos A PROPÓSITO: los
// componentes del lector les concatenan un sufijo alfa (`${t.text}18`).
// Son el equivalente sRGB de los tokens de index.css:
//   dark  → --background / --foreground / --primary del tema oscuro
//   light → --background / --foreground / --primary del tema claro (papel)
export const THEMES: Record<
  ReaderTheme,
  { bg: string; text: string; link: string; selection: string; selText: string }
> = {
  dark: {
    bg: "#0e0c09",
    text: "#e2ded5",
    link: "#89a9f1",
    selection: "#89a9f1",
    selText: "#0b0f18",
  },
  light: {
    bg: "#f9f5ed",
    text: "#201914",
    link: "#264698",
    selection: "#264698",
    selText: "#f9f5ed",
  },
  sepia: {
    bg: "#f3e6d2",
    text: "#483224",
    link: "#844f27",
    selection: "#844f27",
    selText: "#f3e6d2",
  },
};

// Tintas de marcado, comunes a los tres papeles: ocre para marcadores
// (--highlight) y verde para palabras ya dominadas (--status-known).
export const READER_ACCENTS = {
  bookmark: "#d19936",
  known: "#47935f",
} as const;

export function defaultSettings(): ReaderSettings {
  return {
    fontSize: 110,
    fontFamily: "sans",
    lineHeight: 1.8,
    textAlign: "left",
    theme: "dark",
    marginH: 8,
  };
}

export function loadSettings(): ReaderSettings {
  try {
    const raw = localStorage.getItem("reader-settings-v2");
    if (raw) return { ...defaultSettings(), ...JSON.parse(raw) };
  } catch {
    /* noop */
  }
  return defaultSettings();
}

export function saveSettings(s: ReaderSettings) {
  localStorage.setItem("reader-settings-v2", JSON.stringify(s));
}

export function buildThemeObj(s: ReaderSettings) {
  const t = THEMES[s.theme];
  const font = FONT_MAP[s.fontFamily];
  const pad = `${s.marginH}%`;
  return {
    body: {
      background: `${t.bg} !important`,
      color: `${t.text} !important`,
      "font-family": `${font} !important`,
      "line-height": `${s.lineHeight} !important`,
      "text-align": `${s.textAlign} !important`,
      margin: "0 auto !important",
      padding: `20px ${pad} !important`,
      "box-sizing": "border-box !important",
      // Ancho de línea cómodo (~70 caracteres) medido en em: crece con el
      // tamaño de letra elegido. min() lo limita al ancho disponible.
      "max-width": "min(100%, 46em) !important",
    },
    "p, div, li, td, th, blockquote": {
      "text-align": `${s.textAlign} !important`,
      "line-height": `${s.lineHeight} !important`,
    },
    p: { "margin-bottom": "0.8em !important" },
    "h1, h2, h3, h4, h5, h6": {
      "text-align": "left !important",
      color: `${t.text} !important`,
      "margin-top": "1.2em !important",
      "margin-bottom": "0.4em !important",
    },
    "img, svg, video": {
      "max-width": "100% !important",
      height: "auto !important",
    },
    "a[href]": { color: t.link },
    "a:not([href])": { color: "inherit" },
    "::selection": { background: t.selection, color: t.selText },
    // Palabra guardada: subrayado a lápiz en la tinta del tema, con un velo
    // muy leve (no un bloque de rotulador).
    "mark.lc-saved": {
      background: `${t.link}26 !important`,
      color: "inherit !important",
      "border-bottom": `1.5px solid ${t.link} !important`,
      "border-radius": "2px",
      padding: "0 2px",
    },
    // Mastered ("known") words: calmer green so they recede vs. words in progress.
    "mark.lc-known": {
      background: `${READER_ACCENTS.known}22 !important`,
      "border-bottom": `1.5px solid ${READER_ACCENTS.known} !important`,
    },
    "mark.lc-bm-phrase": {
      background: `${READER_ACCENTS.bookmark}40 !important`,
      color: "inherit !important",
      "border-bottom": `1.5px solid ${READER_ACCENTS.bookmark} !important`,
      "border-radius": "2px",
      padding: "0 2px",
    },
  };
}

// Delegado a la versión compartida, que usa audio de diccionario cuando existe.

/**
 * Variables CSS del tema del lector para la interfaz que flota sobre el
 * libro (reproductor y modo audiolibro). Va junto a la clase `reader-ui`,
 * que deriva de ellas las tintas atenuadas, filetes y el rojo de peligro
 * (ver index.css). Así los componentes usan clases y no colores sueltos.
 */
export function readerVars(t: ReaderThemeColors): CSSProperties {
  return {
    "--r-ink": t.text,
    "--r-paper": t.bg,
    "--r-accent": t.link,
    "--r-on-accent": t.selText,
  } as CSSProperties;
}
