import { describe, expect, it } from "vitest";
import { parseLoginIdentifier } from "./loginIdentifier";

describe("parseLoginIdentifier", () => {
  it("e-postayı tanır", () => {
    expect(parseLoginIdentifier(" a@example.com ")).toEqual({ kind: "email", email: "a@example.com" });
  });

  it("nick'i küçük harfe çevirir ve baştaki @ işaretini atar", () => {
    expect(parseLoginIdentifier("@Kemal")).toEqual({ kind: "nick", nick: "kemal" });
  });
});
