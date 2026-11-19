import { useEffect, useState } from "react";
import { App } from "../../App";
import { toPerson } from "../../domain/profile";
import type { Profile } from "../../domain/types";
import { cancelPendingAccountDeletion } from "./authService";
import { fetchProfile } from "../profile/profileService";
import { AppStateProvider } from "../../state/AppStateProvider";
import { LibraryProvider } from "../library/LibraryProvider";
import { ModerationProvider } from "../moderation/ModerationProvider";
import { PostsProvider } from "../posts/PostsProvider";
import { ReactionsProvider } from "../reactions/ReactionsProvider";

type Props = { userId: string };

// Oturum açıldıktan sonra profili sunucudan yükler, sonra uygulamayı açar.
export function SignedInApp({ userId }: Props) {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [hasFailed, setHasFailed] = useState(false);

  useEffect(() => {
    let isCancelled = false;
    fetchProfile(userId).then((loaded) => {
      if (isCancelled) return;
      setProfile(loaded);
      setHasFailed(loaded === null);
    });
    return () => { isCancelled = true; };
  }, [userId]);

  // Giriş yapılınca bekleyen hesap silme isteği varsa iptal edilir (7 gün içinde geri dönen kullanıcı).
  useEffect(() => {
    void cancelPendingAccountDeletion();
  }, [userId]);

  if (hasFailed) return <main className="app"><p className="error">Profil yüklenemedi. Sayfayı yenileyip tekrar dene.</p></main>;
  if (!profile) return <main className="app"><p className="muted">Yükleniyor…</p></main>;

  return (
    <AppStateProvider key={userId} userId={userId} profile={profile}>
      <ReactionsProvider userId={userId} currentPerson={toPerson(userId, profile)}>
        <LibraryProvider userId={userId}>
          <ModerationProvider>
            <PostsProvider userId={userId}>
              <App />
            </PostsProvider>
          </ModerationProvider>
        </LibraryProvider>
      </ReactionsProvider>
    </AppStateProvider>
  );
}
