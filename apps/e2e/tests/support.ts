/**
 * Hjälp för godkännandeprovet: konton, rollpersoner och en inloggad webbläsare per spelare.
 *
 * Appen loggar in med e-postlänk. Provet skapar i stället konton med lösenord via Supabase Auth (som röktestet)
 * och lägger sessionen där appens Supabase-klient letar efter den, innan sidan laddas.
 */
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
  const res = await fetch(`${API}/functions/v1/${path}`, {
    method: "POST",
    headers,
    body: JSON.stringify(body),
  });
  const json = (await res.json().catch(() => ({}))) as T;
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

/** En egen webbläsarkontext per spelare, redan inloggad. */
export async function openAs(browser: Browser, a: Account): Promise<Page> {
  const context = await browser.newContext();
  await context.addInitScript(
    ([key, value]) => {
      window.localStorage.setItem(key, value);
    },
    [STORAGE_KEY, JSON.stringify(a.session)] as const,
  );
  const page = await context.newPage();
  await page.goto("/");
  return page;
}

/** Svara på nästa window.prompt (eller godkänn nästa alert) på sidan. */
export function answerNextDialog(page: Page, text = "") {
  page.once("dialog", (d) => void d.accept(text));
}

export function nav(page: Page, label: string): Locator {
  return page
    .getByRole("navigation", { name: "Huvudnavigation" })
    .getByRole("button", { name: new RegExp(`^(OOC\\s*)?${label}`) });
}

export async function go(page: Page, label: string) {
  await nav(page, label).click();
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
