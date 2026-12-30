import { describe, expect, it } from "vitest";
import { excerpt, formatTimestamp, formatUnreadCount } from "./format";

const DAY = 24 * 60 * 60 * 1000;
const now = new Date(2026, 11, 27, 12).getTime();

describe("formatTimestamp", () => {
  it("7 günden yeniyse geçen süreyi yazar", () => {
    expect(formatTimestamp(now - 6 * DAY, now)).toBe("6 g");
  });

  it("7 gün dolunca tarihi yazar", () => {
    expect(formatTimestamp(now - 7 * DAY, now)).toBe("20 Ara 2026");
  });
});

describe("excerpt ve formatUnreadCount", () => {
  it("yalnızca uzun metni keser", () => {
    expect(excerpt("merhaba", 7)).toBe("merhaba");
    expect(excerpt("merhaba", 3)).toBe("mer…");
  });

  it("99'dan büyük sayıyı 99+ yazar", () => {
    expect(formatUnreadCount(99)).toBe("99");
    expect(formatUnreadCount(100)).toBe("99+");
  });
});
