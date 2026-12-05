/**
 * Observationer renderas här, från mall och parametrar. Servern skickar aldrig färdig text om andra
 * personas: etiketterna (namn eller beskrivning) är redan uträknade för just den här mottagaren.
 */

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
    case "response.done":
      return { kind: "notice", text: RESPONSE_TEXT[s(p.choice)] ?? "Du har svarat." };
    case "response.timed_out":
      return { kind: "notice", text: "Du hann inte svara. Tvånget fick sin vilja." };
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
