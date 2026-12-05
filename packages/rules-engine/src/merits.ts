/**
 * Merits och Flaws (V20 kap. 9). Katalogen är ett första urval för piloten. Kostnaderna ska stämmas
 * av mot den tryckta boken (V20 s. 479–493). En Merit eller Flaw utan automatisk effekt i motorn
 * går till spelledarens bedömningskö (`st: true`).
 */

export type MeritKind = "merit" | "flaw";

export interface MeritInfo {
  id: string;
  kind: MeritKind;
  name: string;
  /** Kostnad (Merit) eller freebies som ges (Flaw). */
  points: number;
  group: "physical" | "mental" | "social" | "supernatural";
  /** Kort förklaring på svenska. */
  text: string;
  /** Kräver spelledarens bedömning: effekten finns inte automatiskt i motorn än. */
  st: boolean;
  /** Klaner som inte får välja den. */
  excludedClans?: readonly string[];
}

const m = (
  id: string,
  kind: MeritKind,
  name: string,
  points: number,
  group: MeritInfo["group"],
  text: string,
  st = true,
  excludedClans?: string[],
): MeritInfo => ({ id, kind, name, points, group, text, st, excludedClans });

export const MERITS: readonly MeritInfo[] = [
  m("acute_sense", "merit", "Acute Sense", 1, "physical", "Ett sinne är ovanligt skarpt."),
  m("eat_food", "merit", "Eat Food", 1, "physical", "Du kan äta mat och låtsas vara levande vid ett bord."),
  m(
    "blush_of_health",
    "merit",
    "Blush of Health",
    2,
    "physical",
    "Du ser levande ut, även när du inte anstränger dig.",
    true,
    ["nosferatu"],
  ),
  m(
    "efficient_digestion",
    "merit",
    "Efficient Digestion",
    3,
    "physical",
    "Du får ut mer av varje blodpoäng.",
  ),
  m(
    "common_sense",
    "merit",
    "Common Sense",
    1,
    "mental",
    "Spelledaren varnar dig när du är på väg att göra något dumt.",
  ),
  m("concentration", "merit", "Concentration", 1, "mental", "Du låter dig inte distraheras."),
  m("light_sleeper", "merit", "Light Sleeper", 2, "mental", "Du vaknar när något händer under dagen."),
  m("iron_will", "merit", "Iron Will", 3, "mental", "Din vilja är svår att böja, även för Dominate."),
  m("natural_linguist", "merit", "Natural Linguist", 2, "mental", "Du lär dig språk lätt."),
  m(
    "code_of_honor",
    "merit",
    "Code of Honor",
    2,
    "social",
    "Du har en egen hederskodex som skyddar din vilja.",
  ),
  m("clan_friendship", "merit", "Clan Friendship", 3, "social", "En annan klan ser vänligt på dig."),
  m(
    "lucky",
    "merit",
    "Lucky",
    3,
    "supernatural",
    "Tre gånger per kapitel kan du slå om ett misslyckat slag.",
  ),

  m("nightmares", "flaw", "Nightmares", 1, "mental", "Du drömmer om det du gjort, och vaknar orolig."),
  m(
    "prey_exclusion",
    "flaw",
    "Prey Exclusion",
    1,
    "mental",
    "Det finns en sorts människor du vägrar dricka från.",
  ),
  m("shy", "flaw", "Shy", 1, "social", "Du har svårt att tala inför andra."),
  m("overconfident", "flaw", "Overconfident", 1, "mental", "Du tror att du klarar allt."),
  m(
    "dark_secret",
    "flaw",
    "Dark Secret",
    1,
    "social",
    "Du bär på en hemlighet som skulle skada dig om den kom ut.",
  ),
  m("sires_resentment", "flaw", "Sire's Resentment", 1, "social", "Din sire hatar dig och vill dig illa."),
  m("deep_sleeper", "flaw", "Deep Sleeper", 1, "physical", "Det är svårt att väcka dig under dagen."),
  m("short_fuse", "flaw", "Short Fuse", 2, "mental", "Du har lätt för att tappa kontrollen."),
  m("vengeful", "flaw", "Vengeful", 2, "mental", "Du kan inte låta en oförrätt vara."),
  m("clan_enmity", "flaw", "Clan Enmity", 2, "social", "En annan klan ser dig som en fiende."),
  m("notoriety", "flaw", "Notoriety", 3, "social", "Ditt rykte är dåligt bland de odöda."),
  m("haunted", "flaw", "Haunted", 3, "supernatural", "Något från andra sidan följer dig."),
  m("hunted", "flaw", "Hunted", 4, "supernatural", "En jägare är på dina spår och vet vad du är."),
];

export const MAX_FLAW_POINTS = 7;

export function meritInfo(id: string): MeritInfo | undefined {
  return MERITS.find((x) => x.id === id);
}

export interface MeritReport {
  meritCost: number;
  flawBonus: number;
  issues: { field: string; message: string }[];
  /** Valen som spelledaren ska bedöma. */
  stRequired: string[];
}

export function evaluateMerits(
  merits: readonly string[],
  flaws: readonly string[],
  clan: string,
): MeritReport {
  const issues: MeritReport["issues"] = [];
  let meritCost = 0;
  let flawPoints = 0;
  const stRequired: string[] = [];
  const seen = new Set<string>();
  for (const id of [...merits, ...flaws]) {
    if (seen.has(id)) issues.push({ field: `merits.${id}`, message: "Samma val två gånger." });
    seen.add(id);
  }
  for (const id of merits) {
    const info = meritInfo(id);
    if (!info || info.kind !== "merit") {
      issues.push({ field: `merits.${id}`, message: "Okänd Merit." });
      continue;
    }
    if (info.excludedClans?.includes(clan))
      issues.push({ field: `merits.${id}`, message: `${info.name} går inte för din klan.` });
    meritCost += info.points;
    if (info.st) stRequired.push(id);
  }
  for (const id of flaws) {
    const info = meritInfo(id);
    if (!info || info.kind !== "flaw") {
      issues.push({ field: `flaws.${id}`, message: "Okänd Flaw." });
      continue;
    }
    flawPoints += info.points;
    if (info.st) stRequired.push(id);
  }
  if (flawPoints > MAX_FLAW_POINTS)
    issues.push({
      field: "flaws",
      message: `Flaws ger högst ${MAX_FLAW_POINTS} freebies. Du har valt ${flawPoints}.`,
    });
  return { meritCost, flawBonus: Math.min(flawPoints, MAX_FLAW_POINTS), issues, stRequired };
}
