// Gemensamma svar och fel för spelserverns Edge Functions.
// Fel följer application/problem+json med en egen kod. "Finns inte" och "saknar behörighet"
// ger samma svar, så att ingenting läcker.

export const corsHeaders: Record<string, string> = {
  "Access-Control-Allow-Origin": Deno.env.get("ALLOWED_ORIGIN") ?? "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-character-id, idempotency-key",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
};

export type ErrorCode =
  | "BAD_REQUEST"
  | "UNAUTHENTICATED"
  | "NOT_FOUND"
  | "NOT_IMPLEMENTED"
  | "IDEMPOTENCY_KEY_REQUIRED"
  | "DENIED"
  | "INTERNAL";

const STATUS: Record<ErrorCode, number> = {
  BAD_REQUEST: 400,
  UNAUTHENTICATED: 401,
  NOT_FOUND: 404,
  NOT_IMPLEMENTED: 501,
  IDEMPOTENCY_KEY_REQUIRED: 428,
  DENIED: 422,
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
