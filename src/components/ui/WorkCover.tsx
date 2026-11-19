import { useState } from "react";

type Props = {
  title: string;
  coverUrl: string | null; // yoksa ya da yüklenemezse renkli yer tutucu gösterilir
};

// Eserin kapağı. Kapak adresi yoksa ya da görsel yüklenemezse eser adından üretilen renkli yer tutucu gösterilir.
export function WorkCover({ title, coverUrl }: Props) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);

  if (coverUrl && coverUrl !== failedUrl) {
    // Görsel başka bir sitenin sunucusundan gelir; hangi sayfadan istendiğini göndermeyiz.
    return <img className="work-cover work-cover--image" src={coverUrl} alt="" loading="lazy" decoding="async" referrerPolicy="no-referrer" onError={() => setFailedUrl(coverUrl)} />;
  }

  const hue = [...title].reduce((sum, char) => sum + char.charCodeAt(0) * 7, 0) % 360;
  return (
    <div className="work-cover" style={{ background: `hsl(${hue} 45% 42%)` }} aria-hidden="true">
      {title.slice(0, 2).toUpperCase()}
    </div>
  );
}
