import type { SrsRating } from "@/lib/srs";
import type { Word } from "@/types";
import { useTranslation } from "@/i18n";

interface RatingButtonsProps {
  card: Word;
  onRate: (rating: SrsRating) => void;
}

export default function RatingButtons({ card, onRate }: RatingButtonsProps) {
  const { t } = useTranslation("study");
  const interval = card.srsInterval || 1;
  const ease = card.srsEase || 2.5;
  const isNew = card.srsReps === 0;

  // Cada valoración con su tinta (--rating-*) y el plazo en que volverá.
  const ratings: Array<{
    rating: SrsRating;
    label: string;
    when: string;
    tone: string;
  }> = [
    { rating: 0, label: t("rating.again"), when: "10 min", tone: "var(--rating-again)" },
    {
      rating: 1,
      label: t("rating.hard"),
      when: `< ${Math.max(1, Math.round(interval * 1.2))} d`,
      tone: "var(--rating-hard)",
    },
    {
      rating: 2,
      label: t("rating.good"),
      when: `~ ${isNew ? 1 : Math.round(interval * ease)} d`,
      tone: "var(--rating-good)",
    },
    {
      rating: 3,
      label: t("rating.easy"),
      when: `~ ${isNew ? 3 : Math.round(interval * ease * 1.3)} d`,
      tone: "var(--rating-easy)",
    },
  ];

  return (
    <div className="popup-rise mt-6">
      <p className="eyebrow mb-3 text-center">{t("rating.question")}</p>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {ratings.map(({ rating, label, when, tone }) => (
          <button
            key={rating}
            onClick={() => onRate(rating)}
            style={{ "--tone": tone } as React.CSSProperties}
            className="group relative flex flex-col items-center gap-0.5 rounded-lg border border-border bg-card px-2 py-3 text-sm font-medium outline-none transition-[border-color,background-color,transform] hover:border-[var(--tone)] hover:bg-[color-mix(in_oklch,var(--tone)_8%,var(--card))] focus-visible:ring-2 focus-visible:ring-ring active:translate-y-px touch:py-4"
          >
            <span
              aria-hidden
              className="absolute inset-x-3 top-0 h-[2px] rounded-b-full bg-[var(--tone)]"
            />
            <span className="text-[var(--tone)]">{label}</span>
            <span className="text-[11px] font-normal text-muted-foreground figures">
              {when}
            </span>
            <kbd className="touch:hidden absolute right-1.5 top-1.5 rounded border border-border px-1 font-sans text-[9px] font-normal text-muted-foreground">
              {rating + 1}
            </kbd>
          </button>
        ))}
      </div>
    </div>
  );
}
