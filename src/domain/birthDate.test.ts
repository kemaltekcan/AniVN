import { describe, expect, it } from "vitest";
import { calculateAge, isRealDate } from "./birthDate";

// Ay 0'dan başlar: 11 = Aralık.
const today = new Date(2026, 11, 27);

describe("calculateAge", () => {
  it("doğum günü bugünse yaşı doldurmuş sayar", () => {
    expect(calculateAge({ year: 2013, month: 12, day: 27 }, today)).toBe(13);
  });

  it("doğum günü yarınsa bir eksik sayar", () => {
    expect(calculateAge({ year: 2013, month: 12, day: 28 }, today)).toBe(12);
  });

  it("29 Şubat doğumlu, artık olmayan yılda 1 Mart'ta yaş alır", () => {
    const birthDate = { year: 2012, month: 2, day: 29 };
    expect(calculateAge(birthDate, new Date(2026, 1, 28))).toBe(13);
    expect(calculateAge(birthDate, new Date(2026, 2, 1))).toBe(14);
  });
});

describe("isRealDate", () => {
  it("30 Şubat'ı reddeder", () => {
    expect(isRealDate({ year: 2012, month: 2, day: 30 })).toBe(false);
  });

  it("29 Şubat'ı yalnızca artık yılda kabul eder", () => {
    expect(isRealDate({ year: 2012, month: 2, day: 29 })).toBe(true);
    expect(isRealDate({ year: 2013, month: 2, day: 29 })).toBe(false);
  });
});
