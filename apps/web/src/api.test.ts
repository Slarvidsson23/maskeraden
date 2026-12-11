import type { SupabaseClient } from "@supabase/supabase-js";
import { afterEach, describe, expect, it, vi } from "vitest";
import { callFn } from "./lib/api.ts";

const client = {
  auth: { getSession: async () => ({ data: { session: null } }) },
} as unknown as SupabaseClient;
const reply = (status: number, body: unknown) => new Response(JSON.stringify(body), { status });
const edge500 = () =>
  reply(500, { code: "Internal Server Error", message: "Request failed due to an internal server error" });

afterEach(() => vi.unstubAllGlobals());

describe("callFn och Edge-miljöns egna fel", () => {
  it("ett 500 utan spelserverns detail blir UNAVAILABLE", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => edge500()),
    );
    const r = await callFn(client, "stories/journal", {});
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error.code).toBe("UNAVAILABLE");
  });

  it("med retry görs anropet en gång till, och det andra svaret gäller", async () => {
    const fetch = vi
      .fn()
      .mockResolvedValueOnce(edge500())
      .mockResolvedValueOnce(reply(200, { entries: [] }));
    vi.stubGlobal("fetch", fetch);
    const r = await callFn(client, "stories/journal", {}, { retry: true });
    expect(fetch).toHaveBeenCalledTimes(2);
    expect(r).toEqual({ ok: true, data: { entries: [] } });
  });

  it("spelserverns egna fel görs aldrig om", async () => {
    const fetch = vi.fn(async () => reply(500, { code: "INTERNAL", detail: "Något gick fel." }));
    vi.stubGlobal("fetch", fetch);
    const r = await callFn(client, "stories/journal", {}, { retry: true });
    expect(fetch).toHaveBeenCalledTimes(1);
    if (!r.ok) expect(r.error.code).toBe("INTERNAL");
  });
});
