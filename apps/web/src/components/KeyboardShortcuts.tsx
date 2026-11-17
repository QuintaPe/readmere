import { useEffect, useState, type ReactNode } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useTranslation } from "@/i18n";

/** Evento global para abrir el panel desde cualquier botón. */
export const OPEN_SHORTCUTS_EVENT = "open-keyboard-shortcuts";

function Key({ children }: { children: ReactNode }) {
  return (
    <kbd className="inline-flex min-w-6 items-center justify-center rounded border border-border bg-muted px-1.5 py-0.5 font-sans text-micro text-foreground">
      {children}
    </kbd>
  );
}

/**
 * Panel de atajos (tecla ?). El lector, las flashcards y la búsqueda tienen
 * muchos atajos que nadie descubría; aquí están todos juntos.
 */
export function KeyboardShortcuts() {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key !== "?" || e.ctrlKey || e.metaKey || e.altKey) return;
      const el = e.target as HTMLElement | null;
      if (el && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName)))
        return;
      e.preventDefault();
      setOpen(true);
    }
    const onOpen = () => setOpen(true);
    window.addEventListener("keydown", onKey);
    window.addEventListener(OPEN_SHORTCUTS_EVENT, onOpen);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener(OPEN_SHORTCUTS_EVENT, onOpen);
    };
  }, []);

  const mod = /Mac|iPhone|iPad/.test(navigator.platform) ? "⌘" : "Ctrl";
  const groups: Array<{ title: string; rows: Array<[ReactNode, string]> }> = [
    {
      title: t("shortcuts.groups.general"),
      rows: [
        [<><Key>{mod}</Key> <Key>K</Key></>, t("shortcuts.search")],
        [<Key>?</Key>, t("shortcuts.help")],
      ],
    },
    {
      title: t("shortcuts.groups.reader"),
      rows: [
        [<><Key>←</Key> <Key>→</Key></>, t("shortcuts.chapter")],
        [<Key>F</Key>, t("shortcuts.fullscreen")],
        [<><Key>{mod}</Key> <Key>F</Key></>, t("shortcuts.findInBook")],
        [<><Key>{mod}</Key> <Key>D</Key></>, t("shortcuts.bookmarks")],
        [<Key>Esc</Key>, t("shortcuts.exit")],
      ],
    },
    {
      title: t("shortcuts.groups.study"),
      rows: [
        [<Key>{t("shortcuts.keys.enter")}</Key>, t("shortcuts.start")],
        [<Key>{t("shortcuts.keys.space")}</Key>, t("shortcuts.reveal")],
        [<><Key>1</Key> <Key>2</Key> <Key>3</Key> <Key>4</Key></>, t("shortcuts.rate")],
        [<><Key>{mod}</Key> <Key>Z</Key></>, t("shortcuts.undo")],
      ],
    },
  ];

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{t("shortcuts.title")}</DialogTitle>
        </DialogHeader>
        <div className="space-y-6">
          {groups.map((g) => (
            <section key={g.title}>
              <h3 className="eyebrow border-b border-border pb-2">{g.title}</h3>
              <dl className="divide-y divide-border">
                {g.rows.map(([keys, label]) => (
                  <div key={label} className="flex items-center justify-between gap-4 py-2 text-sm">
                    <dt className="text-muted-foreground">{label}</dt>
                    <dd className="flex shrink-0 items-center gap-1">{keys}</dd>
                  </div>
                ))}
              </dl>
            </section>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  );
}
