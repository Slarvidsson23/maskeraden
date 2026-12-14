/**
 * Erfarenheten i Giovannikrönikan (planen 14 december). Varje huvudscen som spelas till slut ger en poäng, och
 * slutet på en del ger tre. Insikter, att stå emot till ett pris och att be om nåd för andra står i scenerna själva
 * (effekten xp); spelservern räknar taket per del och ger samma källa bara en gång.
 *
 * Nätterna emellan ger ingen poäng bara för att de spelas: de är val om hur rollen använder sin tid, och det de ger
 * står i scenen.
 */
import {
  type Effect,
  type Outcome,
  partOfEra,
  type Story,
  type XpReason,
} from "../../../rules-engine/src/index.ts";

/**
 * Val i scenerna som ger erfarenhet: insikt, att stå emot till ett pris eller att be om nåd för andra. Nyckeln är
 * berättelse/nod/val, eventuellt med utfallet (success, failure, auto) sist när bara ett av dem räknas.
 */
export const ERFARENHET: Readonly<Record<string, { reason: XpReason; note: string }>> = {
  // Del I
  "middagen/vadjan/be-for-gasterna": { reason: "mercy", note: "Bad om nåd för de andra gästerna." },
  "borgen/forhoret/medfangarna": { reason: "mercy", note: "Bad för medfångarna inför Grundarna." },
  "lejonet/bakhallet/clement/success": { reason: "mercy", note: "Räddade broder Clement." },
  "lejonet/klostret/varna": { reason: "stand", note: "Varnade klostret, mot Hardestadts vilja." },
  "skuggan-av-en-gast/skogen/sta-for": { reason: "stand", note: "Tog Lothars slag i Dorottyas ställe." },
  "forsta-hungern/byn/avsta": { reason: "stand", note: "Gick hungrig hellre än att röra någon." },
  "forsta-hungern/drickandet/sluta/success": { reason: "stand", note: "Slet sig loss i den första hungern." },
  "lothars-jakt/duvan/hall": { reason: "insight", note: "Fick veta vad duvan är." },
  "lothars-jakt/duvan-svek/lamna-ut": { reason: "insight", note: "Fick veta vad duvan är." },
  "mariannas-tystnad/blodet/ga": { reason: "insight", note: "Fick veta vad duvan är, genom Mariannas blod." },
  "katakomberna/riddaren/ga-vidare": {
    reason: "insight",
    note: "Förstod vad Japheth hade gjort med riddarna.",
  },
  "katakomberna/riddaren/vila/success": { reason: "insight", note: "Gav en död riddare vila." },
  "hemma/mihai/varna": { reason: "mercy", note: "Varnade byn för det som kommer efter." },
  // Del II
  "fangarna/profetian/ga": { reason: "insight", note: "Hörde Theophanas profetia om tjuven." },
  "bokbindaren/bladet/behalla": { reason: "insight", note: "Såg Lilit i marginalen." },
  "pestgroparna/huset/ut": { reason: "mercy", note: "Tog en frisk man ut ur ett pesthus." },
  "den-gamle-kusken/stallet/lata": { reason: "stand", note: "Lät Roderigo dö som människa." },
  // Del III
  "skuggriket/skarvan/befria/success": { reason: "stand", note: "Bröt Giovannis kedjor kring en själ." },
  "en-fest-for-spoken/salen/lyssna/success": {
    reason: "insight",
    note: "Hörde de döda tala om Camdens karta.",
  },
  "lilims-natt/kallaren/betrakta": { reason: "insight", note: "Såg Lilims rit och förstod den." },
  "den-hangde-mannen/lagret/bannlysa/success": { reason: "stand", note: "Stod emot den hängde mannen." },
  "claudius-aterkomst/erbjudandet/flickan/success": {
    reason: "mercy",
    note: "Tog Mary Kettle ur Claudius hus.",
  },
  "bikten-i-sacred-heart/kyrkan/varna": {
    reason: "mercy",
    note: "Varnade fader Coughlin för Dunsirns folk.",
  },
  // Del IV
  "kretsen/matchen/sluta": { reason: "mercy", note: "Höjde handen och lät Sal Benedetto leva." },
  "agnes/koket/slappa": { reason: "mercy", note: "Gav Agnes mannen tillbaka." },
  "reginalds-skugga/trappan/bannlys/success": { reason: "stand", note: "Drev skuggan ur Reginald." },
  "den-gamla-i-north-end/lagenheten/lyssna": { reason: "insight", note: "Lät Rosa minnas 1929." },
  "ladorna-i-hamnen/kappan/ta": { reason: "insight", note: "Hittade Japheths kappa." },
};

function tagg(
  o: Outcome | undefined,
  key: string,
  outcome: string,
  part: 1 | 2 | 3 | 4,
): Outcome | undefined {
  const t = ERFARENHET[`${key}/${outcome}`] ?? ERFARENHET[key];
  if (!o || !t) return o;
  return {
    ...o,
    effects: [...(o.effects ?? []), { type: "xp", reason: t.reason, source: key, part, note: t.note }],
  };
}

function slut(o: Outcome | undefined, story: Story, part: 1 | 2 | 3 | 4): Outcome | undefined {
  if (!o) return o;
  const extra: Effect[] = [];
  if (o.next === "END" && !story.night && !story.travel)
    extra.push({ type: "xp", reason: "story", source: story.id, part, note: story.title });
  // Delen förseglas ibland en sida före slutet (del IV), så det är förseglingen som räknas, inte sidans slut.
  if ((o.effects ?? []).some((e) => e.type === "legacy_seal"))
    extra.push({
      type: "xp",
      reason: "part",
      source: `del-${part}`,
      part,
      note: `Del ${["I", "II", "III", "IV"][part - 1]} är slut.`,
    });
  return extra.length ? { ...o, effects: [...(o.effects ?? []), ...extra] } : o;
}

/** Lägger till erfarenheten för avslutade berättelser och delar. */
export function medErfarenhet(stories: readonly Story[]): Story[] {
  return stories.map((s) => {
    const part = partOfEra(s.era);
    if (!part) return s;
    return {
      ...s,
      nodes: Object.fromEntries(
        Object.entries(s.nodes).map(([id, n]) => [
          id,
          {
            ...n,
            choices: n.choices.map((c) => ({
              ...c,
              outcomes: {
                ...(c.outcomes.success
                  ? {
                      success: slut(
                        tagg(c.outcomes.success, `${s.id}/${id}/${c.id}`, "success", part),
                        s,
                        part,
                      ),
                    }
                  : {}),
                ...(c.outcomes.failure
                  ? {
                      failure: slut(
                        tagg(c.outcomes.failure, `${s.id}/${id}/${c.id}`, "failure", part),
                        s,
                        part,
                      ),
                    }
                  : {}),
                ...(c.outcomes.botch
                  ? { botch: slut(tagg(c.outcomes.botch, `${s.id}/${id}/${c.id}`, "botch", part), s, part) }
                  : {}),
                ...(c.outcomes.auto
                  ? { auto: slut(tagg(c.outcomes.auto, `${s.id}/${id}/${c.id}`, "auto", part), s, part) }
                  : {}),
              },
              ...(c.beast ? { beast: { ...c.beast, outcome: slut(c.beast.outcome, s, part)! } } : {}),
            })),
          },
        ]),
      ),
    };
  });
}
