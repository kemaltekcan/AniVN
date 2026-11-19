import type { PostImage } from "../../domain/types";
import { removePublicImages, uploadPublicImage } from "../../lib/publicImageStorage";
import { failed, succeeded } from "../../lib/serviceResult";
import type { ServiceResult } from "../../lib/serviceResult";
import type { PreparedPostImage } from "./preparePostImage";

const POST_IMAGE_BUCKET = "post-images";

/**
 * İki dosyayı (büyük ve önizleme) kullanıcının kendi klasörüne yükler. Biri yüklenemezse diğeri geri silinir.
 * Her yükleme yeni dosya adları alır; böylece tarayıcı önbelleği sorun çıkarmaz.
 */
export async function uploadPostImage(userId: string, prepared: PreparedPostImage): Promise<ServiceResult<PostImage>> {
  const baseName = `${userId}/${Date.now()}`;
  const fullResult = await uploadPublicImage(POST_IMAGE_BUCKET, `${baseName}.${prepared.full.extension}`, prepared.full);
  if (fullResult.error !== null) return failed(fullResult.error);

  const thumbResult = await uploadPublicImage(POST_IMAGE_BUCKET, `${baseName}-thumb.${prepared.thumb.extension}`, prepared.thumb);
  if (thumbResult.error !== null) {
    await removePublicImages(POST_IMAGE_BUCKET, [fullResult.data]);
    return failed(thumbResult.error);
  }
  return succeeded({ url: fullResult.data, thumbUrl: thumbResult.data });
}

/** Görselin iki dosyasını da siler (yer açmak için). Başarısız olursa sessizce geçilir. */
export function removePostImageFiles(image: PostImage): Promise<void> {
  return removePublicImages(POST_IMAGE_BUCKET, [image.url, image.thumbUrl]);
}
