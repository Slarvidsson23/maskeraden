// Två klienter: en som agerar som spelaren (RLS gäller) och en serverklient för källdata och skrivning.
// Serverklienten används bara efter att spelarens behörighet är kontrollerad.
import { createClient, type SupabaseClient } from "npm:@supabase/supabase-js@2.47.10";
import { problem, type ErrorCode } from "./http.ts";

const url = () => Deno.env.get("SUPABASE_URL")!;

export function userClient(req: Request): SupabaseClient {
  return createClient(url(), Deno.env.get("SUPABASE_ANON_KEY")!, {
    global: { headers: { Authorization: req.headers.get("Authorization") ?? "" } },
    auth: { persistSession: false },
  });
}

export function serviceClient(): SupabaseClient {
  return createClient(url(), Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
    auth: { persistSession: false },
  });
}

/** Den inloggades konto-id, eller null. */
export async function requireUser(req: Request): Promise<string | null> {
  const { data, error } = await userClient(req).auth.getUser();
  if (error || !data.user) return null;
  return data.user.id;
}

/**
 * Kontrollerar att rollpersonen i X-Character-Id tillhör den inloggade.
 * Läsningen görs med spelarens egen klient, så RLS avgör.
 */
export async function requireOwnCharacter(req: Request): Promise<string | null> {
  const id = req.headers.get("X-Character-Id");
  if (!id) return null;
  const { data, error } = await userClient(req).from("character").select("id").eq("id", id).maybeSingle();
  if (error || !data) return null;
  return data.id as string;
}

/** Felkoder från databasfunktionerna, översatta till svar för spelaren. */
const DB_ERRORS: Record<string, [ErrorCode, string]> = {
  NOT_FOUND: ["NOT_FOUND", "Finns inte."],
  NOT_PRESENT: ["DENIED", "Du är inte här."],
  INVALID: ["BAD_REQUEST", "Ogiltig begäran."],
  ONBOARDING_REQUIRED: ["DENIED", "Välj signum och bekräfta uppförandekoden först."],
  CHARACTER_LIMIT: ["DENIED", "Du har redan två vampyrer."],
  SAME_ACCOUNT_IN_SCENE: [
    "DENIED",
    "En annan av dina rollpersoner är redan här. Två av dina egna kan inte mötas i samma scen, eftersom ingen annan spelar den ena. Låt henne lämna platsen först.",
  ],
  INSUFFICIENT_WILLPOWER: ["DENIED", "Du har ingen Vilja kvar."],
  WINDOW_CLOSED: ["DENIED", "Tiden att svara har gått ut."],
  NO_HOURS: ["DENIED", "Natten räcker inte till mer i natt."],
  REQUIREMENT: ["DENIED", "Det kräver en förmåga du inte har."],
  OBSERVED: ["DENIED", "Du kan inte försvinna medan någon ser dig."],
  ALREADY_RECOGNIZED: ["DENIED", "Du är redan erkänd vid hovet."],
  STALE: ["CONFLICT", "Rollbladet har ändrats. Ladda om och försök igen."],
  INSUFFICIENT_XP: ["DENIED", "Du har inte tillräckligt med XP."],
  SUSPENDED: ["DENIED", "Ditt konto är avstängt. Du har fått besked om hur länge."],
  NOT_ALLOWED: ["DENIED", "Det kräver ett ämbete du inte har."],
  NOT_VACANT: ["DENIED", "Området är inte ledigt."],
  NOT_RECOGNIZED: ["DENIED", "Bara erkända invånare kan söka domän."],
  DOMAIN_LIMIT: ["DENIED", "Du kan inte ha fler domäner med din ställning."],
  INSUFFICIENT_CAPITAL: ["DENIED", "Du har inte så mycket kapital."],
  BUSINESS_LIMIT: ["DENIED", "Du hinner inte hålla fler rörelser. Resources avgör hur många."],
  ALREADY_TENDED: ["DENIED", "Du har redan skött den här rörelsen det här kapitlet."],
  MAX_LEVEL: ["DENIED", "Den kan inte växa mer."],
  LOYALTY_TOO_LOW: ["DENIED", "Människan som driver den bryr sig inte tillräckligt för att bygga vidare."],
  CANNOT_UNDO: ["DENIED", "Det går inte att ta tillbaka: något har redan hänt."],
  SOLO: [
    "DENIED",
    "Den här rollpersonen bor i den delade staden, där nätterna följer klockan. En ny rollperson får en egen stad där du själv avgör när natten tar slut.",
  ],
  INSUFFICIENT_BLOOD: ["DENIED", "Du har inget blod att ge."],
  TOO_MANY_RETAINERS: [
    "DENIED",
    "Du har redan tre människor som arbetar för dig. Fler går inte att hålla reda på.",
  ],
  NO_HAVEN: ["DENIED", "Du har inget tillhåll än."],
  ALREADY_SEEN: ["DENIED", "Det har du redan sett här."],
  ALREADY_TONIGHT: ["DENIED", "Du har redan tagit reda på något om hen i natt. Fler frågor skulle märkas."],
  ALREADY_SHADOWED: ["DENIED", "Du har redan skuggat hen i natt. Hen skulle märka det."],
  ALREADY_PRESSING: ["DENIED", "Du pressar redan hen. Vänta på svaret."],
  ALREADY_HUNTED: ["DENIED", "Du har redan jagat där i natt. Människorna märker om du kommer tillbaka."],
  ALREADY_ASKED: ["DENIED", "Du har redan bett hen om det. Vänta på svaret."],
  CLOSED: ["DENIED", "Det är redan avgjort."],
  HUNT_OVER: ["DENIED", "Någon har redan lämnat fram det."],
  HUNT_INCOMPLETE: ["DENIED", "Du har inte hittat allt än."],
  ALREADY_HOSTING: ["DENIED", "Du har redan en salong på gång."],
  TAKEN: ["DENIED", "Någon annan håller salong där den natten."],
  TOO_MANY: ["DENIED", "Fler än tolv gäster ryms inte."],
  ALREADY_INVITED: ["DENIED", "Hen är redan inbjuden."],
  PLEDGE_BLOCKED: ["DENIED", "Hen vill inte stödja dig, inte till det priset och inte nu."],
  ALREADY_PLEDGED: ["DENIED", "Hen stöder redan den kandidaten."],
  PLEDGE_MAXED: ["DENIED", "Hens stöd går inte att köpa dyrare än så."],
  OWNER_UNKNOWN: ["DENIED", "Du vet inte vem som står bakom. Ta reda på det först."],
  ALREADY_CHALLENGED: ["DENIED", "Du rör dig redan mot den."],
  INSUFFICIENT_FUNDS: ["DENIED", "Du har inte så mycket att sätta in."],
  ALIAS_LIMIT: ["DENIED", "Du kan ha högst tre alias."],
  IN_SCENE: ["DENIED", "Lämna platsen först. Man byter inte ansikte inför andra."],
  THREAD_LIMIT: ["DENIED", "Du kan leda högst tre kotterier."],
  RATE_LIMITED: ["DENIED", "Vänta en stund innan du skriver igen."],
  HAVEN_EXISTS: ["DENIED", "Du har redan ett tillhåll."],
  EXPIRED: ["DENIED", "Inbjudan gäller inte längre."],
  ALREADY_CHOSEN: ["DENIED", "Det är redan valt."],
  ELYSIUM: ["DENIED", "I Elysium är våld förbjudet. Den som bryter freden möter fursten."],
  NPC_CONFLICT: ["DENIED", "Det går inte att slåss med bifigurer än."],
  IN_CONFLICT: ["DENIED", "Någon av er är redan mitt i en strid."],
  CONFLICT_STALE: ["CONFLICT", "Turen är redan avgjord. Läs vad som hände."],
  SCENE_RULE: ["DENIED", "Det går inte här."],
  ROUTINE_LIMIT: ["DENIED", "Du kan ha högst tre rutiner."],
  NO_AUDIENCE: ["DENIED", "Ingen är där för att höra."],
  STORY_ACTIVE: ["DENIED", "Gör klart den story du redan är i först."],
  STORY_STALE: ["CONFLICT", "Det valet är redan gjort."],
  NOT_KNOWN: ["DENIED", "Du vet inte vem det är."],
  OPENING_CLOSED: ["DENIED", "Det erbjudandet gäller inte längre."],
  STORY_COOLDOWN: ["DENIED", "Den storyn har du redan upplevt för den här gången."],
};

export function dbError(error: { message?: string; code?: string } | null): Response {
  const msg = error?.message ?? "";
  const hit = Object.entries(DB_ERRORS).find(([k]) => msg.includes(k));
  if (hit) return problem(hit[1][0], hit[1][1], { reason: hit[0] });
  if (error?.code === "23505") return problem("CONFLICT", "Det är upptaget.");
  console.error("db", error);
  return problem("INTERNAL", "Något gick fel. Försök igen.");
}
