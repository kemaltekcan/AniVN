/** Sunucu işleminin sonucu: ya veri var, ya da kullanıcıya gösterilecek Türkçe hata mesajı. */
export type ServiceResult<Data> =
  | { data: Data; error: null }
  | { data: null; error: string };

export function succeeded<Data>(data: Data): ServiceResult<Data> {
  return { data, error: null };
}

export function failed(errorMessage: string): ServiceResult<never> {
  return { data: null, error: errorMessage };
}
