import { describe, it, expect } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { BarSeries } from "./BarSeries";
import { Figure } from "./Figure";
import { ProgressRule } from "./ProgressRule";
import { BookCover } from "./BookCover";
import { EmptyState } from "./EmptyState";
import { PageHeader } from "./PageHeader";

// Sin jsdom: se renderiza a HTML en Node y se comprueba el marcado.
const html = (el: React.ReactElement) => renderToStaticMarkup(el);

describe("ProgressRule", () => {
  it("expone el progreso como progressbar accesible", () => {
    const out = html(<ProgressRule value={42.4} label="Progreso" />);
    expect(out).toContain("role=\"progressbar\"");
    expect(out).toContain("aria-valuenow=\"42\"");
    expect(out).toContain("aria-label=\"Progreso\"");
    expect(out).toContain("width:42.4%");
  });

  it("acota el valor entre 0 y 100", () => {
    expect(html(<ProgressRule value={140} />)).toContain("width:100%");
    expect(html(<ProgressRule value={-5} />)).toContain("width:0%");
  });
});

describe("BarSeries", () => {
  const data = [
    { key: "a", value: 2, label: "L" },
    { key: "b", value: 4, label: "M", emphasis: true },
  ];

  it("escala las barras respecto al máximo", () => {
    const out = html(<BarSeries data={data} />);
    expect(out).toContain("height:50%");
    expect(out).toContain("height:100%");
  });

  it("muestra un mensaje en vez de un hueco cuando todo es 0", () => {
    const empty = data.map((d) => ({ ...d, value: 0 }));
    expect(html(<BarSeries data={empty} emptyLabel="Nada aún" />)).toContain("Nada aún");
    expect(html(<BarSeries data={data} emptyLabel="Nada aún" />)).not.toContain("Nada aún");
  });
});

describe("Figure", () => {
  it("compone etiqueta, cifra y unidad", () => {
    const out = html(<Figure label="Racha" value={7} unit="días" />);
    expect(out).toContain("Racha");
    expect(out).toContain(">7<");
    expect(out).toContain("días");
  });

  it("aplica el tono de aviso", () => {
    expect(html(<Figure label="Falladas" value={2} tone="destructive" />)).toContain(
      "text-destructive",
    );
  });
});

describe("BookCover", () => {
  it("usa la imagen si hay portada", () => {
    const out = html(<BookCover title="Dune" src="https://x/cover.jpg" />);
    expect(out).toContain("src=\"https://x/cover.jpg\"");
    expect(out).not.toContain(">Dune<");
  });

  it("compone una cubierta con el título si no hay portada", () => {
    const out = html(<BookCover title="Dune" author="Frank Herbert" />);
    expect(out).not.toContain("<img");
    expect(out).toContain(">Dune<");
    expect(out).toContain("Frank Herbert");
  });

  it("la misma obra siempre recibe el mismo color de tela", () => {
    const color = (t: string) => /background:(oklch\([^)]+\))/.exec(html(<BookCover title={t} />))?.[1];
    expect(color("Dune")).toBe(color("Dune"));
  });
});

describe("EmptyState y PageHeader", () => {
  it("EmptyState usa h2 por defecto y h1 si se pide", () => {
    expect(html(<EmptyState title="Vacío" />)).toContain("<h2");
    expect(html(<EmptyState title="Vacío" headingLevel="h1" />)).toContain("<h1");
  });

  it("PageHeader pinta un único h1 con el título", () => {
    const out = html(<PageHeader eyebrow="3 libros" title="Biblioteca" subtitle="Hola" />);
    expect(out.match(/<h1/g)).toHaveLength(1);
    expect(out).toContain("Biblioteca");
    expect(out).toContain("3 libros");
  });
});
