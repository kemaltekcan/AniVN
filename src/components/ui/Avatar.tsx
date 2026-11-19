import { useState } from "react";

type Props = {
  avatarUrl: string;
  fallbackLetter: string;
  className?: string;
};

// Bağlantıdaki görsel açılmazsa harf gösterilir. no-referrer: görseli barındıran siteye bizim adresimiz gönderilmez.
export function Avatar({ avatarUrl, fallbackLetter, className = "" }: Props) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const showImage = avatarUrl !== "" && avatarUrl !== failedUrl;

  return (
    <div className={`avatar ${className}`} aria-hidden="true">
      {showImage ? <img src={avatarUrl} alt="" referrerPolicy="no-referrer" onError={() => setFailedUrl(avatarUrl)} /> : fallbackLetter}
    </div>
  );
}
