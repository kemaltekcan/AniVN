import { validateImageSourceFile, scaleToFit } from "../../domain/image";
import { POST_IMAGE_MAX_BYTES, POST_IMAGE_MAX_SIDE, POST_IMAGE_QUALITIES, POST_THUMB_MAX_BYTES, POST_THUMB_MAX_SIDE } from "../../domain/postImage";
import { decodeImageFile, encodeUnderLimit, renderToCanvas } from "../../lib/encodeImage";
import type { EncodedImage } from "../../lib/encodeImage";
import { failed, succeeded } from "../../lib/serviceResult";
import type { ServiceResult } from "../../lib/serviceResult";

/** Yüklemeye hazır gönderi görseli: büyük dosya ve akışta gösterilecek küçük önizleme. */
export type PreparedPostImage = {
  full: EncodedImage;
  thumb: EncodedImage;
};

/**
 * Seçilen görselden iki dosya üretir: büyük olan (en uzun kenar 1024 piksel, en fazla 100 KB) ve akış için
 * küçük önizleme (400 piksel, en fazla 25 KB). Oran korunur, görsel kırpılmaz. Konum gibi gizli bilgiler (EXIF) silinir.
 */
export async function preparePostImage(file: File): Promise<ServiceResult<PreparedPostImage>> {
  const validationError = validateImageSourceFile(file);
  if (validationError) return failed(validationError);

  const decoded = await decodeImageFile(file);
  if (decoded.error !== null) return failed(decoded.error);
  const bitmap = decoded.data;

  const whole = { x: 0, y: 0, width: bitmap.width, height: bitmap.height };
  const fullSize = scaleToFit(bitmap.width, bitmap.height, POST_IMAGE_MAX_SIDE);
  const thumbSize = scaleToFit(bitmap.width, bitmap.height, POST_THUMB_MAX_SIDE);
  const fullCanvas = renderToCanvas(bitmap, whole, fullSize.width, fullSize.height);
  const thumbCanvas = renderToCanvas(bitmap, whole, thumbSize.width, thumbSize.height);
  bitmap.close();
  if (!fullCanvas || !thumbCanvas) return failed("Görsel işlenemedi.");

  const full = await encodeUnderLimit(fullCanvas, POST_IMAGE_MAX_BYTES, POST_IMAGE_QUALITIES);
  const thumb = await encodeUnderLimit(thumbCanvas, POST_THUMB_MAX_BYTES, POST_IMAGE_QUALITIES);
  if (!full || !thumb) return failed("Görsel yeterince küçültülemedi. Daha sade bir görsel dene.");
  return succeeded({ full, thumb });
}
