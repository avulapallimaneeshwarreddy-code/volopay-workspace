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
  it("returns a reply for the stage and fills placeholders", async () => {
    mockGroq(
      JSON.stringify({
        personName: "Ann",
        stage: "Interested",
        theirReply: "Sure, tell me more",
        reply: "Great Ann\nBest regards,\n[Your Name]",
      }),
    );
    const r = await writeFromScreens(["data:image/png;base64,AAA"], "Jane Doe", "my template");
    expect(r?.reply).toContain("Jane Doe");
    expect(r?.reply).not.toContain("[");
    expect(r?.stage).toBe("Interested");
  });
  it("sends the chosen template to the model", async () => {
    mockGroq(JSON.stringify({ reply: "Hi" }));
    await writeFromScreens(["data:image/png;base64,AAA"], "Jane", "ALWAYS RHYME");
    const body = JSON.parse(
      (fetch as unknown as { mock: { calls: [string, RequestInit][] } }).mock.calls[0][1].body as string,
    );
    expect(JSON.stringify(body.messages[0])).toContain("ALWAYS RHYME");
  });
  it("returns null on junk", async () => {
    mockGroq("not json");
    expect(await writeFromScreens(["data:image/png;base64,AAA"], "Jane")).toBeNull();
  });
});
