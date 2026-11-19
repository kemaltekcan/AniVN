# AniVN – React

## Kurulum
```
npm create vite@latest anivn-react -- --template react-ts   (ilk kez)
cd anivn-react
npm install
npm install @supabase/supabase-js
```
1. `src` klasörünün içindeki `App.css`, `index.css` ve `assets` klasörünü sil (`vite-env.d.ts` kalsın).
2. Bu paketteki `src` içeriğini projenin `src` klasörüne kopyala (üzerine yaz).
3. `.env.example` dosyasını proje köküne `.env.local` adıyla kopyala ve değerleri doldur.
4. `npm run dev` (`.env.local` değişince sunucuyu yeniden başlat).

## Supabase tarafı
- `supabase/migrations/` altındaki `001` - `008` dosyaları sırayla SQL Editor'da çalıştırılmış olmalı.
- `002_works.sql` tablosuna VNDB verisi `scripts/vndb_to_csv.py` ile üretilen CSV'den yüklenir (kaynak: VNDB, ODbL lisansı; uygulamada atıf gösterilmelidir).
- Authentication → URL Configuration: Site URL `http://localhost:5173`.
- Geliştirirken e-posta doğrulamasını kapatmak denemeyi hızlandırır; yayından önce aç.

## Veri nerede?
- Veritabanında: hesap, nick, kullanıcı adı, biyografi, profil görseli bağlantısı, eser kataloğu (VN), listem (puan, öne çıkarma, inceleme, tarihler), inceleme beğeni ve yorumları.
- Veritabanında: gönderiler (şimdilik sadece metin) ve gönderi beğeni/yorumları. Tarayıcıda artık veri tutulmuyor.
- Gönderiler, listeler ve incelemeler giriş yapan herkese açık (gizli profil seçeneği ileride). 18 yaş altına, tüm sürümleri +18 olan eserler görünmez.
- Takip (`follows`): anında takip, takip/takipçi listeleri ve başkalarının profil sayfaları var. Kullanıcılar Keşfet'teki arama kutusundan nick ile bulunur.

## Mesajlaşma
- İlk mesaj bir mesaj isteğidir; karşı taraf kabul edene kadar iki taraf da yeni mesaj yazamaz. Mesaj en fazla 500 karakter, link yasak.
- Sohbeti silmek sadece silenin tarafındadır. Mesaj isteğini reddetmek de aynı işlemdir (istek senin tarafında silinir).
- Şimdilik herkes herkese mesaj isteği gönderebilir. Yaş grubu ya da engelleme kuralı eklenecekse sadece `008_mesajlasma.sql` içindeki `can_send_message_request()` fonksiyonu değişir.
- Mesajlar anlık değil, kısa aralıkla yenilenir: açık sohbet 10 sn, mesaj kutusu 15 sn, alt menüdeki okunmamış rozeti 30 sn. Sekme arka plandayken yenilenmez. Anlık (realtime) mesajlaşmaya geçilirse sadece `features/messages/use*.ts` dosyaları ve `lib/usePolling.ts` değişir.
- Şikayet ve engelleme (7. yama) gelene kadar uygulamayı gerçek kullanıcılara açma.

## Klasörler
- `domain/` Saf kurallar ve tipler (React yok)
- `state/` Uygulama genelinde paylaşılan durum (profil)
- `lib/` Supabase bağlantısı ve küçük yardımcılar
- `components/` Ortak parçalar
- `features/<özellik>/` Bir özelliğe ait ekranlar, servisler ve parçalar (auth, profile, library, posts, reviews, reactions, feed…)
- `styles/` Renkler ve stil dosyaları
