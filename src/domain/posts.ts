import { containsLink } from "./rules";

export function validateNewPost(text: string): string | null {
  if (text === "") return "Bir şey yaz.";
  if (containsLink(text)) return "Gönderilerde link paylaşılamaz.";
  return null;
}
