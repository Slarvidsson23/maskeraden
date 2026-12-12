/**
 * Adresser i klienten: #/vy och för inkorgen #/inkorg/flik. Gör att bakåtknappen, omladdning och delade
 * länkar hamnar på samma ställe. Adressen bär aldrig något som inte rollen redan får se.
 */
import type { ViewId } from "../shell/AppShell.tsx";
import type { InboxTab } from "../views/InboxView.tsx";

const VIEW: Record<ViewId, string> = {
  tonight: "i-natt",
  phone: "telefonen",
  map: "karta",
  scenes: "scener",
  inbox: "inkorg",
  haven: "tillhall",
  businesses: "rorelser",
  court: "hov",
  contacts: "kontakter",
  sheet: "rollblad",
  inner: "inre-livet",
  staff: "personal",
};

const TAB: Record<InboxTab, string> = {
  notices: "meddelanden",
  letters: "brev",
  rumors: "rykten",
  calendar: "kalender",
  groups: "grupper",
  scenes: "referat",
  ooc: "utanfor-roll",
  search: "sok",
};

/**
 * En adress: vy, flik i inkorgen och ett ställe i vyn (`story-<id>`, `person-<slug>`, `event-<id>`). Stället är
 * alltid något som rollen redan ser i den vyn; finns det inte där förklarar appen det i stället för att gå vilse.
 */
export function toHash(view: ViewId, tab?: InboxTab, item?: string | null): string {
  const it = item && ITEM_RE.test(item) ? `/${item}` : "";
  return `#/${VIEW[view]}${tab ? `/${TAB[tab]}` : ""}${it}`;
}

// mal-*: ett namngivet mål i en vy (formuläret för tillhållet, presentationen, jakten, platsens rubrik).
// slut-*: en avslutad scens sista sida, så att Tillbaka och omladdning hamnar på utfallet (genomspelningarna 12 dec).
const ITEM_RE = /^(story|person|event|place|mal|slut)-[a-z0-9-]{1,80}$/;

export function fromHash(hash: string): { view?: ViewId; tab?: InboxTab; item?: string } {
  const parts = hash.replace(/^#\/?/, "").split("/");
  const view = (Object.keys(VIEW) as ViewId[]).find((k) => VIEW[k] === parts[0]);
  const tab =
    view === "inbox" ? (Object.keys(TAB) as InboxTab[]).find((k) => TAB[k] === parts[1]) : undefined;
  const raw = view === "inbox" ? parts[2] : parts[1];
  const item = view && raw && ITEM_RE.test(raw) ? raw : undefined;
  return item ? { view, tab, item } : { view, tab };
}

/** Ett mål för en genväg: vart den leder, i appens egna ord. */
export type NavTarget =
  | { kind: "view"; view: ViewId; item?: string }
  | { kind: "inbox"; tab: InboxTab; item?: string }
  | { kind: "person"; slug: string };

/** Läser en genvägs mål: "view:map#story-x", "inbox:calendar#event-y" eller "person:nadja". Okänt blir I natt. */
export function parseTarget(to: string): NavTarget {
  if (to.startsWith("person:")) return { kind: "person", slug: to.slice(7) };
  const [head, item] = to.split("#");
  const okItem = item && ITEM_RE.test(item) ? item : undefined;
  if (head!.startsWith("inbox:")) {
    const tab = head!.slice(6) as InboxTab;
    return tab in TAB
      ? { kind: "inbox", tab, ...(okItem ? { item: okItem } : {}) }
      : { kind: "view", view: "inbox" };
  }
  const v = head!.replace(/^view:/, "") as ViewId;
  return v in VIEW
    ? { kind: "view", view: v, ...(okItem ? { item: okItem } : {}) }
    : { kind: "view", view: "tonight" };
}

/**
 * Ursprunget för en navigering: kontrollen som skickade spelaren vidare. Sparas i den historikpost hon lämnar, så
 * att Tillbaka kan ge den fokus igen (omtestet 7 december, NG1). Bär bara det som redan står på skärmen.
 */
export interface NavOrigin {
  id?: string;
  text?: string;
  /** Hur långt ned spelaren hade läst, så att Tillbaka återger samma ställe i listan (genomspelningen 12 dec). */
  y?: number;
}

/** Sparar kontrollen som har fokus i den nuvarande historikposten, innan vyn byts. */
export function rememberOrigin(): void {
  const y = Math.round(window.scrollY);
  const el = document.activeElement as HTMLElement | null;
  const origin: NavOrigin =
    !el || el === document.body
      ? { y }
      : el.id
        ? { id: el.id, y }
        : { text: (el.getAttribute("aria-label") ?? el.textContent ?? "").trim().slice(0, 120), y };
  window.history.replaceState(origin, "", window.location.hash || "#/");
}

/** Ger fokus åt den sparade kontrollen när den har ritats, annars åt vyns rubrik. */
export function restoreOrigin(origin: NavOrigin | null): void {
  let tries = 0;
  const t = window.setInterval(() => {
    tries += 1;
    const el = findOrigin(origin);
    const onlyY = !!origin && !origin.id && !origin.text;
    const fallback =
      tries >= 15 || (onlyY && tries >= 2) ? document.querySelector<HTMLElement>("main h1, main h2") : null;
    const target = el ?? fallback;
    if (!target) return;
    window.clearInterval(t);
    if (!target.matches("button, a, input, select, textarea, [tabindex]"))
      target.setAttribute("tabindex", "-1");
    // Samma läsläge som när spelaren gick: först den sparade höjden, sedan kontrollen om den ändå hamnar utanför.
    if (origin?.y !== undefined) window.scrollTo({ top: origin.y, behavior: "auto" });
    target.focus({ preventScroll: true });
    const r = target.getBoundingClientRect?.();
    if (!r || r.top < 0 || r.bottom > window.innerHeight)
      target.scrollIntoView?.({ behavior: prefersReducedMotion() ? "auto" : "smooth", block: "nearest" });
  }, 100);
}

function findOrigin(origin: NavOrigin | null): HTMLElement | null {
  if (!origin) return null;
  if (origin.id) return document.getElementById(origin.id);
  if (!origin.text) return null;
  const all = document.querySelectorAll<HTMLElement>(
    "main button, main a, nav button, nav a, aside button, aside a",
  );
  for (const el of all) {
    const name = (el.getAttribute("aria-label") ?? el.textContent ?? "").trim().slice(0, 120);
    if (name === origin.text) return el;
  }
  return null;
}

export function prefersReducedMotion(): boolean {
  return (
    typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}
