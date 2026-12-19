import { afterEach, describe, expect, it, vi } from "vitest";
import { writeFromScreens } from "./screens";

afterEach(() => vi.unstubAllGlobals());

function mockGroq(content: string) {
  vi.stubGlobal(
    "fetch",
    vi.fn(
      async () =>
        new Response(JSON.stringify({ choices: [{ message: { content }, finish_reason: "stop" }] }), { status: 200 }),
    ),
  );
  vi.stubEnv("GROQ_API_KEY", "test");
}

describe("writeFromScreens", () => {
  it("returns both messages and fills placeholders", async () => {
    mockGroq(
      JSON.stringify({
        personName: "Ann",
        theirReply: "Sure, tell me more",
        initial: "Hi Ann\nBest regards,\n[Your Name]",
        followUp: "Thanks Ann\nBest regards,\n[Your Name]",
      }),
    );
    const r = await writeFromScreens(["data:image/png;base64,AAA"], "Jane Doe");
    expect(r?.initial).toContain("Jane Doe");
    expect(r?.followUp).not.toContain("[");
    expect(r?.theirReply).toBe("Sure, tell me more");
  });
  it("returns null on junk", async () => {
    mockGroq("not json");
    expect(await writeFromScreens(["data:image/png;base64,AAA"], "Jane")).toBeNull();
  });
});
