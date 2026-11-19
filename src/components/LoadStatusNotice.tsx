import type { LoadStatus } from "../lib/loadStatus";

type Props = {
  status: LoadStatus;
  loadingMessage: string;
  failedMessage: string;
  onRetry: () => void;
};

// Veri yüklenirken ya da yüklenemediğinde gösterilir; hazırsa hiçbir şey çizmez.
export function LoadStatusNotice({ status, loadingMessage, failedMessage, onRetry }: Props) {
  if (status === "ready") return null;
  if (status === "loading") return <p className="muted">{loadingMessage}</p>;

  return (
    <div>
      <p role="alert" className="error">{failedMessage}</p>
      <button type="button" className="btn btn--small" onClick={onRetry}>Tekrar dene</button>
    </div>
  );
}
