# AniVN

[Türkçe](#türkçe) · [English](#english)

<p align="center">
  <img src="docs/media/liste.gif" width="30%" alt="Listem: katalogda arama ve eser puanlama / My list: catalog search and rating">
  <img src="docs/media/profil.gif" width="30%" alt="Profil, gönderiler ve menü / Profile, posts and menu">
  <img src="docs/media/giris-kvkk.gif" width="30%" alt="Giriş ekranı ve KVKK aydınlatma metni / Sign-in screen and privacy notice">
</p>

---

## Türkçe

**AniVN**, anime ve visual novel (VN) severler için geliştirilmiş bir liste, puanlama ve sosyal ağ uygulamasıdır. Kullanıcılar eser ekler, 10 üzerinden puanlar, inceleme yazar, gönderi paylaşır, birbirini takip eder ve ortak zevklere göre yeni eser ve kişi önerileri alır.

Bu proje, yazılım mühendisliği öğrenimim sırasında **uçtan uca** (arayüz, veritabanı, yetkilendirme, moderasyon, otomatik bakım işleri) bir ürün geliştirme denemesidir.

> **Durum:** Portfolyo projesidir. Şu an küçük bir kullanıcı grubuyla kapalı denemededir; herkese açık bir yayın değildir. Yasal metinler taslaktır.

### Özellikler

- **Eser kataloğu:** yaklaşık 68 bin visual novel (VNDB) ve 35 bin anime kaydı; ad, orijinal ad ve diğer adlarla arama.
- **Listem:** 10 yıldızlı puanlama, öne çıkarma, tarihler, spoiler'a karşı karartılı incelemeler.
- **Keşfet akışı:** gönderiler (en fazla 1 görsel, isteğe bağlı eser etiketi) ve incelemeler; esere göre filtreleme.
- **Sosyal özellikler:** takip, takipçi listeleri, beğeni, yorum, bildirimler, ilişki türleri (Arkadaş / Sırdaş).
- **Mesajlaşma:** mesaj isteği akışı (kabul edilene kadar yazılamaz), okunmamış sayacı, sohbet silme.
- **Öneriler:** ortak sevilen eserlere göre eser ve kişi önerileri; hesaplama sunucuda yapılır.
- **Güvenlik ve moderasyon:** şikayet, karşılıklı engelleme, moderatör paneli, süreli/kalıcı yazma yasağı, işlem kaydı.
- **Hesap yönetimi:** e-posta doğrulama, e-posta ya da nick ile giriş, şifre yenileme, 7 günlük bekleme süreli hesap silme.
- **Yaş kuralları:** doğum tarihiyle kayıt, yetişkin içeriğin yetişkin olmayanlara veritabanı düzeyinde gizlenmesi.

### Teknolojiler

| Katman | Kullanılanlar |
|---|---|
| Arayüz | React, TypeScript, Vite |
| Veritabanı ve yetkilendirme | Supabase (PostgreSQL, Auth), Row Level Security |
| Sunucu tarafı mantık | PostgreSQL fonksiyonları ve tetikleyicileri, Supabase Edge Functions (Deno) |
| Zamanlanmış işler | `pg_cron`, `pg_net` |
| Dosya depolama | Supabase Storage |
| E-posta | Brevo SMTP |
| Veri hazırlama | Python betikleri (katalog verisini CSV'ye çevirme) |

### Teknik olarak öne çıkanlar

- **Kurallar sunucuda uygulanır, arayüz sadece gösterir.** Yaş sınırı, engelleme, yasak, mesaj isteği ve moderatör yetkisi Row Level Security politikaları, tetikleyiciler ve `security definer` fonksiyonlarla veritabanında zorlanır. İstemci kontrolü atlanırsa da kural bozulmaz.
- **37 migration, tekrar çalıştırılabilir.** `supabase/migrations` altındaki SQL dosyaları sırayla uygulanır; `if not exists` / `create or replace` kalıbıyla yazılmıştır ve her biri başında ne yaptığını açıklar.
- **Bildirimler uygulamada değil veritabanında üretilir.** Takip, beğeni ve yorum tetikleyicileri bildirimi yazar, geri alınınca siler. Kullanıcı başına en yeni 30 bildirim tutulur.
- **Görseller tarayıcıda küçültülür.** Profil fotoğrafı kare kırpılıp WebP'ye çevrilir, gönderi görseli iki boyutta (önizleme ve büyük) üretilir; EXIF gibi gizli bilgiler yeniden kodlamayla silinir. Sınırlar sunucuda da zorlanır (boyut, tür, kendi klasörüne yazma).
- **Otomatik bakım işleri.** `pg_cron` ile eski mesajlar, cevapsız mesaj istekleri, doğrulanmamış kayıtlar, süresi dolan hesap silme istekleri ve sahipsiz dosyalar temizlenir. Dosya silme SQL ile değil Storage API'si üzerinden bir Edge Function ile yapılır ve toplu silmede emniyet sınırı vardır.
- **Katman ayrımı.** Saf kurallar (`domain/`) React'ten bağımsızdır; Supabase erişimi `lib/` ve `features/*/` servislerindedir. Depolama sağlayıcısı ya da yenileme yöntemi (polling / realtime) birkaç dosyada değiştirilebilir.
- **Gizli bilgiler repoda yoktur.** Sadece herkese açık (publishable) anahtar istemcide kullanılır; gizli değerler Supabase panelinde tutulur.

### Klasör yapısı

```
src/
  domain/        Saf kurallar ve tipler (React yok)
  state/         Uygulama genelinde paylaşılan durum
  lib/           Supabase bağlantısı ve küçük yardımcılar
  components/    Ortak arayüz parçaları
  features/      Özellik bazlı ekranlar, servisler ve parçalar
                 (auth, profile, library, posts, reviews, messages, moderation, ...)
  styles/        Renkler ve stil dosyaları
supabase/
  migrations/    001–037 SQL dosyaları
  functions/     Edge Function'lar (nick ile giriş, sahipsiz dosya temizliği)
scripts/         Katalog verisini CSV'ye çeviren ve içe aktaran betikler
docs/            Ayrıntılı geliştirme notları
```

### Kurulum

Kendi bilgisayarında çalıştırmak için bir Supabase projesine ihtiyacın var.

1. Bağımlılıkları kur: `npm install`
2. `.env.example` dosyasını `.env.local` adıyla kopyala, Supabase proje adresini ve publishable anahtarı yaz.
3. `supabase/migrations` altındaki dosyaları numara sırasıyla SQL Editor'da çalıştır. `032` dosyasındaki `PROJE_KODU` ve `GIZLI_KOD` yer tutucularını kendi değerlerinle değiştir (bu değerleri repoya yükleme).
4. Katalog verisi repoda yoktur. `scripts/` altındaki betiklerle VNDB ve anime-offline-database kaynaklarından CSV üretip `works` tablosuna aktarabilirsin.
5. Geliştirme sunucusu: `npm run dev`. Kontrol: `npm run build`, `npm run lint`.

Ayrıntılı kurulum ve kural notları için `docs/gelistirme-notlari.md` dosyasına bak.

### Veri kaynakları ve atıflar

- **Visual novel verisi:** [VNDB](https://vndb.org), ODbL v1.0 lisansı.
- **Anime verisi:** [anime-offline-database](https://github.com/manami-project/anime-offline-database), ODbL v1.0 ve DbCL v1.0.
- Kapak görselleri üçüncü tarafların sunucularından yüklenir ve ilgili hak sahiplerine aittir; bu repoda dağıtılmaz.

---

## English

**AniVN** is a list-keeping, rating and social network app for anime and visual novel (VN) fans. Users add titles to their list, rate them out of 10, write reviews, post updates, follow each other and get title and people recommendations based on shared taste.

I built it as an **end-to-end** product exercise during my software engineering studies: UI, database, authorization, moderation and automated maintenance jobs.

> **Status:** A portfolio project. It is currently in a closed trial with a small group of users and is not publicly launched. The legal texts are drafts.

### Features

- **Title catalog:** about 68k visual novels (VNDB) and 35k anime entries; search by title, original title and alternative titles.
- **My list:** 10-star ratings, favorites, dates, and spoiler-blurred reviews.
- **Discover feed:** posts (up to one image, optional title tag) and reviews, filterable by title.
- **Social features:** follows, follower lists, likes, comments, notifications and relationship types (Friend / Confidant).
- **Messaging:** a message-request flow (no replies until accepted), unread counters and chat deletion.
- **Recommendations:** title and people suggestions based on shared favorites, computed on the server.
- **Safety and moderation:** reports, mutual blocking, a moderator panel, timed or permanent write bans and an action log.
- **Account management:** email verification, login with email or nickname, password reset, and account deletion with a 7-day grace period.
- **Age rules:** sign-up with date of birth, and adult content hidden from non-adults at the database level.

### Tech stack

| Layer | Used |
|---|---|
| Frontend | React, TypeScript, Vite |
| Database and auth | Supabase (PostgreSQL, Auth), Row Level Security |
| Server-side logic | PostgreSQL functions and triggers, Supabase Edge Functions (Deno) |
| Scheduled jobs | `pg_cron`, `pg_net` |
| File storage | Supabase Storage |
| Email | Brevo SMTP |
| Data preparation | Python scripts (converting catalog data to CSV) |

### Technical highlights

- **Rules are enforced on the server; the UI only displays them.** Age limits, blocking, bans, message requests and moderator permissions are enforced in the database through Row Level Security policies, triggers and `security definer` functions, so bypassing client checks does not break them.
- **37 re-runnable migrations.** The SQL files in `supabase/migrations` are applied in order, written with `if not exists` / `create or replace`, and each starts with a comment explaining what it does.
- **Notifications are produced by the database, not the app.** Follow, like and comment triggers create them and remove them when the action is undone. Each user keeps the latest 30.
- **Images are resized in the browser.** Profile photos are cropped square and converted to WebP; post images are produced in two sizes (preview and full). Re-encoding strips hidden data such as EXIF. Limits are also enforced on the server (size, type, writing only to your own folder).
- **Automated maintenance.** `pg_cron` cleans up old messages, unanswered message requests, unverified sign-ups, expired deletion requests and orphaned files. File deletion goes through the Storage API in an Edge Function rather than SQL, with a safety cap on bulk deletes.
- **Layered structure.** Pure rules (`domain/`) are independent of React; Supabase access lives in `lib/` and the `features/*/` services. The storage provider or refresh strategy (polling vs. realtime) can be swapped by changing a few files.
- **No secrets in the repo.** Only the public (publishable) key is used in the client; secret values live in the Supabase dashboard.

### Project structure

```
src/
  domain/        Pure rules and types (no React)
  state/         App-wide shared state
  lib/           Supabase client and small helpers
  components/    Shared UI pieces
  features/      Per-feature screens, services and parts
                 (auth, profile, library, posts, reviews, messages, moderation, ...)
  styles/        Colors and stylesheets
supabase/
  migrations/    SQL files 001–037
  functions/     Edge Functions (nickname login, orphan file cleanup)
scripts/         Scripts that convert and import catalog data
docs/            Detailed development notes
```

### Getting started

You need your own Supabase project to run this locally.

1. Install dependencies: `npm install`
2. Copy `.env.example` to `.env.local` and fill in your Supabase project URL and publishable key.
3. Run the files in `supabase/migrations` in numeric order in the SQL Editor. In `032`, replace the `PROJE_KODU` and `GIZLI_KOD` placeholders with your own values (do not commit them).
4. The catalog data is not in this repo. Use the scripts in `scripts/` to build CSVs from VNDB and anime-offline-database and import them into the `works` table.
5. Dev server: `npm run dev`. Checks: `npm run build`, `npm run lint`.

For detailed setup and rule notes (in Turkish), see `docs/gelistirme-notlari.md`.

### Data sources and attribution

- **Visual novel data:** [VNDB](https://vndb.org), licensed under ODbL v1.0.
- **Anime data:** [anime-offline-database](https://github.com/manami-project/anime-offline-database), ODbL v1.0 and DbCL v1.0.
- Cover images are loaded from third-party servers, belong to their respective rights holders, and are not distributed in this repo.
