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
import { createDeck, updateDeck } from "@/modules/decks";
import type { Deck } from "@/types";
import { toast } from "sonner";
import { COLORS } from "../constants";
import { useTranslation } from "@/i18n";

interface NewDeckDialogProps {
  onDone: () => void;
  /** Con un mazo, el diálogo lo edita en vez de crear uno nuevo. */
  deck?: Pick<Deck, "id" | "name" | "description" | "color">;
}

/** Crear o editar un mazo (nombre, descripción y color del lomo). */
export default function NewDeckDialog({ onDone, deck }: NewDeckDialogProps) {
  const editing = Boolean(deck);
  const [name, setName] = useState(deck?.name ?? "");
  const [description, setDescription] = useState(deck?.description ?? "");
  const [color, setColor] = useState<string>(deck?.color ?? COLORS[0].hex);
  const [loading, setLoading] = useState(false);
  const { t } = useTranslation(["study", "errors"]);

  async function save() {
    if (!name.trim()) return;
    setLoading(true);
    try {
      const data = { name: name.trim(), description: description.trim() || null, color };
      if (deck) {
        await updateDeck(deck.id, data);
        toast.success(t("editDeck.saved"));
      } else {
        await createDeck(data);
        toast.success(t("newDeck.created"));
      }
      onDone();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : t(editing ? "errors:saveFailed" : "errors:createFailed"));
    } finally {
      setLoading(false);
    }
  }

  return (
    <DialogContent className="sm:max-w-md">
      <DialogHeader>
        <DialogTitle>{t(editing ? "editDeck.title" : "newDeck.title")}</DialogTitle>
        <DialogDescription>
          {t(editing ? "editDeck.description" : "newDeck.description")}
        </DialogDescription>
      </DialogHeader>
      <form
        className="space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          save();
        }}
      >
        <Field label={t("newDeck.name")} required>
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
        <Field label={t("newDeck.descriptionField")}>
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
          <legend className="mb-2 text-xs font-medium text-muted-foreground">{t("newDeck.color")}</legend>
          <div role="radiogroup" className="flex flex-wrap gap-2">
            {COLORS.map(({ hex, key }) => {
              const checked = color === hex;
              const colorName = t(`newDeck.colors.${key}`);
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
            {editing
              ? loading ? t("editDeck.saving") : t("editDeck.save")
              : loading ? t("newDeck.creating") : t("newDeck.create")}
          </Button>
        </DialogFooter>
      </form>
    </DialogContent>
  );
}
