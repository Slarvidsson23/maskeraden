// Gemensamma svar och fel för spelserverns Edge Functions.
// Fel följer application/problem+json med en egen kod. "Finns inte" och "saknar behörighet"
// ger samma svar, så att ingenting läcker.

export const corsHeaders: Record<string, string> = {
  "Access-Control-Allow-Origin": Deno.env.get("ALLOWED_ORIGIN") ?? "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-character-id, idempotency-key",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  // Så att webbläsaren visar Server-Timing för spelets egen sida: var tiden går i ett långsamt val.
  "Timing-Allow-Origin": Deno.env.get("ALLOWED_ORIGIN") ?? "*",
};

export type ErrorCode =
  | "BAD_REQUEST"
  | "UNAUTHENTICATED"
  | "NOT_FOUND"
  | "NOT_IMPLEMENTED"
  | "IDEMPOTENCY_KEY_REQUIRED"
  | "DENIED"
  | "CONFLICT"
  | "INTERNAL";

const STATUS: Record<ErrorCode, number> = {
  BAD_REQUEST: 400,
  UNAUTHENTICATED: 401,
  NOT_FOUND: 404,
  NOT_IMPLEMENTED: 501,
  IDEMPOTENCY_KEY_REQUIRED: 428,
  DENIED: 422,
  CONFLICT: 409,
  INTERNAL: 500,
};

export function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json; charset=utf-8" },
  });
}

export function problem(code: ErrorCode, detail: string, extra: Record<string, unknown> = {}): Response {
  return new Response(JSON.stringify({ type: `about:blank#${code}`, code, detail, ...extra }), {
    status: STATUS[code],
    headers: { ...corsHeaders, "Content-Type": "application/problem+json; charset=utf-8" },
  });
}

export const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function readJson(req: Request): Promise<Record<string, unknown> | null> {
  try {
    const b = await req.json();
    return typeof b === "object" && b !== null ? (b as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

/** Vägen efter funktionens namn, till exempel "/join" för /functions/v1/scenes/join. */
export function subpath(req: Request, fn: string): string {
  const p = new URL(req.url).pathname;
  const i = p.indexOf(`/${fn}`);
  return (i >= 0 ? p.slice(i + fn.length + 1) : p) || "/";
}
