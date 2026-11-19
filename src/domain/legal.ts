import { DATA_ATTRIBUTIONS } from "./attribution";
import { ADULT_AGE, MINIMUM_AGE } from "./rules";

// Metinler yayına hazırdır; yine de gerçek kullanıcıya açmadan önce bir hukukçuya gösterilmesi önerilir.
// Veri sorumlusu ve iletişim adresi KVKK başvurularının muhatabıdır; değişirse sadece bu iki satır güncellenir.
export const CONTROLLER_NAME = "AniVN";
export const CONTACT_EMAIL = "anivndestek@gmail.com";

export type LegalSection = {
  id: string;
  title: string;
  paragraphs: string[];
};

export const LEGAL_SECTIONS: LegalSection[] = [
  {
    id: "sources",
    title: "Veri kaynakları ve atıflar",
    paragraphs: [
      ...DATA_ATTRIBUTIONS,
      "Eser adları ve bilgileri bu kaynaklardan alınır. Kapak görselleri ilgili hak sahiplerine aittir ve üçüncü tarafların sunucularından yüklenir; AniVN bu görselleri kendi sunucusuna kopyalamaz.",
      `Bir kapak görselinin kaldırılmasını isteyen hak sahipleri ${CONTACT_EMAIL} adresine yazabilir.`,
    ],
  },
  {
    id: "kvkk",
    title: "KVKK aydınlatma metni",
    paragraphs: [
      `Veri sorumlusu: ${CONTROLLER_NAME}. Bize ${CONTACT_EMAIL} adresinden ulaşabilirsin.`,
      "Hangi verilerini işliyoruz? Hesabını oluşturman ve uygulamayı kullanman için gereken bilgileri: e-posta adresin, doğum tarihin, cinsiyetin, nick ve görünen adın, biyografin ve profil fotoğrafın gibi profil bilgilerin; paylaştığın gönderiler, incelemeler, yorumlar, puanlar, eser listen ve mesajların; takip, engelleme, ilişki ve şikayet gibi uygulama içi hareketlerin; bildirimlerin ve uygulamayı en son ne zaman kullandığın. Kurallara aykırı davranışlarda uygulanan moderasyon işlemleri de kaydedilir.",
      "Neden işliyoruz? Hesabını oluşturmak ve güvende tutmak, uygulamayı çalıştırmak, yaş sınırına ve yetişkin içerik kuralına uyulmasını sağlamak, sana eser ve kişi önermek, kullanıcıların birbiriyle etkileşmesini sağlamak, şikayetleri incelemek ve kötüye kullanımı önlemek için.",
      "Hukuki sebep: 6698 sayılı KVKK'nın 5. maddesinin 2. fıkrasına göre; hizmeti sunabilmek (sözleşme), yasal yükümlülükler ve platformu güvende tutmak gibi meşru menfaatler.",
      "Verilerin nerede tutulur, kimlere aktarılır? Verilerin, uygulamanın altyapısını sağlayan Supabase'in Avrupa'daki (Frankfurt) sunucularında tutulur; bu, yurt dışında işlenme anlamına gelir. Kayıt doğrulama ve şifre yenileme gibi e-postaları gönderen Brevo hizmetine e-posta adresin iletilir. Eser kapakları üçüncü tarafların sunucularından yüklenir; bu sunucular IP adresini görebilir.",
      "Ne kadar saklıyoruz? Verilerini hesabın açık olduğu sürece saklarız. Mesajlar, cevaplanmayan mesaj istekleri, e-postası doğrulanmayan kayıtlar, çözülen şikayetler ve eski bildirimler gibi bazı veriler belirli süreler sonunda otomatik silinir. Hesabını istediğin zaman bu ekranın en üstündeki “Hesabı kalıcı olarak sil” düğmesiyle silebilirsin: kısa bir bekleme süresinden sonra hesabın ve içeriklerin kalıcı olarak silinir, bu süre içinde tekrar giriş yaparsan silme iptal olur.",
      `Haklarının neler? KVKK'nın 11. maddesi gereği verilerinin işlenip işlenmediğini öğrenme, bilgi isteme, düzeltme, silme ve itiraz etme gibi haklara sahipsin. Başvurularını ${CONTACT_EMAIL} adresine yazabilirsin; en geç 30 gün içinde yanıt veririz.`,
    ],
  },
  {
    id: "privacy",
    title: "Gizlilik ve kullanım bilgileri",
    paragraphs: [
      `Yaş: AniVN'i kullanmak için en az ${MINIMUM_AGE} yaşında olmalısın. Doğum tarihi ve cinsiyet kayıtta kendi beyanınla alınır, ayrıca doğrulanmaz. Doğum tarihin başkalarına gösterilmez; cinsiyetin diğer kullanıcılara görünür ve sonradan değiştirilemez. +18 işaretli eserler ve kişi önerileri, beyanına göre ${ADULT_AGE} yaşını doldurmuş kullanıcılar içindir.`,
      "Hesap güvenliği: Şifren okunabilir şekilde saklanmaz. Unutursan giriş ekranındaki “Şifremi unuttum” ile ya da Menü'deki “Şifreyi değiştir” ile e-postana gelen bağlantıdan yenileyebilirsin.",
      "Herkese açık içerik: Gönderilerin, incelemelerin, yorumların ve profil bilgilerin diğer kullanıcılar tarafından görülebilir. Paylaştığın içeriklerden sen sorumlusun.",
      "Mesajlar: Mesajların uçtan uca şifreli değildir. Şikayet edilen sohbetler güvenlik amacıyla incelenebilir.",
      "Şikayet ve moderasyon: Gönderi, inceleme, yorum, mesaj ve kullanıcıları şikayet edebilirsin. Moderatörler kurallara aykırı içerikleri silebilir ve gerekirse kullanıcıya süreli ya da kalıcı yazma yasağı koyabilir. Yazma yasağında uygulamayı okumaya, puan vermeye ve beğenmeye devam edersin ama yazı yazamazsın. Yasağın sebebi sana gösterilir.",
      "Linkler: Gönderi, inceleme, yorum, mesaj ve profil bilgilerinde link paylaşılamaz.",
      "Engelleme: Engellediğin kişiyle birbirinizin içeriklerini görmezsiniz.",
      "Güncellemeler: Bu metinler zaman zaman güncellenebilir. Güncel hali her zaman bu ekranda yer alır.",
    ],
  },
];
