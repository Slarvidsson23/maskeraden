/**
 * Observationer renderas här, från mall och parametrar. Servern skickar aldrig färdig text om andra
 * personas: etiketterna (namn eller beskrivning) är redan uträknade för just den här mottagaren.
 */

import { meritInfo, TRAIT_LABEL } from "@maskeraden/rules-engine";

export interface Observation {
  id: string;
  scene_id: string | null;
  template: string;
  params: Record<string, unknown> & { labels?: Record<string, string> };
  channel: string;
  observed_at: string;
  /** Personas i den ordning observationen nämner dem. */
  shown_persona_ids: string[];
}

export type LineKind = "say" | "emote" | "whisper" | "system" | "notice" | "power";

export interface Line {
  kind: LineKind;
  /** Vem det gäller, redan som etikett. */
  who?: string;
  /** Till vem, för viskningar och riktade repliker. */
  to?: string;
  text: string;
}

const POWER_NAME: Record<string, string> = {
  "dominate.command": "Befallning",
  "presence.awe": "Vördnad",
  "auspex.aura_perception": "Aurasyn",
};

export function label(o: Observation, key: string): string {
  const id = o.params[key];
  if (typeof id !== "string") return "någon";
  return o.params.labels?.[id] ?? "någon";
}

const s = (v: unknown) => (typeof v === "string" ? v : "");

export function render(o: Observation): Line {
  const p = o.params;
  switch (o.template) {
    case "scene.you_entered":
      return { kind: "system", text: `Du kommer in på ${s(p.place)}. ${s(p.mood)}` };
    case "scene.arrived":
      return { kind: "system", text: `${cap(label(o, "persona_id"))} kommer in.` };
    case "scene.left":
      return { kind: "system", text: `${cap(label(o, "persona_id"))} går.` };
    case "scene.you_left":
      return { kind: "system", text: "Du lämnar platsen." };
    case "post.say":
      return { kind: "say", who: label(o, "author"), to: p.to ? label(o, "to") : undefined, text: s(p.body) };
    case "post.emote":
      return { kind: "emote", who: label(o, "author"), text: s(p.body) };
    case "post.whisper":
      return { kind: "whisper", who: label(o, "author"), to: label(o, "to"), text: s(p.body) };
    case "post.whisper_seen":
      return { kind: "system", text: `${cap(label(o, "author"))} viskar något till ${label(o, "to")}.` };
    case "post.introduce":
      return {
        kind: "system",
        text: `${cap(label(o, "author"))} presenterar sig.${s(p.body) ? ` ”${s(p.body)}”` : ""}`,
      };
    case "character.created":
      return { kind: "notice", text: `${s(p.name)} har kommit till Vinterhamn.` };

    case "discipline.dominate.took":
      return { kind: "power", text: `Du säger ”${s(p.text)}”. ${cap(firstLabel(o))} lyder.` };
    case "discipline.dominate.failed":
      return {
        kind: "power",
        text: p.botch
          ? `Du säger ”${s(p.text)}”, men orden faller platt. Något i blicken har gått fel.`
          : `Du säger ”${s(p.text)}”. Ingenting händer.`,
      };
    case "discipline.dominate.slides_off":
      return { kind: "power", text: `Blicken glider av ${firstLabel(o)}.` };
    case "discipline.dominate.compelled":
      return {
        kind: "power",
        text: `${cap(firstLabel(o))} möter din blick och säger: ”${s(p.text)}”. Din kropp vill lyda.`,
      };
    case "discipline.dominate.attempt_felt":
      return {
        kind: "power",
        text: `${cap(firstLabel(o))} möter din blick och säger: ”${s(p.text)}”. Något trycker mot din vilja, men du står kvar.`,
      };
    case "discipline.dominate.words_heard":
      return { kind: "system", text: `${cap(firstLabel(o))} säger något lågt: ”${s(p.text)}”.` };
    case "discipline.dominate.witnessed":
      return {
        kind: "system",
        text: `${cap(nthLabel(o, 0))} säger något lågt till ${nthLabel(o, 1)}, som blir stående mitt i steget.`,
      };
    case "discipline.awe.took":
      return { kind: "power", text: `Rummet vänder sig mot dig. ${Number(p.count) || 0} dras till dig.` };
    case "discipline.awe.failed":
      return { kind: "power", text: "Du söker rummets blickar, men de stannar inte hos dig." };
    case "discipline.awe.drawn":
      return {
        kind: "power",
        text: `Du kan inte låta bli att se på ${firstLabel(o)}. Allt annat blir oviktigt.`,
      };
    case "discipline.awe.witnessed":
      return { kind: "system", text: `Det är svårt att se bort från ${nthLabel(o, 0)}.` };
    case "discipline.awe.nothing":
      return { kind: "system", text: `${cap(nthLabel(o, 0))} tar plats i rummet.` };
    case "discipline.aura.read": {
      const bits = [`Auran är ${s(p.mood)}.`];
      if (p.being === "vampire") bits.push("Blek, som hos de döda.");
      if (p.being === "ghoul") bits.push("Stråk av lånat blod.");
      if (p.diablerie === true) bits.push("Svarta ådror löper genom färgerna.");
      if (p.thaumaturgy === true) bits.push("Gnistor av något inlärt, inte medfött.");
      return { kind: "power", text: `Du ser på ${firstLabel(o)}. ${bits.join(" ")}` };
    }
    case "discipline.aura.failed":
      return { kind: "power", text: `Färgerna kring ${firstLabel(o)} flyter ihop. Du ser ingenting säkert.` };
    case "discipline.auspex.sees_compulsion":
      return {
        kind: "power",
        text: "En aura blir platt och grå i ett ögonblick, som om någon lagt en hand över ett ljus.",
      };
    case "scene.revealed":
      return {
        kind: "system",
        text: `${cap(label(o, "persona_id"))} kliver fram ur skuggorna, som om mörkret släppt taget.`,
      };
    case "scene.you_revealed":
      return { kind: "system", text: "Du kliver fram. Alla ser dig nu." };
    case "perception.noticed_hidden":
      return {
        kind: "power",
        text: `Något rör sig i utkanten av blicken. ${cap(label(o, "persona_id"))} står i skuggan och tror att ingen ser.`,
      };
    case "court.guest_pass":
      return {
        kind: "notice",
        text: `Din presentation är mottagen. Du har gästpass i ${Number(p.nights)} nätter medan hovet beslutar.`,
      };
    case "court.presentation_waiting":
      return {
        kind: "notice",
        text: `${cap(label(o, "persona_id"))} väntar på att få presentera sig vid hovet.`,
      };
    case "court.decided":
      return { kind: "notice", text: courtDecision(p) };
    case "court.edict":
      return { kind: "notice", text: `Nytt påbud från ${s(p.by)}: ${s(p.title)}.` };
    case "night.awake":
      return {
        kind: "notice",
        text:
          Number(p.cost) > 0
            ? `Du vaknar. Natten tar sitt: 1 blod. Du har ${Number(p.blood)} kvar och ${Number(p.hours)} timmar före gryningen.`
            : `Du vaknar. Du har ${Number(p.hours)} timmar före gryningen.`,
      };
    case "night.hungry":
      return {
        kind: "notice",
        text: `Hungern gnager. Bara ${Number(p.blood)} blod kvar. Jaga innan odjuret gör det åt dig.`,
      };
    case "hunt.result":
      return { kind: "power", text: huntText(p) };
    case "xp.spent":
      return {
        kind: "notice",
        text: `Du har lärt dig mer: ${TRAIT[s(p.key)] ?? s(p.key)} ${Number(p.to)} för ${Number(p.cost)} XP.`,
      };
    case "chapter.settled":
      return {
        kind: "notice",
        text: `Kapitel ${Number(p.number)}${s(p.title) ? ` · ${s(p.title)}` : ""} är över. Din Vilja är återställd.${
          Number(p.xp) > 0 ? ` Du fick ${Number(p.xp)} XP för deltagande.` : ""
        }`,
      };
    case "response.done":
      return { kind: "notice", text: RESPONSE_TEXT[s(p.choice)] ?? "Du har svarat." };
    case "response.timed_out":
      return { kind: "notice", text: "Du hann inte svara. Tvånget fick sin vilja." };
    case "haven.created":
      return { kind: "notice", text: `Du har gjort ${s(p.name)} till ditt tillhåll.` };
    case "haven.improved":
      return {
        kind: "notice",
        text: p.success
          ? `Tillhållet blir bättre: ${HAVEN_FIELD[s(p.field)] ?? s(p.field)} är nu ${Number(p.value)}.`
          : `Du arbetar med tillhållet hela timmen utan att det blir bättre.`,
      };
    case "training.result":
      return {
        kind: "notice",
        text: p.met
          ? `Du har lärt dig nog för att ta nästa steg i ${traitName(s(p.ability))}. Du kan köpa det för XP.`
          : `Du övar ${traitName(s(p.ability))}: ${Number(p.progress)} av ${Number(p.threshold)}.`,
      };
    case "routine.report": {
      const lines = Array.isArray(p.lines) ? (p.lines as { text?: string }[]) : [];
      return { kind: "notice", text: ["Medan du sov:", ...lines.map((l) => s(l.text))].join(" ") };
    }
    case "letter.received":
      return { kind: "notice", text: `Ett brev från ${label(o, "from")} har kommit.` };
    case "rumor.heard":
      return {
        kind: "notice",
        text: `${cap(p.teller_label ? s(p.teller_label) : label(o, "teller"))} berättar: ”${s(p.claim)}”${
          s(p.source) ? ` (enligt ${s(p.source)})` : ""
        }`,
      };
    case "event.invited":
      return {
        kind: "notice",
        text: `${cap(label(o, "host"))} bjuder in dig till ${s(p.title)}, ${when(s(p.starts_at))}.`,
      };
    case "story.ended":
      return { kind: "notice", text: `${s(p.title)}: ${s(p.text)}` };
    case "merit.decided":
      return {
        kind: "notice",
        text: p.approved
          ? `Spelledningen har godkänt ${meritName(s(p.id))}.`
          : `Spelledningen godkände inte ${meritName(s(p.id))}. Hör av dig om du vill byta.`,
      };
  }
  return { kind: "system", text: "Något händer." };
}

const RESPONSE_TEXT: Record<string, string> = {
  play: "Du lyder.",
  struggle: "Du lyder, men kampen syns i varje rörelse.",
  spend_willpower: "Du biter ihop och vänder bort blicken.",
  content_limit: "Du valde en innehållsgräns. Du förlorar din nästa handling i stället.",
};

export const POWER_LABEL = POWER_NAME;

export const CHOICE_LABEL: Record<string, { label: string; help: string }> = {
  play: { label: "Spela tvånget", help: "Du gestaltar det själv." },
  struggle: { label: "Kämpa emot i skildringen", help: "Du lyder, men visar kampen. Ingen regelverkan." },
  spend_willpower: { label: "Spendera 1 Vilja", help: "Du står emot en tur." },
  content_limit: {
    label: "Innehållsgräns (OOC)",
    help: "Spelet ersätter verkan med en likvärdig följd. Ingen blir straffad.",
  },
};

function firstLabel(o: Observation) {
  return nthLabel(o, 0);
}

function nthLabel(o: Observation, n: number): string {
  const id = o.shown_persona_ids?.[n];
  return id ? (o.params.labels?.[id] ?? "någon") : "någon";
}

function cap(t: string) {
  return t ? t[0]!.toUpperCase() + t.slice(1) : t;
}

const TRAIT: Record<string, string> = { humanity: "Humanity", willpower: "Vilja" };

const VESSEL_TEXT: Record<string, string> = {
  fine: "Bytet går vidare utan att minnas något.",
  weak: "Bytet vinglar iväg, blekt och yr.",
  hospital: "Bytet faller ihop. Någon ringer en ambulans.",
  dead: "Hjärtat slutar slå under dina läppar.",
};

const COMPLICATION_TEXT: Record<string, string> = {
  witness: "Någon såg dig. Ett ansikte i ett fönster, sedan ingenting.",
  camera: "En kamera blinkar rött ovanför dörren. Det finns film på dig nu.",
  struggle: "Bytet slår sig fri och skriker. Du flyr tomhänt.",
};

function huntText(p: Record<string, unknown>): string {
  const area = s(p.area);
  if (p.result === "botch") return `Jakten i ${area} går fel. ${COMPLICATION_TEXT[s(p.complication)] ?? ""}`;
  if (p.result === "failure" || Number(p.blood) === 0)
    return `Du jagar i ${area} men hittar ingen i natt. Nästa försök här blir svårare.`;
  const parts = [`Du jagar i ${area} och dricker ${Number(p.blood)} blod. Du har ${Number(p.blood_now)} nu.`];
  if (p.lost_control === "true" || p.lost_control === true)
    parts.push("Hungern tar över och du slutar inte i tid.");
  parts.push(VESSEL_TEXT[s(p.vessel)] ?? "");
  if (p.humanity_check === "true" || p.humanity_check === true)
    parts.push("Det här kommer att tynga dig. En spelledare tar upp samvetsprovet med dig.");
  return parts.filter(Boolean).join(" ");
}

function courtDecision(p: Record<string, unknown>): string {
  const note = s(p.note) ? ` ”${s(p.note)}”` : "";
  if (p.decision === "recognized") return `${s(p.by)} erkänner dig som invånare i Vinterhamn.${note}`;
  if (p.decision === "conditions") return `${s(p.by)} erkänner dig, med villkor.${note}`;
  return `${s(p.by)} avvisar din presentation. Du har en natt på dig att lämna staden eller ändra dig.${note}`;
}

const HAVEN_FIELD: Record<string, string> = {
  security: "säkerheten",
  discretion: "diskretionen",
  daylight: "skyddet mot dagsljus",
  storage: "förrådet",
};

function traitName(key: string): string {
  return TRAIT_LABEL[key] ?? key;
}

function meritName(id: string): string {
  return meritInfo(id)?.name ?? id;
}

/** Tid i spelarens tidszon, kort. */
export function when(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleString("sv-SE", {
    weekday: "long",
    day: "numeric",
    month: "long",
    hour: "2-digit",
    minute: "2-digit",
  });
}
