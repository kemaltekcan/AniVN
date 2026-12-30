import { describe, expect, it } from "vitest";
import { validateSignUp } from "./signUp";
import type { SignUpInput } from "./signUp";

const today = new Date(2026, 11, 27);

// Her şeyi doğru bir kayıt; her testte yalnızca bir alan değiştirilir.
const validInput: SignUpInput = {
  email: "deneme@example.com",
  password: "123456",
  nick: "deneme",
  birthDate: { year: 2000, month: 1, day: 1 },
  gender: "male",
};

function check(changes: Partial<SignUpInput>) {
  return validateSignUp({ ...validInput, ...changes }, today);
}

function bornOn(year: number, month: number, day: number) {
  return check({ birthDate: { year, month, day } });
}

describe("validateSignUp", () => {
  it("doğru bilgileri kabul eder", () => {
    expect(check({})).toBeNull();
  });

  it("12 yaşındaki kayıt olamaz", () => {
    expect(bornOn(2013, 12, 28)).toBe("Kayıt için en az 13 yaşında olmalısın.");
  });

  it("13 yaşını bugün dolduran kayıt olabilir", () => {
    expect(bornOn(2013, 12, 27)).toBeNull();
  });

  it("100 yaşı kabul eder, 101 yaşı reddeder", () => {
    expect(bornOn(1926, 12, 27)).toBeNull();
    expect(bornOn(1925, 12, 27)).not.toBeNull();
  });

  it("kısa şifreyi ve hatalı nick'i reddeder", () => {
    expect(check({ password: "12345" })).not.toBeNull();
    expect(check({ nick: "ab" })).not.toBeNull();
    expect(check({ nick: "Kemal Tekcan" })).not.toBeNull();
  });
});
