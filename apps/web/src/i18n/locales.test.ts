import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { NAMESPACES } from "./languages";
import { DEFAULT_BUNDLE } from "./resources";

// Todas las claves "a.b.c" de un árbol de traducciones
function keys(tree: unknown, prefix = ""): string[] {
  if (!tree || typeof tree !== "object") return [prefix];
  return Object.entries(tree as Record<string, unknown>).flatMap(([k, v]) =>
    keys(v, prefix ? `${prefix}.${k}` : k),
  );
}

// Variables {{x}} y etiquetas <x> de un texto: deben coincidir entre idiomas
const tokens = (s: string) =>
  [...s.matchAll(/\{\{\s*(\w+)\s*\}\}|<(\w+)>/g)].map((m) => m[1] ?? `<${m[2]}>`).sort();

function leaf(tree: unknown, path: string): string {
  return path.split(".").reduce<unknown>(
    (acc, p) => (acc as Record<string, unknown>)?.[p],
    tree,
  ) as string;
}

// Los idiomas adicionales viven en public/locales/<lng>/ (se cargan por HTTP)
const EXTRA_LANGUAGES = ["en"];

describe.each(EXTRA_LANGUAGES)("traducciones %s", (lng) => {
  it.each([...NAMESPACES])("%s tiene exactamente las mismas claves que es", (ns) => {
    const es = (DEFAULT_BUNDLE as Record<string, unknown>)[ns];
    const other = JSON.parse(
      readFileSync(resolve(__dirname, `../../public/locales/${lng}/${ns}.json`), "utf-8"),
    );
    expect(keys(other).sort()).toEqual(keys(es).sort());
  });

  it.each([...NAMESPACES])("%s conserva las mismas variables y etiquetas", (ns) => {
    const es = (DEFAULT_BUNDLE as Record<string, unknown>)[ns];
    const other = JSON.parse(
      readFileSync(resolve(__dirname, `../../public/locales/${lng}/${ns}.json`), "utf-8"),
    );
    for (const k of keys(es)) {
      expect(tokens(leaf(other, k) ?? ""), `${ns}:${k}`).toEqual(tokens(leaf(es, k)));
    }
  });
});
