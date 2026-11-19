import type { EncodedImage } from "../../lib/encodeImage";
import { removePublicImages, uploadPublicImage } from "../../lib/publicImageStorage";
import type { ServiceResult } from "../../lib/serviceResult";

const AVATAR_BUCKET = "avatars";

/**
 * Fotoğrafı kullanıcının kendi klasörüne yükler ve herkese açık bağlantısını döndürür.
 * Her yükleme yeni bir dosya adı alır; böylece tarayıcılar eski fotoğrafı önbellekte tutsa bile yenisi hemen görünür.
 */
export function uploadAvatar(userId: string, image: EncodedImage): Promise<ServiceResult<string>> {
  return uploadPublicImage(AVATAR_BUCKET, `${userId}/${Date.now()}.${image.extension}`, image);
}

/** Bağlantı bizim depomuzdaki bir fotoğrafsa dosyasını siler (yer açmak için); başka bir adresse dokunmaz. */
export function removeAvatarFile(url: string): Promise<void> {
  return removePublicImages(AVATAR_BUCKET, [url]);
}
