import { useEffect, useState } from "react";
import { CloudOff, RefreshCw } from "lucide-react";
import { useTranslation } from "@/i18n";
import {
  flushReviewQueue,
  pendingReviewCount,
  REVIEW_QUEUE_EVENT,
} from "@/lib/review-queue";

/**
 * Estado de la conexión en la cabecera. La app ya funciona sin red (EPUBs en
 * caché, repasos en cola), pero antes no lo decía: el lector no sabía si sus
 * repasos se estaban guardando. Sin conexión ni repasos pendientes, no pinta nada.
 */
export function ConnectionStatus() {
  const { t } = useTranslation();
  const [online, setOnline] = useState(() => navigator.onLine);
  const [pending, setPending] = useState(() => pendingReviewCount());
  const [retrying, setRetrying] = useState(false);

  useEffect(() => {
    const sync = () => {
      setOnline(navigator.onLine);
      setPending(pendingReviewCount());
    };
    window.addEventListener("online", sync);
    window.addEventListener("offline", sync);
    window.addEventListener(REVIEW_QUEUE_EVENT, sync);
    return () => {
      window.removeEventListener("online", sync);
      window.removeEventListener("offline", sync);
      window.removeEventListener(REVIEW_QUEUE_EVENT, sync);
    };
  }, []);

  if (online && pending === 0) return null;

  const pendingLabel = pending > 0 ? t("connection.pending", { count: pending }) : null;

  if (!online) {
    return (
      <span
        role="status"
        title={[t("connection.offlineHint"), pendingLabel].filter(Boolean).join(" · ")}
        className="flex shrink-0 items-center gap-1.5 rounded-full border border-warning/40 bg-warning/10 px-2.5 py-1 text-xs font-medium text-foreground"
      >
        <CloudOff className="h-3.5 w-3.5 text-warning" />
        <span className="max-sm:sr-only">{t("connection.offline")}</span>
        {pending > 0 && <span className="figures text-muted-foreground">· {pending}</span>}
      </span>
    );
  }

  // Con red pero con repasos atascados en la cola: se puede forzar el envío.
  return (
    <button
      type="button"
      onClick={async () => {
        setRetrying(true);
        await flushReviewQueue();
        setRetrying(false);
      }}
      title={t("connection.retry")}
      className="flex shrink-0 items-center gap-1.5 rounded-full border border-border px-2.5 py-1 text-xs text-muted-foreground transition-colors hover:text-foreground"
    >
      <RefreshCw className={`h-3.5 w-3.5 ${retrying ? "animate-spin" : ""}`} />
      <span className="max-sm:sr-only">{pendingLabel}</span>
    </button>
  );
}
