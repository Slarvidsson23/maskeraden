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

const ITEM_RE = /^(story|person|event|place)-[a-z0-9-]{1,80}$/;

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
