// Giovannikrönikan, del I (G4): en ny rollperson börjar som människa på värdshuset Röda lammet 1444. Förberättelsens
// svar spelas upp igen här och kalibrerar klanen; spelaren får bekräfta eller byta bland de öppna klanerna. Klanen är
// den hon blir när Grundarna anfaller, och den avgör vem av konspiratörerna som väljer henne vid middagen.
import type { SupabaseClient } from "npm:@supabase/supabase-js@2.47.10";
import {
  calibrate,
  type ClanId,
  DEFAULT_CREATION_RULES,
  type Estate,
  literacyFor,
  quickstart,
  validateCreation,
} from "../../../packages/rules-engine/src/index.ts";
import {
  KARPATERNA_NAMES,
  KARPATERNA_OPEN_CLANS,
  KARPATERNA_PROLOGUE,
} from "../../../packages/content/src/index.ts";
import { json, problem } from "./http.ts";
import { dbError } from "./supabase.ts";

/** Livet innan som utgångspunkt för förmågorna. Konceptet sparas inte: Vinterhamns liv innan hör inte hit. */
const START_CONCEPT: Record<Estate, string> = {
  adel: "arvtagaren",
  borgare: "journalisten",
  prast: "lakarstudenten",
  bonde: "hamnarbetaren",
};

export async function createGiovanni(
  db: SupabaseClient,
  accountId: string,
  input: Record<string, unknown>,
  gender: string | null,
  limits: Record<string, string>,
  guest = false,
): Promise<Response> {
  const answers = Array.isArray(input.answers)
    ? input.answers.filter((x): x is string => typeof x === "string").slice(0, 10)
    : [];
  const name = typeof input.name === "string" ? input.name.trim() : "";
  if (name.length < 2 || name.length > 60)
    return problem("BAD_REQUEST", "Namnet ska vara 2–60 tecken.", { field: "giovanni.name" });
  // En gäst skriver inget eget namn: hon väljer ett ur listan.
  if (guest && ![...KARPATERNA_NAMES.kvinna, ...KARPATERNA_NAMES.man].includes(name))
    return problem("BAD_REQUEST", "Välj ett av namnen.", { field: "giovanni.name" });
  const result = calibrate(KARPATERNA_PROLOGUE, answers, KARPATERNA_OPEN_CLANS);
  if (!result.done || !result.clan)
    return problem("BAD_REQUEST", result.error ?? "Förberättelsen är inte klar.");
  const chosen = typeof input.clan === "string" ? input.clan : null;
  if (chosen && !(KARPATERNA_OPEN_CLANS as readonly string[]).includes(chosen))
    return problem("BAD_REQUEST", "Den klanen går inte att bli i den här delen än.");
  const clan = (chosen ?? result.clan) as ClanId;
  const estate: Estate = result.estate ?? "borgare";

  const draft = quickstart(START_CONCEPT[estate], clan, "1444");
  const report = validateCreation(draft, { ...DEFAULT_CREATION_RULES, openClans: [clan], era: "1444" });
  if (!report.valid) return problem("INTERNAL", "Rollen gick inte att bygga ur förberättelsen.");

  const { data: chronicleId, error: worldError } = await db.rpc("chronicle_for_new_character", {
    p_template: "karpaterna-1444",
  });
  if (worldError || !chronicleId) return problem("INTERNAL", "Krönikan finns inte.");
  const { data: ch } = await db
    .from("chronicle")
    .select("era")
    .eq("id", chronicleId as string)
    .single();
  if (ch?.era !== "1444")
    return problem(
      "DENIED",
      "Giovannikrönikan går bara att spela i en egen krönika, inte i den delade staden.",
    );

  const { data: id, error } = await db.rpc("create_character", {
    p_account: accountId,
    p_chronicle: chronicleId,
    p_data: {
      ...draft,
      concept: null,
      derived: report.derived,
      merits: [],
      flaws: [],
      st_required: report.stRequired,
      content_limits: limits,
      persona: {
        name,
        short_desc:
          gender === "man" ? "en ung man med inbjudan i fickan" : "en ung kvinna med inbjudan i fickan",
        appearance: "",
      },
    },
  });
  if (error) return dbError(error);
  // Hon är människa tills Grundarna anfaller. Alla gäster talar italienska; läskunnigheten följer Språk och ståndet.
  const literate =
    literacyFor("1444", draft.abilities.linguistics ?? 0) || estate === "prast" || estate === "adel";
  await db
    .from("character")
    .update({ kind: "mortal_pc", languages: ["italienska"], literate, estate, gender })
    .eq("id", id as string);
  const { data: inn } = await db
    .from("place")
    .select("id")
    .eq("chronicle_id", chronicleId as string)
    .eq("slug", "roda-lammet")
    .single();
  if (inn)
    await db.rpc("move_character", {
      p_character: id,
      p_place: inn.id,
      p_reason: "travel",
      p_note: "Du har kommit till Röda lammet med inbjudan i fickan. I morgon hämtas ni.",
    });
  await db.rpc("touch_night", { p_character: id });
  return json({ id, clan, scores: result.scores }, 201);
}
