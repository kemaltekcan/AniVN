// Görsel yüklemelerinin ortak kuralları (profil fotoğrafı ve gönderi görseli).

export const ACCEPTED_SOURCE_TYPES = ["image/jpeg", "image/png", "image/webp"];
export const MAX_SOURCE_FILE_BYTES = 15 * 1024 * 1024; // seçilen orijinal dosya; çok büyükleri hiç açmayız

export function validateImageSourceFile(file: { type: string; size: number }): string | null {
  if (!ACCEPTED_SOURCE_TYPES.includes(file.type)) return "Sadece JPG, PNG ya da WebP görsel seçebilirsin.";
  if (file.size > MAX_SOURCE_FILE_BYTES) return "Bu görsel çok büyük. 15 MB'den küçük bir görsel seç.";
  return null;
}

/** En uzun kenarı maxSide'ı aşmayacak şekilde, oranı koruyarak küçültür. Küçük görseli büyütmez. */
export function scaleToFit(width: number, height: number, maxSide: number): { width: number; height: number } {
  const longestSide = Math.max(width, height);
  if (longestSide <= maxSide) return { width, height };
  const scale = maxSide / longestSide;
  return { width: Math.max(1, Math.round(width * scale)), height: Math.max(1, Math.round(height * scale)) };
}
