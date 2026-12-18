import { describe, expect, it } from "vitest";
import { directPassword, isWorkEmail } from "./direct";

describe("direct login", () => {
  it("accepts only volopay.co addresses", () => {
    expect(isWorkEmail(" A.B@Volopay.co ")).toBe(true);
    for (const e of ["a@gmail.com", "a@volopay.co.evil.com", "a@evil.com?@volopay.co", "@volopay.co", "a b@volopay.co"])
      expect(isWorkEmail(e)).toBe(false);
  });
  it("derives a stable, secret-dependent password", () => {
    expect(directPassword("A@volopay.co", "s")).toBe(directPassword("a@volopay.co", "s"));
    expect(directPassword("a@volopay.co", "s")).not.toBe(directPassword("a@volopay.co", "t"));
  });
});
