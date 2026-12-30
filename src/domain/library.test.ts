import { describe, expect, it } from "vitest";
import { favoriteEntries, toSearchTerm, validateNewEntry } from "./library";
import { testEntry } from "./testEntry";
import type { NewEntryInput } from "./types";

// En yeni eklenen başta.
const entries = [
  testEntry("yeni", { stars: 6 }),
  testEntry("orta", { stars: 9 }),
  testEntry("eski", { stars: 7, pinned: true }),
  testEntry("vn", { type: "visual_novel" }),
];

const ids = (list: { id: string }[]) => list.map((entry) => entry.id);

describe("favoriteEntries", () => {
  it.each([
    ["default", ["eski", "orta", "yeni"]],
    ["starsDesc", ["orta", "eski", "yeni"]],
    ["starsAsc", ["yeni", "eski", "orta"]],
    ["newest", ["yeni", "orta", "eski"]],
    ["oldest", ["eski", "orta", "yeni"]],
  ] as const)("%s sıralaması", (sort, expected) => {
    expect(ids(favoriteEntries(entries, "anime", sort))).toEqual(expected);
  });

  it("asıl listenin sırasını değiştirmez", () => {
    favoriteEntries(entries, "anime", "oldest");
    expect(ids(entries)).toEqual(["yeni", "orta", "eski", "vn"]);
  });
});

describe("validateNewEntry", () => {
  const validInput = { stars: 8, review: "", startedOn: "", finishedOn: "" } as NewEntryInput;
  const check = (changes: Partial<NewEntryInput>) => validateNewEntry({ ...validInput, ...changes });

  it("puanlı kaydı kabul eder, puansızı reddeder", () => {
    expect(check({})).toBeNull();
    expect(check({ stars: 0 })).not.toBeNull();
  });

  it("incelemede 1500 karakter sınırı", () => {
    expect(check({ review: "a".repeat(1500) })).toBeNull();
    expect(check({ review: "a".repeat(1501) })).not.toBeNull();
  });

  it("bitiş tarihi başlangıçtan önce olamaz", () => {
    expect(check({ startedOn: "2026-05-02", finishedOn: "2026-05-01" })).not.toBeNull();
  });
});

describe("toSearchTerm", () => {
  it("sorguyu bozabilecek karakterleri temizler", () => {
    expect(toSearchTerm('  %fate_(stay)*, "night"  ')).toBe("fate stay night");
  });
});
