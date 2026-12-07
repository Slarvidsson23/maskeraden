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

export function toHash(view: ViewId, tab?: InboxTab): string {
  return `#/${VIEW[view]}${tab ? `/${TAB[tab]}` : ""}`;
}

export function fromHash(hash: string): { view?: ViewId; tab?: InboxTab } {
  const [v, t] = hash.replace(/^#\/?/, "").split("/");
  const view = (Object.keys(VIEW) as ViewId[]).find((k) => VIEW[k] === v);
  const tab = view === "inbox" ? (Object.keys(TAB) as InboxTab[]).find((k) => TAB[k] === t) : undefined;
  return { view, tab };
}
