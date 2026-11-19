import { AVATAR_QUALITIES, AVATAR_SIZE, MAX_AVATAR_FILE_BYTES, centerSquareCrop } from "../../domain/avatarImage";
import { validateImageSourceFile } from "../../domain/image";
import { decodeImageFile, encodeUnderLimit, renderToCanvas } from "../../lib/encodeImage";
import type { EncodedImage } from "../../lib/encodeImage";
import { failed, succeeded } from "../../lib/serviceResult";
import type { ServiceResult } from "../../lib/serviceResult";

/**
 * Seçilen görseli ortadan kare kırpar, en fazla 320x320'ye küçültür ve dosya sınırına (100 KB) sığana kadar
 * sıkıştırır. Yeniden kodlandığı için fotoğraftaki konum gibi gizli bilgiler (EXIF) de silinir.
 */
export async function prepareAvatar(file: File): Promise<ServiceResult<EncodedImage>> {
  const validationError = validateImageSourceFile(file);
  if (validationError) return failed(validationError);

  const decoded = await decodeImageFile(file);
  if (decoded.error !== null) return failed(decoded.error);
  const bitmap = decoded.data;

  const crop = centerSquareCrop(bitmap.width, bitmap.height);
  const outputSize = Math.min(AVATAR_SIZE, crop.side);
  const canvas = renderToCanvas(bitmap, { x: crop.x, y: crop.y, width: crop.side, height: crop.side }, outputSize, outputSize);
  bitmap.close();
  if (!canvas) return failed("Görsel işlenemedi.");

  const encoded = await encodeUnderLimit(canvas, MAX_AVATAR_FILE_BYTES, AVATAR_QUALITIES);
  return encoded ? succeeded(encoded) : failed("Görsel yeterince küçültülemedi. Daha sade bir görsel dene.");
}
