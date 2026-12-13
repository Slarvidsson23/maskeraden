/**
 * Observationer renderas här, från mall och parametrar. Servern skickar aldrig färdig text om andra
 * personas: etiketterna (namn eller beskrivning) är redan uträknade för just den här mottagaren.
 */

import { meritInfo, TRAIT_LABEL } from "@maskeraden/rules-engine";
import { roman } from "./staden.ts";

export interface Observation {
  id: string;
  scene_id: string | null;
  template: string;
  params: Record<string, unknown> & { labels?: Record<string, string> };
  channel: string;
  observed_at: string;
  /** Personas i den ordning observationen nämner dem. */
  shown_persona_ids: string[];
  /** När spelaren såg posten. Saknas för det som är nytt. */
  read_at?: string | null;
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
  "dominate.mesmerize": "Hypnos",
  "presence.awe": "Vördnad",
  "presence.dread_gaze": "Skräckblick",
  "auspex.aura_perception": "Aurasyn",
  "animalism.quell": "Tämj odjuret",
  "dementation.passion": "Passion",
  "dementation.haunting": "Hemsökelsen",
  "dementation.eyes_of_chaos": "Kaosets ögon",
  "thaumaturgy.taste": "Blodets smak",
  "thaumaturgy.blood_rage": "Blodets vrede",
};

export function label(o: Observation, key: string): string {
  const id = o.params[key];
  if (typeof id !== "string") return "någon";
  return o.params.labels?.[id] ?? "någon";
}

const s = (v: unknown) => (typeof v === "string" ? v : "");
const CHALLENGE_NAMES: Record<string, string> = {
  uppkop: "ett uppköp",
  svaltning: "en svältning",
  smutskastning: "smutskastning",
  overbelastning: "en överbelastning",
  forestandaren: "någon som köper föreståndaren",
};
const challengeName = (v: unknown) => CHALLENGE_NAMES[s(v)] ?? "något";
const CHALLENGE_LOST: Record<string, string> = {
  uppkop: "Den är inte din längre.",
  svaltning: "Den ger ingenting det här kapitlet.",
  smutskastning: "Det pratas mer om den, och den som gjorde det vet nu vem du är.",
  overbelastning: "Den har krympt, och människorna där är slitna.",
  forestandaren: "Föreståndaren arbetar inte längre för dig, även om hon fortfarande tar emot dina pengar.",
};

export function render(o: Observation): Line {
  const p = o.params;
  switch (o.template) {
    case "travel.moved": {
      // Hur rollen kom till platsen (G3). Den som fördes dit vaknar där utan att ha valt det.
      const how: Record<string, string> = {
        travel: `Du är framme vid ${s(p.place)}.`,
        kidnapped: `Du vaknar på ${s(p.place)}. Någon har fört dig hit.`,
        unconscious: `Du vaknar på ${s(p.place)} och vet inte hur du kom hit.`,
        dominated: `Du står på ${s(p.place)}. Du minns att du gick hit, men inte varför.`,
        summoned: `Du har kallats till ${s(p.place)}, och du kom.`,
        moved: `Du är på ${s(p.place)}.`,
      };
      return { kind: "notice", text: `${how[s(p.reason)] ?? how.moved} ${s(p.note)}`.trim() };
    }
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
      return { kind: "notice", text: `${s(p.name)} har kommit till staden.` };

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
    case "discipline.quell.took":
      return { kind: "power", text: `Du ser in i ${firstLabel(o)} tills odjuret där inne lägger sig.` };
    case "discipline.quell.failed":
      return {
        kind: "power",
        text: `${cap(firstLabel(o))} möter din blick, och odjuret i hen stannar vaket.`,
      };
    case "discipline.quell.felt":
      return {
        kind: "notice",
        text: `${cap(firstLabel(o))} ser på dig, och något i dig lägger sig ner. Vreden, hungern, rädslan: allt blir dämpat och avlägset. Det håller i sig scenen ut.`,
      };
    case "discipline.quell.resisted":
      return {
        kind: "notice",
        text: `${cap(firstLabel(o))} ser på dig som man ser på ett djur. Du ser tillbaka.`,
      };
    case "discipline.quell.witnessed":
      return {
        kind: "system",
        text: `${cap(nthLabel(o, 1))} blir plötsligt alldeles stilla inför ${nthLabel(o, 0)}.`,
      };
    case "discipline.passion.took":
      return { kind: "power", text: `Du hittar känslan i ${firstLabel(o)} och vrider upp den.` };
    case "discipline.passion.failed":
      return { kind: "power", text: `${cap(firstLabel(o))} håller sina känslor där de är.` };
    case "discipline.passion.felt":
      return {
        kind: "notice",
        text: `Det du kände blir större. Mycket större. Det är fortfarande ditt, men det är för mycket, och det fyller scenen.`,
      };
    case "discipline.passion.resisted":
      return { kind: "notice", text: "Något drar i dina känslor, och släpper." };
    case "discipline.haunting.took":
      return {
        kind: "power",
        text: `Du lägger något i utkanten av ${firstLabel(o)}s blick, och det stannar där.`,
      };
    case "discipline.haunting.failed":
      return { kind: "power", text: `${cap(firstLabel(o))} ser rakt igenom det du försöker visa.` };
    case "discipline.haunting.felt":
      return {
        kind: "notice",
        text: "I ögonvrån står någon som inte är där. En röst viskar ditt namn när ingen talar. Det följer dig scenen ut.",
      };
    case "discipline.haunting.resisted":
      return { kind: "notice", text: "Du tror att du ser något i ögonvrån. Det är ingenting." };
    case "discipline.blood_rage.took":
      return { kind: "power", text: `Du rör vid ${firstLabel(o)} och känner hens blod svara dig.` };
    case "discipline.blood_rage.failed":
      return { kind: "power", text: `Hens blod lyder inte.` };
    case "discipline.blood_rage.felt":
      return {
        kind: "notice",
        text: `${cap(firstLabel(o))} rör vid dig, och ditt blod rusar ut i musklerna utan att du bett om det. Du har mindre kvar nu.`,
      };
    case "discipline.blood_rage.resisted":
      return { kind: "notice", text: `${cap(firstLabel(o))}s hand är kall mot din hud. Ingenting mer.` };
    case "discipline.blood_rage.witnessed":
      return {
        kind: "system",
        text: `${cap(nthLabel(o, 0))} rör vid ${nthLabel(o, 1)}, som stelnar till som av en stöt.`,
      };
    case "discipline.chaos.read":
      return {
        kind: "power",
        text: p.nature
          ? `Mönstret i ${firstLabel(o)}s inre visar sig: ${s(p.nature)}. Det är vad hen är, under det hen visar.`
          : `Du ser in i ${firstLabel(o)} och ser bara brus.`,
      };
    case "discipline.chaos.failed":
      return { kind: "power", text: `Mönstret i ${firstLabel(o)} löses upp innan du hinner läsa det.` };
    case "discipline.taste.read": {
      const bits = [`Blodet berättar: ungefär ${Number(p.blood)} kvar i ådrorna.`];
      if (p.generation) bits.push(`Det smakar ${s(p.generation)}.`);
      if (p.diablerie === true) bits.push("Under smaken finns något svart, som av själar.");
      return { kind: "power", text: `Du smakar på ${firstLabel(o)}s blod. ${bits.join(" ")}` };
    }
    case "discipline.taste.failed":
      return { kind: "power", text: `Blodet säger ingenting du kan läsa.` };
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
    case "haven.lie_found":
      return {
        kind: "notice",
        text: "Någon har sett var du verkligen sover. Sheriffen vet nu att tillhållet i protokollet var en lögn.",
      };
    case "npc.moved":
      return { kind: "notice", text: `${s(p.text)}${p.sms ? ` ${s(p.npc)} har skrivit till dig.` : ""}` };
    case "retainer.report":
      return { kind: "notice", text: s(p.text) };
    case "npc.struck_back":
      return {
        kind: "notice",
        text: p.guard
          ? `Medan du sov försökte ${s(p.npc)} slå tillbaka. ${s(p.guard)} höll hen borta.`
          : p.decoy
            ? `Medan du sov letade ${s(p.npc)} efter dig vid ${s(p.decoy)}. Där sover du inte.`
            : Number(p.cost) > 0
              ? `Medan du sov slog ${s(p.npc)} tillbaka. Det kostade dig ${s(p.cost)} K.`
              : `Medan du sov slog ${s(p.npc)} tillbaka, men det fanns inget att ta.`,
      };
    case "night.rested":
      return {
        kind: "notice",
        text: p.chapter_done
          ? "Du gick till vila. Medan du sov tog ett kapitel slut, och staden har rört sig."
          : "Du gick till vila när gryningen kom. Medan du sov rörde sig staden.",
      };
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
        text: `Du har lärt dig mer: ${TRAIT[s(p.key)] ?? s(p.key)} ${Number(p.to)} för ${Number(p.cost)} erfarenhetspoäng.`,
      };
    case "chapter.settled":
      return {
        kind: "notice",
        text: `Kapitel ${Number(p.number)}${s(p.title) ? ` · ${s(p.title)}` : ""} är över. Din Vilja är återställd.${
          Number(p.xp) > 0 ? ` Du fick ${Number(p.xp)} erfarenhetspoäng för deltagande.` : ""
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
          ? `Du har lärt dig nog för att ta nästa steg i ${traitName(s(p.ability))}. Du kan köpa det för erfarenhetspoäng i rollbladet.`
          : `Du övar ${traitName(s(p.ability))}: ${Number(p.progress)} av ${Number(p.threshold)}.`,
      };
    case "routine.report": {
      const lines = Array.isArray(p.lines) ? (p.lines as { text?: string }[]) : [];
      return { kind: "notice", text: ["Medan du sov:", ...lines.map((l) => s(l.text))].join(" ") };
    }
    case "receipt":
      return { kind: "notice", text: s(p.text) };
    case "scenario.turn":
      return { kind: "notice", text: `${s(p.title)}: ${s(p.text)}` };
    case "season.closed": {
      const mine = Array.isArray(p.mine) ? (p.mine as string[]) : [];
      return {
        kind: "notice",
        text: `Säsong ${roman(Number(p.number))}, ${s(p.title)}, är slut. ${s(p.epilogue)}${
          mine.length ? ` Du var med i ${mine.join(", ")}.` : ""
        }`,
      };
    }
    case "season.opened":
      return { kind: "notice", text: `Säsong ${roman(Number(p.number))}: ${s(p.title)}. ${s(p.summary)}` };
    case "opening.new":
      return { kind: "notice", text: `${s(p.from)}: ${s(p.title)}. Se I natt.` };
    case "evidence.received":
      return { kind: "notice", text: `${cap(label(o, "from"))} har lämnat något till dig: ”${s(p.title)}”.` };
    case "offer.received":
      return {
        kind: "notice",
        text: `${cap(label(o, "from"))} ber dig förvara något. Villkoren står under Kontakter.`,
      };
    case "offer.answered":
      return {
        kind: "notice",
        text: `${cap(label(o, "from"))} har svarat på ert erbjudande${
          p.answer === "accepted"
            ? ": ja"
            : p.answer === "declined"
              ? ": nej"
              : p.answer === "countered"
                ? " med ett motkrav"
                : p.answer === "withdrawn"
                  ? ". Det är tillbakadraget"
                  : ""
        }.`,
      };
    case "offer.expired":
      return {
        kind: "notice",
        text: `${cap(label(o, "to"))} svarade aldrig. Erbjudandet har gått ut, och du har fortfarande det du ville lämna.`,
      };
    case "knowledge.shared":
      return { kind: "notice", text: `${cap(label(o, "from"))} berättade något för dig: ${s(p.title)}.` };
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
      // Ett slut utan egen text (äldre slut i Giovannikrönikan) säger bara att berättelsen är över.
      return {
        kind: "notice",
        text: s(p.text).trim() ? `${s(p.title)}: ${s(p.text)}` : `${s(p.title)} är över.`,
      };
    case "merit.decided":
      return {
        kind: "notice",
        text: p.approved
          ? `Spelledningen har godkänt ${meritName(s(p.id))}.`
          : `Spelledningen godkände inte ${meritName(s(p.id))}. Hör av dig om du vill byta.`,
      };
    case "discipline.mesmerize.took":
      return {
        kind: "power",
        text: `${cap(firstLabel(o))} ser in i dina ögon och tar emot orden. Det kommer att ske.`,
      };
    case "discipline.mesmerize.failed":
      return { kind: "power", text: `Orden når inte fram. ${cap(firstLabel(o))} blinkar och ser bort.` };
    case "discipline.mesmerize.felt":
      return {
        kind: "notice",
        text: `${cap(firstLabel(o))} talar lågt och dina tankar blir stilla: ”${s(p.text)}” Det känns som din egen vilja.`,
      };
    case "discipline.mesmerize.resisted":
      return {
        kind: "notice",
        text: `${cap(firstLabel(o))} ser dig i ögonen lite för länge. Något glider förbi.`,
      };
    case "discipline.mesmerize.witnessed":
      return {
        kind: "system",
        text: `${cap(nthLabel(o, 0))} och ${nthLabel(o, 1)} ser varandra i ögonen, alldeles stilla.`,
      };
    case "discipline.dread.took":
      return { kind: "power", text: `${cap(firstLabel(o))} viker undan för din blick.` };
    case "discipline.dread.failed":
      return { kind: "power", text: `${cap(firstLabel(o))} möter din blick utan att vika.` };
    case "discipline.dread.felt":
      return { kind: "notice", text: `Något i ${firstLabel(o)}s blick får dig att vilja backa undan.` };
    case "discipline.dread.resisted":
      return { kind: "notice", text: `${cap(firstLabel(o))} ser hårt på dig. Du står kvar.` };
    case "discipline.dread.witnessed":
      return {
        kind: "system",
        text: `${cap(nthLabel(o, 1))} tvekar och tar ett steg bakåt inför ${nthLabel(o, 0)}.`,
      };
    case "scenario.hook":
      return { kind: "notice", text: `${s(p.from)}: ${s(p.body)}` };
    case "scenario.started":
      return { kind: "notice", text: `${s(p.title)}. ${s(p.summary)}` };
    case "scenario.news":
      return { kind: "notice", text: s(p.text) };
    case "scenario.resolved":
      return {
        kind: "notice",
        text: `${s(p.title)} är avgjort. ${s(p.text)}${p.xp ? " Du bidrog och får 1 erfarenhetspoäng för berättelseavslut." : ""}`,
      };
    case "scenario.searched": {
      const found = Array.isArray(p.found) ? (p.found as { title?: string }[]) : [];
      return {
        kind: "notice",
        text: found.length
          ? `Du hittar något: ${found.map((f) => s(f.title)).join(", ")}. Det står under Tillhåll, Det du vet.`
          : "Du letar en timme utan att hitta något.",
      };
    }
    case "status.marker":
      return {
        kind: "notice",
        text: `${s(p.issuer)} kallar ${label(o, "subject")} ${p.positive ? "" : "för "}${s(p.label).toLowerCase()}: ${s(p.event)}`,
      };
    case "status.marker_you": {
      const change = Number(p.change);
      return {
        kind: "notice",
        text: `${s(p.issuer)} kallar dig ${s(p.label).toLowerCase()} inför hovet: ${s(p.event)}${
          change > 0 ? " Din Status stiger." : change < 0 ? " Din Status sjunker." : ""
        }`,
      };
    }
    case "status.prestige":
      return {
        kind: "notice",
        text:
          Number(p.delta) > 0
            ? "Din klans primogen ger dig sitt förtroende."
            : "Din klans primogen drar tillbaka sitt förtroende.",
      };
    case "court.appointed":
      return { kind: "notice", text: `Du har tillsatts som ${s(p.office)}.` };
    case "court.domain_decided":
      return {
        kind: "notice",
        text:
          p.decision === "denied"
            ? `${s(p.by)} avslår din begäran om ${s(p.area)}.${s(p.note) ? ` ”${s(p.note)}”` : ""}`
            : `${s(p.by)} erkänner ${s(p.area)} som din domän.${s(p.note) ? ` ”${s(p.note)}”` : ""}`,
      };
    case "boon.proposed":
      return {
        kind: "notice",
        text: `${cap(label(o, "from"))} föreslår en tjänsteskuld (${BOON[s(p.level)] ?? ""}): ${s(p.terms)} ${
          p.you_owe ? "Du skulle stå i skuld." : "Du skulle ha den till godo."
        }`,
      };
    case "boon.changed":
      return {
        kind: "notice",
        text: `${cap(label(o, "from"))} ${BOON_ACTION[s(p.action)] ?? "svarar"}: ${s(p.terms)}${s(p.text) ? ` ”${s(p.text)}”` : ""}`,
      };
    case "boon.transferred":
      return {
        kind: "notice",
        text: `${cap(label(o, "from"))} överlåter en tjänsteskuld till dig: ${s(p.terms)}`,
      };
    case "boon.witnessed":
      return {
        kind: "notice",
        text: p.accept
          ? `${cap(label(o, "harpy"))} bevittnar avtalet. Hovet erkänner det nu: ${s(p.terms)}`
          : `${cap(label(o, "harpy"))} avböjer att bevittna avtalet.`,
      };
    case "boon.timeout":
      return {
        kind: "notice",
        text: `${cap(label(o, "other"))} har inte svarat. Skulden är nu en fråga för hovet: ${s(p.terms)}`,
      };
    case "boon.timeout_you":
      return {
        kind: "notice",
        text: `Du svarade inte i tid. Skulden till ${label(o, "other")} är nu en fråga för hovet.`,
      };
    case "business.rumor":
      return {
        kind: "notice",
        text: p.named
          ? `Ditt namn nämns i samband med ${s(p.name)}. Någon har pratat.`
          : `Folk på ${s(p.name)} har börjat prata om att någon står bakom. Ännu nämns inget namn.`,
      };
    case "business.keeper":
    case "business.staff":
      return { kind: "notice", text: s(p.text) };
    case "inner.conviction":
      return { kind: "notice", text: s(p.text) };
    case "social.epithet":
      return { kind: "notice", text: s(p.text) };
    case "business.broke":
      return {
        kind: "notice",
        text: `${s(p.name)} har krympt. Människorna där orkar inte mer, och några har slutat.`,
      };
    case "business.challenged":
      return {
        kind: "notice",
        text: p.rival
          ? `En rival har fått syn på ${s(p.name)} och rör sig mot den: ${challengeName(p.kind)}. Det avgörs vid nästa kapitelskifte.`
          : `Någon rör sig mot ${s(p.name)}: ${challengeName(p.kind)}. Vem går inte att se. Det avgörs vid kapitelskiftet.`,
      };
    case "business.challenge_held":
      return { kind: "notice", text: `${s(p.name)} höll mot ${challengeName(p.kind)}.` };
    case "business.challenge_lost":
      return {
        kind: "notice",
        text: `${s(p.name)} höll inte mot ${challengeName(p.kind)}. ${CHALLENGE_LOST[s(p.kind)] ?? ""}`.trim(),
      };
    case "business.attack_won":
      return { kind: "notice", text: `Det gick. ${s(p.name)} gav efter för ${challengeName(p.kind)}.` };
    case "business.attack_failed":
      return { kind: "notice", text: `${s(p.name)} höll. Det du satte in är borta.` };
    case "empire.heat":
      return {
        kind: "notice",
        text:
          Number(p.heat) >= 9
            ? "Staden tittar på dig nu. Maskeraden är i fara, och något har redan gått sönder."
            : Number(p.heat) >= 7
              ? "Hovet har fått nys om dina rörelser. Folk frågar vem som står bakom."
              : Number(p.heat) >= 5
                ? "Du syns. Någon har börjat räkna vad du äger."
                : "Det pratas om dina rörelser.",
      };
    case "request.received":
      return {
        kind: "notice",
        text: `${cap(label(o, "from"))} ${p.kind === "vouch" ? "ber dig gå i god för hen" : "ber dig vittna"}. Svara under Kontakter.`,
      };
    case "request.answered": {
      const a = s(p.answer);
      return {
        kind: "notice",
        text: `${cap(label(o, "from"))} ${a === "accepted" ? "har sagt ja" : a === "declined" ? "har sagt nej" : a === "countered" ? "har ställt ett eget villkor" : "har dragit tillbaka sin begäran"}.`,
      };
    }
    case "request.expired":
      return { kind: "notice", text: `${cap(label(o, "to"))} svarade aldrig. Begäran gick ut.` };
    case "request.vouch_called":
      return {
        kind: "notice",
        text: `Du gick i god för ${label(o, "who")}, och hen höll inte. Harpyorna har noterat det, också om dig.`,
      };
    case "shadow.felt":
      return {
        kind: "notice",
        text: "Någon följde efter dig i natt. Du såg aldrig vem, men du kände blicken i nacken hela vägen.",
      };
    case "shadow.seen":
      return {
        kind: "notice",
        text: `${cap(label(o, "who"))} följde efter dig i natt. Du vände dig om och såg hen.`,
      };
    case "blackmail.received":
      return {
        kind: "notice",
        text: `${cap(label(o, "from"))} vet något om dig: ${s(p.secret).toLowerCase()}. Hen kräver ${s(p.amount)} K för att tiga. Svara under Kontakter.`,
      };
    case "blackmail.answered":
      return {
        kind: "notice",
        text: p.paid
          ? `${cap(label(o, "from"))} betalade ${s(p.amount)} K.`
          : `${cap(label(o, "from"))} vägrar betala. Du kan sprida det du vet.`,
      };
    case "blackmail.revealed":
      return {
        kind: "notice",
        text: `Det går ett rykte om dig i staden: ${s(p.secret).toLowerCase()}. Fler tittar åt ditt håll nu.`,
      };
    case "offer.betrayed":
      return {
        kind: "notice",
        text: `Det du lämnade hos ${label(o, "keeper")} finns inte där längre. Du hade skrivit: ”${s(p.terms)}”`,
      };
    case "offer.given":
      return {
        kind: "notice",
        text: `${cap(label(o, "from"))} har gett dig något som någon annan lämnade i förvar.`,
      };
    case "story.promise_kept":
      return { kind: "notice", text: `${s(p.text)} Du höll det.` };
    case "story.promise_renegotiated":
      return {
        kind: "notice",
        text: `${s(p.text)} Du sa i förväg att du inte kunde. Löftet står som omförhandlat.`,
      };
    case "hunt.clue":
      return { kind: "notice", text: `Du hittade en ledtråd i ${s(p.hunt)}: ${s(p.title)}.` };
    case "hunt.you_won":
      return {
        kind: "notice",
        text: `Du lämnade fram fyndet i ${s(p.hunt)}. ${s(p.giver)} har betalat: ${s(p.prize)}. Äran är givarens, men hovet vet vem som hittade det.`,
      };
    case "hunt.over":
      return { kind: "notice", text: `${s(p.hunt)} är över. Någon har lämnat fram det till ${s(p.giver)}.` };
    case "salon.invited":
      return {
        kind: "notice",
        text: `${cap(label(o, "host"))} har skrivit till dig: en inbjudan till ${s(p.title)}, natten den ${s(p.date)}. Svara under Hovet.`,
      };
    case "salon.held": {
      const away = Array.isArray(p.away) ? (p.away as string[]) : [];
      return {
        kind: "notice",
        text: `${s(p.title)} blev av. ${Number(p.came)} kom.${away.length ? ` Uteblev: ${away.join(", ")}.` : ""}`,
      };
    }
    case "salon.dead": {
      const away = Array.isArray(p.away) ? (p.away as string[]) : [];
      return {
        kind: "notice",
        text: `${s(p.title)} dog. Nästan ingen kom.${away.length ? ` Uteblev: ${away.join(", ")}.` : ""} Harpyorna har noterat det.`,
      };
    }
    case "salon.attended":
      return {
        kind: "notice",
        text: p.held
          ? `Du var på ${s(p.title)} hos ${label(o, "host")}. Det har setts.`
          : `Du var en av få på ${s(p.title)}. Salongen dog omkring er.`,
      };
    case "race.pledge_lost":
      return {
        kind: "notice",
        text: `Någon köpte över ett stöd du hade i loppet om ${s(p.title).toLowerCase()}. Rösten är inte din längre.`,
      };
    case "race.won":
      return { kind: "notice", text: `Loppet är avgjort. Du är ${s(p.title).toLowerCase()}.` };
    case "race.lost":
      return {
        kind: "notice",
        text: `Loppet om ${s(p.title).toLowerCase()} är avgjort, och det blev inte du. ${label(o, "winner")} fick det.`,
      };
    case "empire.tithe":
      return {
        kind: "notice",
        text: `Hovet tog ${money(p.amount)} K av det dina rörelser gav. Fursten tar tionde av det han vet om.`,
      };
    case "economy.upkeep_warning":
      return {
        kind: "notice",
        text: `Pengarna räcker inte till underhållet (${money(p.needed)} K, du har ${money(p.have)} K). Nästa kapitel börjar förvaltningen förfalla.`,
      };
    case "economy.upkeep_lapse":
      return {
        kind: "notice",
        text: "Underhållet uteblev igen. Dina domäner förfaller och kontrollen glider dig ur händerna.",
      };
    case "economy.gift":
      return {
        kind: "notice",
        text: `${cap(label(o, "from"))} ger dig ${Number(p.amount)} K.${s(p.note) ? ` ”${s(p.note)}”` : ""}`,
      };
    case "recognition.face":
      return {
        kind: "notice",
        text: `Du känner igen ansiktet. ${cap(label(o, "persona"))} kan vara samma person som ${label(o, "linked")}.`,
      };
    case "recognition.through_mask":
      return { kind: "notice", text: `Ansiktet är en mask. Bakom den anar du ${label(o, "linked")}.` };
    case "thread.invited":
      return {
        kind: "notice",
        text: `${cap(label(o, "from"))} bjuder in dig till ${s(p.name)}. Svara under Inkorg, Grupper.`,
      };
    case "thread.post":
      return { kind: "notice", text: `${cap(label(o, "author"))} skriver i ${s(p.name)}.` };
    case "event.answer":
      return {
        kind: "notice",
        text: `${cap(label(o, "from"))} svarar på ${s(p.title)}: ${
          p.status === "proxy" ? "skickar ett ombud" : `föreslår ${when(s(p.proposed_at))}`
        }.${s(p.note) ? ` ”${s(p.note)}”` : ""}`,
      };
    case "scene.invited":
      return { kind: "notice", text: `${cap(label(o, "from"))} vill att du kommer till ${s(p.place)}.` };
    case "scene.summary":
      return { kind: "notice", text: `Referat från ${s(p.place)}, av ${label(o, "author")}: ${s(p.body)}` };
    case "meeting.closed":
      return {
        kind: "notice",
        text: `Mötet på ${s(p.place)} är över. Skriv gärna ett referat till dem som var där.`,
      };
    case "trace.discovered":
      return {
        kind: "notice",
        text: `${p.hound ? "En av dina hundar" : "Dina vakter"} har sett tecken på ${TRACE[s(p.kind)] ?? "något"} i ${s(p.area)}. Det finns i ditt bevisarkiv.`,
      };
    case "court.wanted":
      return {
        kind: "notice",
        text: `${s(p.by)} efterlyser ${label(o, "persona")} (nivå ${Number(p.level)}): ${s(p.reason)}`,
      };
    case "sheriff.tip":
      return {
        kind: "notice",
        text: `Ett tips${p.from ? ` från ${label(o, "from")}` : ", utan avsändare"}: ${s(p.body)}`,
      };
    case "court.summons":
      return {
        kind: "notice",
        text: `${s(p.by)} kallar dig till förhör: ${s(p.reason)} Svara under Hov inom två nätter.`,
      };
    case "court.summons_answered":
      return { kind: "notice", text: `${cap(label(o, "who"))} har svarat på din kallelse: ”${s(p.text)}”` };
    case "court.summons_ignored":
      return {
        kind: "notice",
        text: `${cap(label(o, "who"))} infann sig inte. Uteblivandet är ett brott i sig.`,
      };
    case "court.summons_missed":
      return { kind: "notice", text: "Du svarade inte på kallelsen i tid. Hovet ser det som ett brott." };
    case "court.audience_decided":
      return {
        kind: "notice",
        text: `${s(p.by)} ${p.decision === "denied" ? "avböjer din begäran om audiens" : "tar emot dig i audiens"}.${s(p.note) ? ` ”${s(p.note)}”` : ""}`,
      };
    case "court.accusation_decided":
      return {
        kind: "notice",
        text: `${s(p.by)} har prövat anklagelsen mot dig: ${p.decision === "denied" ? "den ogillas" : "du fälls"}.${s(p.note) ? ` ”${s(p.note)}”` : ""}`,
      };
    case "court.accusation_outcome":
      return {
        kind: "notice",
        text: `${s(p.by)} har prövat din anklagelse mot ${label(o, "who")}: ${p.decision === "denied" ? "ogillad" : "fälld"}.${s(p.note) ? ` ”${s(p.note)}”` : ""}`,
      };
    case "scene.side_room_invite":
      return {
        kind: "notice",
        text: `${cap(label(o, "persona_id"))} vill dra sig undan med dig till ${s(p.room)}. Svara överst i scenen.`,
      };
    case "scene.side_room_declined":
      return {
        kind: "system",
        text: `${cap(label(o, "persona_id"))} vill inte följa med till ${s(p.room)}.`,
      };
    case "conflict.started":
      return {
        kind: "power",
        text: `${cap(label(o, "a"))} går till anfall mot ${label(o, "b")}.`,
      };
    case "conflict.turn": {
      // Loggen har platshållare för de två. Var och en läser den med sina egna namn på dem.
      const a = label(o, "a");
      const b = label(o, "b");
      const lines = Array.isArray(p.lines) ? (p.lines as unknown[]).filter((x) => typeof x === "string") : [];
      const text = (lines as string[])
        .filter((l) => !l.startsWith("Tur "))
        .map((l) => cap(l.replaceAll("⟨a⟩", a).replaceAll("⟨b⟩", b)))
        .join(" ");
      return { kind: "power", text: `Tur ${String(p.turn ?? "")}. ${text}` };
    }
    case "scene.withdrew":
      return {
        kind: "system",
        text: `${o.shown_persona_ids.map((_, i) => nthLabel(o, i)).join(", ")} drar sig undan till ${s(p.room)}.`,
      };
    case "scene.in_side_room":
      return {
        kind: "system",
        text: `Ni är i ${s(p.room)}. Det som sägs här hörs inte i rummet ni lämnade.`,
      };
    case "story.later":
      return { kind: "notice", text: `${s(p.title)}: ${s(p.text)}` };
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

const TRAIT: Record<string, string> = { humanity: "Mänsklighet", willpower: "Vilja" };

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

const BOON: Record<string, string> = {
  trivial: "trivial",
  minor: "mindre",
  major: "större",
  life: "livstjänst",
};
const BOON_ACTION: Record<string, string> = {
  accept: "bekräftar avtalet",
  decline: "avböjer avtalet",
  invoke: "åberopar skulden",
  fulfil: "infriar skulden",
  offer_equivalent: "föreslår en likvärdig tjänst",
  dispute: "bestrider skulden",
  refuse: "vägrar infria skulden",
  confirm_paid: "bekräftar att skulden är betald",
  forgive: "efterskänker skulden",
  transfer: "överlåter skulden",
};

/** Hundradelar som kronor med en decimal, till exempel 540 → "5,4". */
export function money(v: unknown): string {
  const n = Number(v) / 100;
  return Number.isInteger(n) ? String(n) : n.toFixed(1).replace(".", ",");
}

const TRACE: Record<string, string> = {
  witness: "ett vittne",
  recording: "en inspelning",
  poaching: "tjuvjakt",
  vessel_harmed: "ett skadat byte",
  vessel_dead: "ett dött byte",
  elysium_peace_breach: "brott mot Elysiums frid",
  seal_broken: "ett brutet sigill",
  summons_ignored: "en kallelse som inte besvarats",
};
