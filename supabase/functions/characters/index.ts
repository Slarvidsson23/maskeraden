// Rollpersoner.
//   POST /characters/validate  { draft }                       Kontrollera ett utkast (samma regler som klienten visar)
//   POST /characters           { draft, concept, persona, contentLimits }  Skapa rollpersonen
//
// Regelmotorn validerar allt. Klienten bestämmer aldrig värden själv.
import { validateCreation, type CreationDraft } from "../../../packages/rules-engine/src/index.ts";
import { corsHeaders, json, problem, readJson, subpath } from "../_shared/http.ts";
import { dbError, requireUser, serviceClient } from "../_shared/supabase.ts";

const CONTENT_THEMES = ["compulsion", "blood_bond", "body_horror", "torture"] as const;
const CONTENT_LEVELS = ["ok", "fade", "no"] as const;

function str(v: unknown, min: number, max: number): string | null {
  if (typeof v !== "string") return null;
  const t = v.trim();
  return t.length >= min && t.length <= max ? t : null;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return problem("BAD_REQUEST", "Bara POST.");
  const accountId = await requireUser(req);
  if (!accountId) return problem("UNAUTHENTICATED", "Logga in först.");
  const b = await readJson(req);
  if (!b || typeof b.draft !== "object" || b.draft === null) return problem("BAD_REQUEST", "Utkast saknas.");
  const draft = b.draft as CreationDraft;

  let report;
  try {
    report = validateCreation(draft);
  } catch {
    return problem("BAD_REQUEST", "Utkastet går inte att läsa.");
  }
  const path = subpath(req, "characters");
  if (path === "/validate") return json(report);
  if (path !== "/") return problem("NOT_FOUND", "Okänd väg.");
  if (!report.valid) return problem("DENIED", "Rollpersonen är inte klar.", { issues: report.issues });

  const p = (b.persona ?? {}) as Record<string, unknown>;
  const name = str(p.name, 2, 60);
  const shortDesc = str(p.shortDesc, 3, 140);
  const appearance = str(p.appearance ?? "", 0, 1000) ?? "";
  if (!name) return problem("BAD_REQUEST", "Namnet ska vara 2–60 tecken.", { field: "persona.name" });
  if (!shortDesc)
    return problem("BAD_REQUEST", "Skriv en kort beskrivning som andra ser innan de vet ditt namn.", {
      field: "persona.shortDesc",
    });

  const limits: Record<string, string> = {};
  const rawLimits = (b.contentLimits ?? {}) as Record<string, unknown>;
  for (const t of CONTENT_THEMES) {
    const v = rawLimits[t];
    limits[t] = typeof v === "string" && (CONTENT_LEVELS as readonly string[]).includes(v) ? v : "fade";
  }

  const db = serviceClient();
  const { data: chronicle } = await db.from("chronicle").select("id").eq("slug", "vinterhamn").single();
  if (!chronicle) return problem("INTERNAL", "Staden finns inte.");

  const data = {
    ...draft,
    concept: typeof b.concept === "string" ? b.concept.slice(0, 40) : null,
    derived: report.derived,
    content_limits: limits,
    persona: { name, short_desc: shortDesc, appearance },
  };
  const { data: id, error } = await db.rpc("create_character", {
    p_account: accountId,
    p_chronicle: chronicle.id,
    p_data: data,
  });
  if (error) return dbError(error);
  return json({ id }, 201);
});
