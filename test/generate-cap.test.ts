import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { makeFakeSupabase, SUPABASE_ENV, userClaims } from "./fake-supabase";

const fake = makeFakeSupabase();
vi.mock("@supabase/ssr", async (orig) => ({ ...(await orig<typeof import("@supabase/ssr")>()), createServerClient: fake.createServerClient }));

// A fake Claude: never reaches the network, answers with a one-section email.
const anthropicCtor = vi.fn();
const create = vi.fn(async () => ({
  stop_reason: "end_turn",
  content: [{ type: "text", text: '```json\n{"theme":{},"sections":[{"type":"hero","id":"s1","headline":"Hi"}]}\n```' }],
}));
vi.mock("@anthropic-ai/sdk", () => {
  class APIError extends Error {}
  return {
    default: class {
      static APIError = APIError;
      static AuthenticationError = class extends APIError {};
      static RateLimitError = class extends APIError {};
      beta = { messages: { create } };
      constructor(...args: unknown[]) {
        anthropicCtor(...args);
      }
    },
  };
});

const { POST } = await import("@/app/api/generate/route");
const { SESSION_COOKIE, signSession } = await import("@/lib/auth/session");

const USER = "11111111-1111-1111-1111-111111111111";
const body = { mode: "generate", brand: {}, input: { prompt: "A launch email", emailType: null, audience: null, tone: null, content: null } };
const post = (b: unknown = body, headers: Record<string, string> = { cookie: "sb-test-auth-token=x" }) =>
  new Request("http://localhost:3000/api/generate", { method: "POST", headers: { "content-type": "application/json", ...headers }, body: JSON.stringify(b) });

beforeEach(() => {
  vi.clearAllMocks();
  for (const t of Object.keys(fake.db.tables)) fake.db.tables[t] = [];
  fake.db.state.missing.clear();
  fake.db.state.failNext.clear();
  fake.db.state.uid = USER;
  vi.stubEnv("ANTHROPIC_API_KEY", "sk-test-not-used");
  vi.stubEnv("AUTH_SECRET", "test-secret");
  Object.entries(SUPABASE_ENV).forEach(([k, v]) => vi.stubEnv(k, v));
  fake.auth.getClaims.mockImplementation(async () => ({ data: { claims: userClaims({ sub: USER }) }, error: null }));
  vi.spyOn(console, "warn").mockImplementation(() => {});
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe("POST /api/generate with the daily cap", () => {
  it("under the cap: runs as before and counts one run", async () => {
    const res = await POST(post());
    expect(res.status).toBe(200);
    expect((await res.json()).doc.sections).toHaveLength(1);
    expect(create).toHaveBeenCalledTimes(1);
    expect(fake.db.tables.ai_usage[0]).toMatchObject({ user_id: USER, runs: 1 });
  });

  it("at the cap: 429 and Claude is never called", async () => {
    for (let i = 0; i < 15; i++) expect((await POST(post())).status).toBe(200);
    vi.clearAllMocks();
    const res = await POST(post());
    expect(res.status).toBe(429);
    expect(await res.json()).toMatchObject({ runs: 15, cap: 15 });
    expect(anthropicCtor).not.toHaveBeenCalled();
    expect(create).not.toHaveBeenCalled();
  });

  it("an invalid request doesn't use a run", async () => {
    expect((await POST(post({ mode: "generate" }))).status).toBe(400);
    expect(fake.db.tables.ai_usage).toEqual([]);
  });

  it("anonymous callers still get 401 first, nothing counted", async () => {
    fake.auth.getClaims.mockImplementation(async () => ({ data: null, error: null }));
    expect((await POST(post(body, {}))).status).toBe(401);
    expect(fake.db.tables.ai_usage).toEqual([]);
  });

  it("migrations not applied: generates without a cap", async () => {
    fake.db.state.missing.add("consume_ai_run");
    expect((await POST(post())).status).toBe(200);
  });

  it("database down: 503 and Claude is never called", async () => {
    fake.db.state.failNext.set("consume_ai_run", { code: "57014", message: "timeout" });
    expect((await POST(post())).status).toBe(503);
    expect(create).not.toHaveBeenCalled();
  });

  it("preview mode (no Supabase): unchanged, no cap", async () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "");
    const token = await signSession({ sub: "preview", email: null, name: null, picture: null, preview: true });
    for (let i = 0; i < 16; i++) expect((await POST(post(body, { cookie: `${SESSION_COOKIE}=${token}` }))).status).toBe(200);
    expect(fake.db.tables.ai_usage).toEqual([]);
  });
});
