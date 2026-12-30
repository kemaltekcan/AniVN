import { describe, expect, it } from "vitest";
import { searchByTitle, showcaseEntries, toggleShowcaseSelection } from "./showcase";
import { testEntry } from "./testEntry";

const ids = (list: { id: string }[]) => list.map((entry) => entry.id);

describe("showcaseEntries", () => {
  it("seçim yoksa ilk eklenen 3 eseri gösterir", () => {
    const entries = ["d", "c", "b", "a"].map((id) => testEntry(id)); // en yeni başta
    expect(ids(showcaseEntries(entries))).toEqual(["a", "b", "c"]);
  });

  it("seçilenleri yuva sırasıyla gösterir", () => {
    const entries = [testEntry("x", { showcaseSlot: 2 }), testEntry("y"), testEntry("z", { showcaseSlot: 1 })];
    expect(ids(showcaseEntries(entries))).toEqual(["z", "x"]);
  });
});

describe("toggleShowcaseSelection", () => {
  it("seçili olanı çıkarır, olmayanı ekler", () => {
    expect(toggleShowcaseSelection(["a", "b"], "a")).toEqual(["b"]);
    expect(toggleShowcaseSelection(["a"], "b")).toEqual(["a", "b"]);
  });

  it("4. eseri eklemez", () => {
    expect(toggleShowcaseSelection(["a", "b", "c"], "d")).toEqual(["a", "b", "c"]);
  });
});

describe("searchByTitle", () => {
  it("büyük/küçük harfe bakmaz", () => {
    expect(ids(searchByTitle([testEntry("Monster")], " mons "))).toEqual(["Monster"]);
  });

  // Bilinen hata adayı: büyük "İ" ile başlayan ad, "i" yazınca bulunmuyor.
  it.todo("\"İstanbul\" adlı eser \"istanbul\" aramasında çıkar");
});
