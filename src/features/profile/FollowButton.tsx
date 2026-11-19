import { useState } from "react";
import { LoadStatusNotice } from "../../components/LoadStatusNotice";
import { useFollowState } from "./useFollowState";

type Props = {
  targetUserId: string;
  onChanged: () => void; // takip durumu değişince çağrılır (sayıları yenilemek için)
};

export function FollowButton({ targetUserId, onChanged }: Props) {
  const { status, isFollowing, toggle, reload } = useFollowState(targetUserId);
  const [error, setError] = useState<string | null>(null);
  const [isBusy, setIsBusy] = useState(false);

  async function handleClick() {
    if (isBusy) return;
    setIsBusy(true);
    const toggleError = await toggle();
    setError(toggleError);
    setIsBusy(false);
    if (toggleError === null) onChanged();
  }

  if (status !== "ready") {
    return <LoadStatusNotice status={status} loadingMessage="Takip durumu yükleniyor…" failedMessage="Takip durumu yüklenemedi." onRetry={reload} />;
  }

  return (
    <>
      <button type="button" className={`btn btn--wide ${isFollowing ? "" : "btn--primary"}`} onClick={handleClick} disabled={isBusy} aria-pressed={isFollowing}>
        {isFollowing ? "Takibi bırak" : "Takip et"}
      </button>
      {error && <p role="alert" className="error">{error}</p>}
    </>
  );
}
