import { MAX_REPORT_DETAILS_LENGTH } from "./rules";
import type { ReportReason } from "./types";

export const REPORT_REASONS: { id: ReportReason; label: string }[] = [
  { id: "spam", label: "Spam" },
  { id: "threat", label: "Tehdit" },
  { id: "insult", label: "Hakaret" },
  { id: "inappropriate", label: "Uygunsuz içerik" },
  { id: "other", label: "Diğer" },
];

export function validateReport(reason: ReportReason | null, details: string): string | null {
  if (reason === null) return "Bir sebep seç.";
  if (details.length > MAX_REPORT_DETAILS_LENGTH) return `Açıklama en fazla ${MAX_REPORT_DETAILS_LENGTH} karakter olabilir.`;
  return null;
}
