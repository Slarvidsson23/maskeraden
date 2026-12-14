/**
 * Hjälp för godkännandeprovet: konton, rollpersoner och en inloggad webbläsare per spelare.
 *
 * Appen loggar in med e-postlänk. Provet skapar i stället konton med lösenord via Supabase Auth (som röktestet)
 * och lägger sessionen där appens Supabase-klient letar efter den, innan sidan laddas.
 */
import AxeBuilder from "@axe-core/playwright";
import { expect, type Browser, type Locator, type Page } from "@playwright/test";
import { createClient, type Session, type SupabaseClient } from "@supabase/supabase-js";
import { quickstart, type ClanId } from "../../../packages/rules-engine/src/index.ts";

export const API = process.env.SUPABASE_URL ?? process.env.API_URL ?? "";
const ANON = process.env.SUPABASE_ANON_KEY ?? process.env.ANON_KEY ?? process.env.PUBLISHABLE_KEY ?? "";
const SERVICE =
  process.env.SUPABASE_SERVICE_ROLE_KEY ?? process.env.SERVICE_ROLE_KEY ?? process.env.SECRET_KEY ?? "";
if (!API || !ANON || !SERVICE) throw new Error("Saknar SUPABASE_URL, ANON_KEY eller SERVICE_ROLE_KEY");

/** Servicerollen: bara för uppsättning, tidshopp och kontroller av källdata. Aldrig för spelarens drag. */
export const admin = createClient(API, SERVICE, { auth: { persistSession: false } });

/**
 * Godkännandeproven spelar flera spelare mot varandra. Det är avstängt i enspelarläget men finns kvar, så proven
 * slår på det för sin egen krönika.
 */
export async function multiplayer(): Promise<void> {
  const { error } = await admin.from("chronicle").update({ mode: "multi" }).eq("slug", "vinterhamn");
  if (error) throw error;
}

/** Nyckeln som supabase-js använder i localStorage: sb-<första delen av värdnamnet>-auth-token. */
const STORAGE_KEY = `sb-${new globalThis.URL(API).hostname.split(".")[0]}-auth-token`;

export interface Account {
  email: string;
  client: SupabaseClient;
  session: Session;
  accountId: string;
}

export async function account(email: string): Promise<Account> {
  const password = `pw-${crypto.randomUUID()}`;
  const { data: created, error } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
  });
  if (error) throw error;
  const client = createClient(API, ANON, { auth: { persistSession: false } });
  const { data, error: e } = await client.auth.signInWithPassword({ email, password });
  if (e || !data.session) throw e ?? new Error("Ingen session");
  return { email, client, session: data.session, accountId: created.user.id };
}

/** Anropar spelservern som spelaren, för uppsättning som inte är det provet handlar om. */
export async function fn<T = Record<string, unknown>>(
  a: Account,
  path: string,
  body: unknown,
  characterId?: string,
): Promise<T> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    apikey: ANON,
    Authorization: `Bearer ${a.session.access_token}`,
  };
  if (characterId) headers["X-Character-Id"] = characterId;
  const send = () =>
    fetch(`${API}/functions/v1/${path}`, { method: "POST", headers, body: JSON.stringify(body) });
  let res = await send();
  let json = (await res.json().catch(() => ({}))) as T & { detail?: unknown };
  // Ett 500 utan spelserverns `detail` kommer från Edge-miljön, inte från funktionen: arbetaren avbröts innan den
  // svarade. Det skrivs ut med tid, så att det går att hitta i functions.log, och anropet görs en gång till.
  if (res.status >= 500 && typeof json.detail !== "string") {
    console.warn(
      `[edge] ${new Date().toISOString()} ${path}: ${res.status} ${JSON.stringify(json)}; försöker igen`,
    );
    await new Promise((r) => setTimeout(r, 500));
    res = await send();
    json = (await res.json().catch(() => ({}))) as T & { detail?: unknown };
  }
  if (!res.ok) throw new Error(`${path}: ${res.status} ${JSON.stringify(json)}`);
  return json;
}

/** Onboarding och en rollperson via spelservern, för spelare vars skapande inte prövas här. */
export async function readyPlayer(a: Account, signum: string, name: string, shortDesc: string, clan: ClanId) {
  await fn(a, "account/onboarding", { signum, adult: true, conduct: true });
  const concept = "arvtagaren";
  const c = await fn<{ id: string }>(a, "characters", {
    draft: quickstart(concept, clan),
    concept,
    persona: { name, shortDesc, appearance: "" },
  });
  return c.id;
}

/** En egen webbläsarkontext per spelare, redan inloggad. `before` körs innan sidan laddas. */
export async function openAs(
  browser: Browser,
  a: Account,
  before?: (page: Page) => Promise<void>,
): Promise<Page> {
  const context = await browser.newContext();
  await context.addInitScript(
    ([key, value]) => {
      window.localStorage.setItem(key, value);
    },
    [STORAGE_KEY, JSON.stringify(a.session)] as const,
  );
  const page = await context.newPage();
  if (before) await before(page);
  await page.goto("/");
  await pastStartPage(page);
  return page;
}

/**
 * Startsidan (13 december): spelaren väljer spel och spelomgång. Har kontot en rollperson fortsätter provet med
 * den; annars står startsidan kvar, och provet väljer själv vad det skapar.
 */
export async function pastStartPage(page: Page) {
  const start = page.getByRole("heading", { name: "Vad vill du spela?" });
  const game = page.getByRole("navigation", { name: "Bokens delar" });
  const onboarding = page.getByRole("heading", { name: "Välkommen till Vinterhamn", exact: true });
  await start.or(game).or(onboarding).first().waitFor({ timeout: 30_000 });
  if (await start.isVisible()) {
    const go = page.getByRole("button", { name: "Fortsätt" });
    if ((await go.count()) > 0) await go.first().click();
  }
}

/** Svara på nästa window.prompt (eller godkänn nästa alert) på sidan. */
export function answerNextDialog(page: Page, text = "") {
  page.once("dialog", (d) => void d.accept(text));
}

/**
 * Nattbokens ram: fyra delar och en rad med sidor i varje del. Proven talar om vyerna med deras gamla namn; här står
 * vilken del och sida varje namn är.
 */
const PAGES: Record<string, { part: string; page?: string }> = {
  "I natt": { part: "Natten" },
  Karta: { part: "Staden", page: "Kartan" },
  Scener: { part: "Staden", page: "Platser" },
  Hov: { part: "Staden", page: "Hovet" },
  Kontaktbok: { part: "Människorna", page: "Registret" },
  Telefonen: { part: "Människorna", page: "Telefonen" },
  Inkorg: { part: "Människorna", page: "Brev och kalender" },
  Rollformulär: { part: "Du", page: "Rollformuläret" },
  Tillhåll: { part: "Du", page: "Tillhållet" },
  Rörelser: { part: "Du", page: "Tillgångar" },
};

/**
 * Spelledningen ligger utanför spelet sedan 14 december: en egen adress (?spelledning) i stället för Du › Personal.
 */
async function toAdmin(page: Page) {
  const url = new URL(page.url());
  if (!url.searchParams.has("spelledning")) {
    url.search = "?spelledning";
    url.hash = "";
    await page.goto(url.toString());
  }
  await expect(page.getByRole("navigation", { name: "Spelledningens verktyg" })).toBeVisible({
    timeout: 30_000,
  });
}

function where(label: string) {
  const w = PAGES[label];
  if (!w) throw new Error(`Okänd vy i proven: ${label}`);
  return w;
}

/** Delen i den ram som syns: sidhuvudet på dator, flikraden på mobil. */
function part(page: Page, label: string): Locator {
  const mobile = (page.viewportSize()?.width ?? 1280) < 1024;
  return page
    .getByRole("navigation", { name: mobile ? "Bokens delar, mobil" : "Bokens delar", exact: true })
    .getByRole("button", { name: new RegExp(`^${label}`) });
}

/** Knappen som är markerad när vyn är öppen: sidan i delens rad, eller delen själv om den bara har en sida. */
export function nav(page: Page, label: string): Locator {
  const w = where(label);
  if (!w.page) return part(page, w.part);
  return page
    .getByRole("navigation", { name: `Sidor i ${w.part}` })
    .getByRole("button", { name: new RegExp(`^${w.page}`) });
}

export async function go(page: Page, label: string) {
  if (label === "Personal") return toAdmin(page);
  const w = where(label);
  await part(page, w.part).click();
  if (w.page) await nav(page, label).click();
  await expect(nav(page, label)).toHaveAttribute("aria-current", "page");
}

/** Ladda om sidan, så att allt läses på nytt från servern, och gå till en vy. */
export async function reloadTo(page: Page, label: string) {
  await page.reload();
  await go(page, label);
}

export function tab(page: Page, label: string): Locator {
  return page.getByRole("tab", { name: label, exact: true });
}

/** Det innersta kortet (eller raden) som innehåller texten. Yttre omslag med samma selektor kommer först. */
export function card(page: Page, selector: string, text: string | RegExp): Locator {
  return page.locator(selector).filter({ hasText: text }).last();
}

/** Det innersta avsnittet med en viss rubrik. */
export function sectionWith(page: Page, heading: string): Locator {
  return page
    .locator("section")
    .filter({ has: page.getByRole("heading", { name: heading }) })
    .last();
}

/**
 * Realtime med en strömbrytare: när `drop` är på når inga meddelanden från servern webbläsaren, som om
 * anslutningen hade fallit bort. Sidan märker inget förrän den själv försöker komma ikapp.
 */
export function flakyRealtime(): { drop: boolean; install: (page: Page) => Promise<void> } {
  const state = {
    drop: false,
    install: async (page: Page) => {
      await page.routeWebSocket(/\/realtime\/v1\/websocket/, (ws) => {
        const server = ws.connectToServer();
        ws.onMessage((m) => server.send(m));
        server.onMessage((m) => {
          if (!state.drop) ws.send(m);
        });
      });
    },
  };
  return state;
}

export interface A11yIssue {
  where: string;
  id: string;
  impact: string | null;
  help: string;
  targets: string[];
}

/** Tillgänglighet enligt WCAG 2.2 AA med axe. Brister samlas och redovisas i slutet av provet. */
/** En skärmbild av varje vy som provas, för granskning av utseendet. Laddas upp som artefakt i CI. */
let shot = 0;
export async function a11y(page: Page, where: string, found: A11yIssue[]) {
  shot += 1;
  const name = `${String(shot).padStart(2, "0")} ${where}`.replace(/[^\p{L}\p{N} _-]/gu, "");
  await page
    .screenshot({ path: `skarmbilder/${name}.jpg`, type: "jpeg", quality: 55, fullPage: true })
    .catch(() => undefined);
  const r = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
    .analyze();
  for (const v of r.violations)
    found.push({
      where,
      id: v.id,
      impact: v.impact ?? null,
      help: v.help,
      targets: v.nodes.slice(0, 3).map((n) => n.target.join(" ")),
    });
}
