/** Giriş kutusuna yazılan metin: e-posta mı nick mi? Nick'te "@" olamaz, ayrım buna göre yapılır. */
export type LoginIdentifier =
  | { kind: "email"; email: string }
  | { kind: "nick"; nick: string };

export function parseLoginIdentifier(rawText: string): LoginIdentifier {
  const text = rawText.trim();
  // "@kullanici" biçiminde yazanlar için baştaki @ atılır
  const withoutLeadingAt = text.startsWith("@") ? text.slice(1) : text;
  if (withoutLeadingAt.includes("@")) return { kind: "email", email: text };
  return { kind: "nick", nick: withoutLeadingAt.toLowerCase() };
}
