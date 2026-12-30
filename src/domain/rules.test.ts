import { describe, expect, it } from "vitest";
import { containsLink } from "./rules";

describe("containsLink", () => {
  it("link biçimlerini yakalar", () => {
    expect(containsLink("bak: site.com")).toBe(true);
    expect(containsLink("www.ornek")).toBe(true);
    expect(containsLink("HTTPS://ornek")).toBe(true);
  });

  it("normal cümleyi link saymaz", () => {
    expect(containsLink("Harika bir final. Puanım 9.5")).toBe(false);
  });
});
