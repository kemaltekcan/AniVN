import { readStartupLink } from "../../domain/passwordReset";

// Supabase istemcisi açılışta adres çubuğundaki bağlantı bilgilerini okuyup siler. O silinmeden okunsun diye
// bu değer modül yüklenirken bir kez alınır; bu dosya hiçbir yerde sonradan yeniden hesaplanmamalı.
export const startupLink = readStartupLink(window.location.hash);
