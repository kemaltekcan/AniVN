/** "az önce", "5 dk", "3 sa", "2 g" biçiminde geçen süre. */
export function timeAgo(timestamp: number, now: number = Date.now()): string {
  const minutes = Math.max(0, Math.round((now - timestamp) / 60000));
  if (minutes < 1) return "az önce";
  if (minutes < 60) return `${minutes} dk`;
  if (minutes < 1440) return `${Math.floor(minutes / 60)} sa`;
  return `${Math.floor(minutes / 1440)} g`;
}

/** Metnin ilk maxLength karakteri; kesildiyse sonuna "…" ekler. */
export function excerpt(text: string, maxLength: number): string {
  const characters = [...text];
  return characters.length > maxLength ? `${characters.slice(0, maxLength).join("")}…` : text;
}

/** Okunmamış sayısının rozette görünen hâli: 99'dan büyükse "99+". */
export function formatUnreadCount(count: number): string {
  return count > 99 ? "99+" : String(count);
}
