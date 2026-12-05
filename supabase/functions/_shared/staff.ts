// Spelledning: behörigheten kommer från plattformens roller, aldrig från ämbeten i fiktionen.
import type { SupabaseClient } from "npm:@supabase/supabase-js@2.47.10";
import { requireUser } from "./supabase.ts";

export const STAFF_ROLES = ["storyteller", "head_storyteller", "moderator", "admin"] as const;

export async function requireStaff(
  req: Request,
  db: SupabaseClient,
): Promise<{ accountId: string; roles: string[] } | null> {
  const accountId = await requireUser(req);
  if (!accountId) return null;
  const { data } = await db.from("platform_role").select("role").eq("account_id", accountId);
  const roles = (data ?? [])
    .map((r) => r.role as string)
    .filter((r) => (STAFF_ROLES as readonly string[]).includes(r));
  return roles.length > 0 ? { accountId, roles } : null;
}

/** All insyn och alla ingrepp loggas med anledning. */
export async function audit(
  db: SupabaseClient,
  accountId: string,
  action: string,
  reason: string,
  target: unknown,
) {
  await db.from("audit_log").insert({ account_id: accountId, action, reason, target });
}
