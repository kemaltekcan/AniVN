import type { Gender } from "./gender";
export type WorkType = "anime" | "visual_novel";

/** Animenin yayın türü: TV dizisi, film, OVA, ONA ya da özel bölüm. */
export type AnimeFormat = "TV" | "MOVIE" | "OVA" | "ONA" | "SPECIAL";

export type Work = {
  id: string;
  title: string;
  type: WorkType;
  releaseYear: number | null; // bilinmiyorsa (ve VN'lerde) boş
  format: AnimeFormat | null; // sadece animede dolu
  coverUrl: string | null; // kapak görselinin adresi; yoksa (ve yetişkin içerikli eserlerde) boş
};

export type Comment = {
  id: string;
  text: string;
  createdAt: number; // milisaniye
  author: PersonSummary;
};

/** Beğeni ve yorumlar: gönderilerde ve incelemelerde ortak. */
export type Reactions = {
  isLikedByMe: boolean;
  likeCount: number;
  comments: Comment[];
};

/** Bir içeriğin tüm beğeni ve yorumları; anahtar domain/reactions.ts içindeki reactionKey ile üretilir. */
export type ReactionsByKey = Record<string, Reactions>;

/** Kullanıcının listesindeki bir eser: puanı, incelemesi ve tarihleri. */
export type LibraryEntry = {
  id: string;
  work: Work;
  stars: number; // 1-10
  pinned: boolean;
  showcaseSlot: number | null; // vitrindeki sırası (1-3); seçilmediyse null
  review: string; // boşsa inceleme yok
  reviewedAt: number; // incelemenin yazıldığı zaman; inceleme yoksa 0
  startedOn: string; // "YYYY-MM-DD" ya da boş
  finishedOn: string; // "YYYY-MM-DD" ya da boş
};

/** Listeye yeni eser eklerken kullanıcının doldurduğu bilgiler. */
export type NewEntryInput = {
  workId: string;
  stars: number;
  pinned: boolean;
  review: string;
  startedOn: string;
  finishedOn: string;
};

export type Profile = {
  nick: string; // bir kez seçilir, sonra değiştirilemez; boşsa henüz seçilmemiş
  displayName: string; // boş olabilir
  bio: string;
  avatarUrl: string; // boşsa görsel yok
  gender: Gender | null; // kayıtta seçilir, değiştirilemez; eski hesaplarda boş olabilir
};

/** Başka bir kullanıcının listelerde görünen kısa bilgisi. */
export type PersonSummary = {
  id: string;
  nick: string;
  displayName: string;
  avatarUrl: string;
};

/** Gönderiye eklenen görsel: akışta küçük önizleme, dokununca büyük dosya. */
export type PostImage = {
  url: string;
  thumbUrl: string;
};

export type Post = {
  id: string;
  text: string;
  createdAt: number;
  author: PersonSummary;
  image: PostImage | null; // görseli yoksa null
  work: Work | null; // gönderiye eklenen eser; seçilmediyse (ya da kullanıcıya görünmüyorsa) null
};

/** Beğeni ve yorumun hangi içeriğe ait olduğunu belirtir. */
export type ReactionTarget =
  | { kind: "post"; postId: string }
  | { kind: "review"; entryId: string };

export type Message = {
  id: string;
  senderId: string;
  text: string;
  createdAt: number;
};

/** pending: mesaj isteği, karşı taraf henüz kabul etmedi. accepted: iki taraf da yazabilir. */
export type ConversationStatus = "pending" | "accepted";

/** Mesaj kutusundaki bir sohbet satırı. */
export type ConversationSummary = {
  id: string;
  status: ConversationStatus;
  requesterId: string; // ilk mesajı (isteği) gönderen
  otherPerson: PersonSummary;
  lastMessage: Pick<Message, "senderId" | "text" | "createdAt">;
  unreadCount: number;
};

/** Açık sohbetin bilgisi. */
export type Conversation = {
  id: string;
  status: ConversationStatus;
  requesterId: string;
  otherPerson: PersonSummary;
};

export type NotificationKind = "follow" | "post_like" | "post_comment" | "review_like" | "review_comment";

/** Bildirim kutusundaki bir satır. (Tarayıcının kendi Notification tipiyle karışmasın diye bu ad.) */
export type AppNotification = {
  id: string;
  kind: NotificationKind;
  createdAt: number;
  isUnread: boolean; // sunucuya göre, yüklendiği anda henüz görülmemişti
  actor: PersonSummary; // takip eden, beğenen ya da yorum yapan kişi
  postText: string; // gönderi bildirimlerinde gönderinin metni, diğerlerinde boş
  workTitle: string; // inceleme bildirimlerinde eserin adı (görünmüyorsa boş)
};

/** Şikayet edilebilen şeyler: kişi, gönderi, inceleme, gönderi/inceleme yorumu, sohbet. */
export type ReportTargetKind = "user" | "post" | "review" | "post_comment" | "review_comment" | "conversation";

export type ReportReason = "spam" | "threat" | "insult" | "inappropriate" | "other";

/** Giriş yapmış kullanıcının uygulama boyunca kullanılan profili. */
export type AppState = {
  profile: Profile;
};
