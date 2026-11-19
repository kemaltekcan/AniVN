import { LoadStatusNotice } from "../../components/LoadStatusNotice";
import type { LoadStatus } from "../../lib/loadStatus";

type Props = {
  status: LoadStatus;
  onRetry: () => void;
};

// Liste yüklenirken ya da yüklenemediğinde gösterilir; hazırsa hiçbir şey çizmez.
export function LibraryStatusNotice({ status, onRetry }: Props) {
  return <LoadStatusNotice status={status} loadingMessage="Listen yükleniyor…" failedMessage="Listen yüklenemedi." onRetry={onRetry} />;
}
