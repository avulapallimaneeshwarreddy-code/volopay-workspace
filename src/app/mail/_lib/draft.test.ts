import { describe, expect, it } from "vitest";
import { fillPlaceholders, nameFromEmail } from "./draft";

describe("sign-off", () => {
  it("derives a name from the work email", () => {
    expect(nameFromEmail("maneeshwar.r@volopay.co")).toBe("Maneeshwar R");
    expect(nameFromEmail("jane_doe2@volopay.co")).toBe("Jane Doe");
  });
  it("fills placeholders and drops other bracketed fields", () => {
    expect(fillPlaceholders("Best regards,\n[Your Name]\n[Your Title]", "Jane Doe")).toBe("Best regards,\nJane Doe\n");
    expect(fillPlaceholders("Thanks, {{name}}", "Jane")).toBe("Thanks, Jane");
  });
});
