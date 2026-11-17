import { useState } from "react";
import { toast } from "sonner";
import { tStatic } from "@/i18n/static";
import { getProfile } from "@/modules/profiles";
import { updateWord } from "@/modules/words";
import { enrichWordsBatch, missingEnrichFields } from "@/lib/ai.functions";
import type { Word } from "@/types";

// Lotes pequeños: el JSON de respuesta crece con cada palabra y los modelos
// empiezan a recortar campos con listas largas.
const BATCH = 15;

/** Rellena con IA los campos vacíos de las palabras dadas (solo los vacíos). */
export function useEnrichWords() {
  const [enriching, setEnriching] = useState(false);

  async function enrichWords(words: Word[]): Promise<boolean> {
    const candidates = words.filter((w) => missingEnrichFields(w).length > 0);
    if (!candidates.length) {
      toast.info(tStatic("study:vocab.enrichNothing"));
      return false;
    }
    setEnriching(true);
    try {
      const target = await getProfile()
        .then((p) => p.nativeLanguage || "es")
        .catch(() => "es");
      let filled = 0;
      for (let i = 0; i < candidates.length; i += BATCH) {
        const batch = candidates.slice(i, i + BATCH);
        const result = await enrichWordsBatch(batch, target);
        for (const [id, fields] of Object.entries(result)) {
          await updateWord(id, fields);
          filled++;
        }
      }
      toast.success(
        filled
          ? tStatic("study:vocab.enriched", { count: filled })
          : tStatic("study:vocab.enrichEmpty"),
      );
      return true;
    } catch (e) {
      toast.error(e instanceof Error ? e.message : tStatic("errors:enrichFailed"));
      return false;
    } finally {
      setEnriching(false);
    }
  }

  return { enriching, enrichWords };
}
