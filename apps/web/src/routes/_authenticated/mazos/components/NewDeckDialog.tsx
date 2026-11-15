import { useState } from "react";
import {
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Field } from "@/components/Field";
import { Check } from "lucide-react";
import { Textarea } from "@/components/ui/textarea";
import { createDeck } from "@/modules/decks";
import { toast } from "sonner";
import { COLORS } from "../constants";

interface NewDeckDialogProps {
  onDone: () => void;
}

export default function NewDeckDialog({ onDone }: NewDeckDialogProps) {
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [color, setColor] = useState<string>(COLORS[0].hex);
  const [loading, setLoading] = useState(false);

  async function save() {
    if (!name.trim()) return;
    setLoading(true);
    try {
      await createDeck({ name: name.trim(), description: description.trim() || null, color });
      toast.success("Mazo creado");
      onDone();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Error al crear");
    } finally {
      setLoading(false);
    }
  }

  return (
    <DialogContent className="sm:max-w-md">
      <DialogHeader>
        <DialogTitle>Nuevo mazo</DialogTitle>
        <DialogDescription>
          Agrupa palabras por tema o por libro para repasarlas juntas.
        </DialogDescription>
      </DialogHeader>
      <form
        className="space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          save();
        }}
      >
        <Field label="Nombre" required>
          {(id) => (
            <Input
              id={id}
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              autoFocus
              className="font-display text-base"
            />
          )}
        </Field>
        <Field label="Descripción">
          {(id) => (
            <Textarea
              id={id}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={2}
            />
          )}
        </Field>
        <fieldset>
          <legend className="mb-2 text-xs font-medium text-muted-foreground">Color del lomo</legend>
          <div role="radiogroup" className="flex flex-wrap gap-2">
            {COLORS.map(({ hex, name: colorName }) => {
              const checked = color === hex;
              return (
                <button
                  key={hex}
                  type="button"
                  role="radio"
                  aria-checked={checked}
                  aria-label={colorName}
                  title={colorName}
                  onClick={() => setColor(hex)}
                  className={`grid h-9 w-9 place-items-center rounded-full outline-none transition-transform focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background touch:h-11 touch:w-11 ${
                    checked
                      ? "ring-2 ring-foreground ring-offset-2 ring-offset-background"
                      : "hover:scale-105"
                  }`}
                  style={{ background: hex }}
                >
                  {checked && <Check className="h-4 w-4 text-white" strokeWidth={2.5} />}
                </button>
              );
            })}
          </div>
        </fieldset>
        <DialogFooter>
          <Button type="submit" disabled={loading || !name.trim()}>
            {loading ? "Creando…" : "Crear mazo"}
          </Button>
        </DialogFooter>
      </form>
    </DialogContent>
  );
}
