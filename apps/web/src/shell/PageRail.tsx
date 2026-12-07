import { Icon } from "@maskeraden/ui";
import { useEffect, useState } from "react";
import type { AttentionItem } from "../lib/attention.ts";
import type { StoryListItem } from "../lib/city.ts";
import type { ViewId } from "./AppShell.tsx";

interface Section {
  id: string;
  label: string;
}

/**
 * Rubrikerna på sidan, för navigeringen som följer med när spelaren skrollar. Läser huvudytans h2:or och ger
 * dem id om de saknar, så att varje vy får en innehållsförteckning utan att själv behöva anmäla sina delar.
 */
export function usePageSections(key: unknown): { sections: Section[]; active: string | null } {
  const [sections, setSections] = useState<Section[]>([]);
  const [active, setActive] = useState<string | null>(null);
  useEffect(() => {
    const main = document.querySelector("main.main");
    if (!main) return;
    const read = () => {
      const hs = [...main.querySelectorAll<HTMLElement>("h2")].filter(
        (h) => !h.closest(".subnav") && h.offsetParent !== null && (h.textContent ?? "").trim().length > 0,
      );
      const next = hs.map((h, i) => {
        if (!h.id) h.id = `avsnitt-${i}-${slug(h.textContent ?? "")}`;
        h.style.scrollMarginTop = "64px";
        return { id: h.id, label: (h.textContent ?? "").trim() };
      });
      setSections((prev) =>
        prev.length === next.length &&
        prev.every((p, i) => p.id === next[i]!.id && p.label === next[i]!.label)
          ? prev
          : next,
      );
      return hs;
    };
    let hs = read();
    const spy = new IntersectionObserver(
      (entries) => {
        const seen = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (seen[0]) setActive((seen[0].target as HTMLElement).id);
      },
      { rootMargin: "-56px 0px -60% 0px" },
    );
    hs.forEach((h) => spy.observe(h));
    let pending = 0;
    const mo = new MutationObserver(() => {
      window.clearTimeout(pending);
      pending = window.setTimeout(() => {
        hs.forEach((h) => spy.unobserve(h));
        hs = read();
        hs.forEach((h) => spy.observe(h));
      }, 150);
    });
    mo.observe(main, { childList: true, subtree: true });
    return () => {
      mo.disconnect();
      spy.disconnect();
      window.clearTimeout(pending);
    };
  }, [key]);
  return { sections, active };
}

function slug(t: string): string {
  return t
    .toLowerCase()
    .replace(/[åä]/g, "a")
    .replace(/ö/g, "o")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 30);
}

function jump(id: string) {
  document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
}

/** Undernavigeringen överst i huvudytan. Följer med när spelaren skrollar; visas när högerspalten inte får plats. */
export function SubNav(props: { sections: Section[]; active: string | null }) {
  if (props.sections.length < 2) return null;
  return (
    <nav className="subnav" aria-label="På den här sidan">
      {props.sections.map((s) => (
        <button
          key={s.id}
          type="button"
          className={`subnav-link${props.active === s.id ? " on" : ""}`}
          aria-current={props.active === s.id ? "location" : undefined}
          onClick={() => jump(s.id)}
        >
          {s.label}
        </button>
      ))}
    </nav>
  );
}

const TIPS: Partial<Record<ViewId, string>> = {
  tonight:
    "Natten har sex timmar. Samtal, ögonblick och kunskap kostar ingen tid, och det gör inte heller att tala med folk i en scen.",
  map: "Klicka på en plats för att se vem som är där och vad du kan göra. Jakten väljer du nedanför kartan.",
  scenes:
    "Välj vem du talar till, så ser du dina förslag. Det du redan har prövat i natt försvinner ur listan.",
  inbox: "Ett tips i ett meddelande pekar ofta på en plats. Gå dit: samtalet väntar där.",
  contacts: "Det du vet om andra samlas här. Ju mer du vet, desto mer kan du göra med det.",
  court: "Hovet kostar ingen tid. Ett ärende med bevis väger tyngre än ett utan.",
  haven: "Tillhållet skyddar dig om dagen. Säkerheten kostar underhåll varje kapitel.",
  businesses: "Dina tillgångar står överst. Skötsel och utbyggnad kostar kapital, inte tid.",
  sheet: "Bedrifterna samlar det du har vunnit. Erfarenhet spenderar du här.",
};

/**
 * Högerspalten: vart sidan leder, vad som väntar på svar, vad som går att göra utan att det kostar natten,
 * och ett tips för vyn. Allt är länkar in i spelet; inget här är nytt innehåll.
 */
export function PageRail(props: {
  view: ViewId;
  sections: Section[];
  active: string | null;
  stories: StoryListItem[] | null;
  current: { title: string } | null;
  attention: readonly AttentionItem[];
  onGo: (to: string) => void;
}) {
  const open = (props.stories ?? []).filter((s) => s.status === "open" || s.status === "paused");
  const thread = open.filter((s) => s.thread).sort((a, b) => a.thread!.step - b.thread!.step)[0];
  const talks = open.filter((s) => s.conversation).slice(0, 3);
  const free = open.filter((s) => s.hours === 0 && !s.conversation).slice(0, 3);
  return (
    <div className="page-rail">
      {props.sections.length > 1 && (
        <nav aria-label="På den här sidan" className="rail-block">
          <div className="rail-head">På sidan</div>
          {props.sections.map((s) => (
            <button
              key={s.id}
              type="button"
              className={`rail-link${props.active === s.id ? " on" : ""}`}
              aria-current={props.active === s.id ? "location" : undefined}
              onClick={() => jump(s.id)}
            >
              {s.label}
            </button>
          ))}
        </nav>
      )}

      {(props.current || thread || props.attention.length > 0 || talks.length > 0) && (
        <section className="rail-block" aria-label="Vägar vidare">
          <div className="rail-head">Vägar vidare</div>
          {props.current && (
            <button
              type="button"
              className="rail-link strong"
              onClick={() => props.onGo("view:tonight#berattelsen")}
            >
              <Icon name="arrow" className="heading-icon" />
              Fortsätt: {props.current.title}
            </button>
          )}
          {props.attention.slice(0, 4).map((a) => (
            <button
              key={a.key}
              type="button"
              className="rail-link"
              onClick={() => props.onGo(a.view === "inbox" && a.tab ? `inbox:${a.tab}` : `view:${a.view}`)}
            >
              <span className="rail-dot" aria-hidden="true" />
              {a.title}
            </button>
          ))}
          {thread && !props.current && (
            <button
              type="button"
              className="rail-link"
              onClick={() => props.onGo(`view:tonight#story-${thread.id}`)}
            >
              <Icon name="lore" className="heading-icon" />
              {thread.thread!.title}, del {thread.thread!.step}: {thread.title}
              <span className="rail-sub">{thread.area}</span>
            </button>
          )}
          {talks.map((s) => (
            <button
              key={s.id}
              type="button"
              className="rail-link"
              onClick={() => props.onGo(`view:tonight#story-${s.id}`)}
            >
              <Icon name="person" className="heading-icon" />
              Tala med {s.conversation!.npc}
              <span className="rail-sub">
                {s.area}
                {s.conversation!.here ? " · här nu" : ""}
              </span>
            </button>
          ))}
        </section>
      )}

      <section className="rail-block" aria-label="Kostar ingen tid">
        <div className="rail-head">Kostar ingen tid</div>
        {free.map((s) => (
          <button
            key={s.id}
            type="button"
            className="rail-link"
            onClick={() => props.onGo(`view:tonight#story-${s.id}`)}
          >
            {s.title}
            <span className="rail-sub">{s.area}</span>
          </button>
        ))}
        <button type="button" className="rail-link" onClick={() => props.onGo("view:scenes")}>
          Tala med folk i en scen
        </button>
        <button type="button" className="rail-link" onClick={() => props.onGo("view:court")}>
          Hovet, ärenden och salonger
        </button>
        <button type="button" className="rail-link" onClick={() => props.onGo("view:contacts")}>
          Kontakter, bevis och begäranden
        </button>
        <button type="button" className="rail-link" onClick={() => props.onGo("view:businesses")}>
          Sköt dina rörelser
        </button>
      </section>

      {TIPS[props.view] && (
        <aside className="rail-block rail-tip">
          <div className="rail-head">Tips</div>
          <p className="t-ui-caption" style={{ margin: 0 }}>
            {TIPS[props.view]}
          </p>
        </aside>
      )}
    </div>
  );
}
