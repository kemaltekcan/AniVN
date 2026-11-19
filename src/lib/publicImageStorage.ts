import { supabase } from "./supabaseClient";
import { failed, succeeded } from "./serviceResult";
import type { ServiceResult } from "./serviceResult";
import type { EncodedImage } from "./encodeImage";

const ONE_YEAR_IN_SECONDS = "31536000";

/** Görseli herkese açık depoya yükler ve herkese açık bağlantısını döndürür. */
export async function uploadPublicImage(bucket: string, path: string, image: EncodedImage): Promise<ServiceResult<string>> {
  const { error } = await supabase.storage.from(bucket).upload(path, image.blob, { contentType: image.contentType, cacheControl: ONE_YEAR_IN_SECONDS });
  if (error) return failed("Görsel yüklenemedi. Tekrar dene.");
  return succeeded(supabase.storage.from(bucket).getPublicUrl(path).data.publicUrl);
}

/** Bağlantı bu depodaysa dosyanın depodaki yolunu, değilse null döndürür. */
function pathInBucket(bucket: string, url: string): string | null {
  const bucketUrlPrefix = supabase.storage.from(bucket).getPublicUrl("").data.publicUrl;
  if (!url.startsWith(bucketUrlPrefix) || url.length === bucketUrlPrefix.length) return null;
  return decodeURIComponent(url.slice(bucketUrlPrefix.length));
}

/**
 * Bağlantıları bu depodaki dosyalarsa siler (yer açmak için); başka bir adrese dokunmaz.
 * Temizlik işlemi olduğu için başarısız olursa sessizce geçilir: en kötü ihtimalle küçük bir dosya artık kalır.
 */
export async function removePublicImages(bucket: string, urls: string[]): Promise<void> {
  const paths = urls.map((url) => pathInBucket(bucket, url)).filter((path): path is string => path !== null);
  if (paths.length > 0) await supabase.storage.from(bucket).remove(paths);
}
