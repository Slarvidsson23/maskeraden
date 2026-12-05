import type { SupabaseClient } from "@supabase/supabase-js";

export interface ApiError {
  code: string;
  detail: string;
  field?: string;
  reason?: string;
  issues?: { field: string; message: string }[];
}

export type ApiResult<T> = { ok: true; data: T } | { ok: false; error: ApiError };

/**
 * Anropar spelserverns Edge Functions. All skrivning går den här vägen.
 * `characterId` skickas som X-Character-Id; `idempotent` ger en ny Idempotency-Key per anrop.
 */
export async function callFn<T>(
  client: SupabaseClient,
  path: string,
  body: unknown,
  opts: { characterId?: string; idempotencyKey?: string } = {},
): Promise<ApiResult<T>> {
  const { data } = await client.auth.getSession();
  const token = data.session?.access_token;
  const base = import.meta.env.VITE_SUPABASE_URL as string;
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    apikey: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string,
  };
  if (token) headers.Authorization = `Bearer ${token}`;
  if (opts.characterId) headers["X-Character-Id"] = opts.characterId;
  if (opts.idempotencyKey) headers["Idempotency-Key"] = opts.idempotencyKey;
  try {
    const res = await fetch(`${base}/functions/v1/${path}`, {
      method: "POST",
      headers,
      body: JSON.stringify(body),
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok)
      return {
        ok: false,
        error: { code: json.code ?? "INTERNAL", detail: json.detail ?? "Något gick fel.", ...json },
      };
    return { ok: true, data: json as T };
  } catch {
    return { ok: false, error: { code: "NETWORK", detail: "Ingen kontakt med servern. Försök igen." } };
  }
}
