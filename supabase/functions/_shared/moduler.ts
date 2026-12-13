// Krönikans moduler (G2): epokens moduler med regelprofilens ändringar ovanpå. En avstängd modul svarar
// MODULE_OFF, så att en krönika i 1444 aldrig får rörelser eller ett hov bara för att klienten frågar.
import type { SupabaseClient } from "npm:@supabase/supabase-js@2.47.10";
import { type EraId, eraOf, modulesFor, type RuleModules } from "../../../packages/rules-engine/src/index.ts";
import { problem } from "./http.ts";

/** Modulerna i rollpersonens krönika. Okänd epok eller saknad profil: nutid, som Vinterhamn alltid har varit. */
export async function modulesOf(db: SupabaseClient, characterId: string): Promise<RuleModules> {
  const { data } = await db
    .from("character")
    .select("chronicle:chronicle_id (era, rule_profile (modules))")
    .eq("id", characterId)
    .maybeSingle();
  const ch = (data?.chronicle ?? null) as unknown as {
    era: string | null;
    rule_profile: { modules: Record<string, unknown> } | { modules: Record<string, unknown> }[] | null;
  } | null;
  const rp = Array.isArray(ch?.rule_profile) ? ch?.rule_profile[0] : ch?.rule_profile;
  return modulesFor(eraOf(ch?.era).id, rp?.modules ?? null);
}

const OFF: Record<"phone" | "businesses" | "court", string> = {
  phone: "Det finns inga telefoner i den här tiden. Skicka bud eller skriv ett brev.",
  businesses: "Rörelser finns inte i den här krönikan.",
  court: "Det finns inget hov här att vända sig till.",
};

/** null om modulen är på, annars ett svar med MODULE_OFF. */
export async function requireModule(
  db: SupabaseClient,
  characterId: string,
  key: keyof typeof OFF,
): Promise<Response | null> {
  const modules = await modulesOf(db, characterId);
  return modules[key] === false ? problem("DENIED", OFF[key], { reason: "MODULE_OFF" }) : null;
}

/** Epoken i rollpersonens krönika: vilka förmågor som finns. Okänd epok: nutid. */
export async function eraOfCharacter(db: SupabaseClient, characterId: string): Promise<EraId> {
  const { data } = await db
    .from("character")
    .select("chronicle:chronicle_id (era)")
    .eq("id", characterId)
    .maybeSingle();
  return eraOf((data?.chronicle as unknown as { era: string | null } | null)?.era).id;
}
