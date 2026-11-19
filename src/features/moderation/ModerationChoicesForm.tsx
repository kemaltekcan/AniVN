import type { ModerationChoices, ModerationKind, WritingBan } from "../../domain/moderation";
import { describeBanEnd } from "../../domain/moderation";
import { BanOptions } from "./BanOptions";

type Props = {
  kind: ModerationKind;
  choices: ModerationChoices;
  currentBan: WritingBan | null; // kişi şu an yasaklıysa
  onChange: (choices: ModerationChoices) => void;
};

const CONTENT_DELETE_LABELS = {
  post: "Gönderiyi sil",
  review: "İncelemenin metnini sil (puan listede kalır; beğeni ve yorumları da silinir)",
  post_comment: "Yorumu sil",
  review_comment: "Yorumu sil",
} as const;

// Moderatörün hangi işlemleri uygulayacağını seçtiği kutular. İçerikte "sil", kişide "temizle / kaldır" seçenekleri çıkar.
export function ModerationChoicesForm({ kind, choices, currentBan, onChange }: Props) {
  return (
    <div className="report-reasons">
      {currentBan && <p className="muted">Bu kişi şu an yazma yasaklı: {describeBanEnd(currentBan)}.</p>}

      {kind !== "user" && (
        <label className="report-reason">
          <input type="checkbox" checked={choices.deleteContent} onChange={(e) => onChange({ ...choices, deleteContent: e.target.checked })} />
          {CONTENT_DELETE_LABELS[kind]}
        </label>
      )}

      {kind === "user" && (
        <>
          <label className="report-reason">
            <input type="checkbox" checked={choices.clearBio} onChange={(e) => onChange({ ...choices, clearBio: e.target.checked })} />
            Biyografiyi temizle
          </label>
          <label className="report-reason">
            <input type="checkbox" checked={choices.clearAvatar} onChange={(e) => onChange({ ...choices, clearAvatar: e.target.checked })} />
            Profil fotoğrafını kaldır
          </label>
          {currentBan && (
            <label className="report-reason">
              <input type="checkbox" checked={choices.liftBan} onChange={(e) => onChange({ ...choices, liftBan: e.target.checked, banEnabled: e.target.checked ? false : choices.banEnabled })} />
              Yazma yasağını kaldır
            </label>
          )}
        </>
      )}

      {!choices.liftBan && (
        <BanOptions
          isEnabled={choices.banEnabled}
          duration={choices.banDuration}
          onToggle={(isEnabled) => onChange({ ...choices, banEnabled: isEnabled })}
          onDurationChange={(banDuration) => onChange({ ...choices, banDuration })}
        />
      )}
    </div>
  );
}
