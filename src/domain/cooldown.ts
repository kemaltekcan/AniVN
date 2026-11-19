/** Son e-postanın gönderildiği zamandan (ms) bugüne göre kalan bekleme süresi, dakika olarak yukarı yuvarlanır. Beklemiyorsa 0. */
export function remainingCooldownMinutes(lastSentAt: number | null, now: number, cooldownMinutes: number): number {
  if (lastSentAt === null) return 0;
  const remainingMs = lastSentAt + cooldownMinutes * 60 * 1000 - now;
  if (remainingMs <= 0) return 0;
  // Saat geri alınırsa (lastSentAt gelecekte kalırsa) bekleme en fazla cooldownMinutes sayılır
  return Math.min(cooldownMinutes, Math.ceil(remainingMs / 60000));
}
