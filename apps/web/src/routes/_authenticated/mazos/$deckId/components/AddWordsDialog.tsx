import { useState, useEffect } from "react";
import {
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { listWords } from "@/modules/words";
import { addWordToDeck } from "@/modules/decks";
import { toast } from "sonner";
import type { Word } from "@/types";

interface AddWordsDialogProps {
  userId: string;
  deckId: string;
  existingIds: Set<string>;
  onDone: () => void;
}

export default function AddWordsDialog({
  userId,
  deckId,
  existingIds,
  onDone,
}: AddWordsDialogProps) {
  const [q, setQ] = useState("");
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [words, setWords] = useState<Word[]>([]);

  useEffect(() => {
    listWords()
      .then((data) => setWords(data.sort((a, b) => a.term.localeCompare(b.term))))
      .catch(() => {});
  }, [userId]);

  const available = words.filter(
    (w) =>
      !existingIds.has(w.id) &&
      (!q || w.term.toLowerCase().includes(q.toLowerCase())),
  );

  async function save() {
    if (picked.size === 0) return onDone();
    let successCount = 0;
    for (const wid of Array.from(picked)) {
      try {
        await addWordToDeck(deckId, wid);
        successCount++;
      } catch {
        /* skip */
      }
    }
    toast.success(`${successCount} añadidas`);
    onDone();
  }

  return (
    <DialogContent className="sm:max-w-lg">
      <DialogHeader>
        <DialogTitle>Añadir palabras al mazo</DialogTitle>
        <DialogDescription>Marca las palabras de tu vocabulario que quieras repasar en este mazo.</DialogDescription>
      </DialogHeader>
      <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          aria-label="Buscar palabras"
          placeholder="Buscar…"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          className="pl-9"
        />
      </div>
      <ul className="max-h-80 divide-y divide-border overflow-y-auto border-y border-border">
        {available.length === 0 ? (
          <li className="py-10 text-center text-sm text-muted-foreground">
            {q ? "Ninguna palabra coincide." : "Todas tus palabras ya están en este mazo."}
          </li>
        ) : (
          available.map((w) => (
            <li key={w.id}>
              <label className="flex cursor-pointer items-center gap-3 px-1 py-2.5 transition-colors hover:bg-accent/60 touch:py-3.5">
                <Checkbox
                  checked={picked.has(w.id)}
                  onCheckedChange={(c) => {
                    setPicked((s) => {
                      const ns = new Set(s);
                      if (c) ns.add(w.id);
                      else ns.delete(w.id);
                      return ns;
                    });
                  }}
                />
                <span className="min-w-0 flex-1 sm:grid sm:grid-cols-2 sm:gap-3">
                  <span className="block truncate font-display text-reading font-medium">{w.term}</span>
                  <span className="prose-reading block truncate text-sm text-muted-foreground">
                    {w.translation || "—"}
                  </span>
                </span>
              </label>
            </li>
          ))
        )}
      </ul>
      <DialogFooter>
        <Button onClick={save} disabled={picked.size === 0}>
          {picked.size === 0
            ? "Añadir"
            : `Añadir ${picked.size} ${picked.size === 1 ? "palabra" : "palabras"}`}
        </Button>
      </DialogFooter>
    </DialogContent>
  );
}
