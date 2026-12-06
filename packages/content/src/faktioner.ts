/**
 * Grupperingarna i Vinterhamn: vad som sägs och vad som är. Efter Berlin by Night, där varje koterie har ett
 * mål som syns och ett verkligt mål, och en tavla över vad de mäktiga tycker om varandra.
 *
 * Det här är serverns innehåll. Webben får bara det rollen har låst upp, genom characters/factions:
 *   - Anar: rollen har mött någon i gruppen. Hon ser namnet, det som sägs och de medlemmar hon har mött.
 *   - Misstänker: hon har mött två i gruppen, eller vet något som pekar (hints). Hon ser misstanken.
 *   - Vet: hon har det som visar sanningen (truth), säkert. Hon ser det verkliga målet.
 *
 * Kunskapen är vanliga kunskapsposter (knowledge_item), så den kan berättas vidare och bli mindre säker på vägen.
 */

export interface Faction {
  slug: string;
  name: string;
  kind: "hov" | "krets" | "nätverk" | "ställe";
  /** Bifigurerna i gruppen. Bara de rollen har mött visas. */
  members: readonly string[];
  meets: string;
  /** Det som sägs i Elysium och på gatan. */
  said: string;
  /** Misstanken, för den som har sett tillräckligt. */
  suspicion: string;
  /** Kunskapsnycklar som räcker för att misstänka. */
  hints: readonly string[];
  /** Kunskapsnycklar som tillsammans visar sanningen. Säker kunskap om alla krävs. */
  truthKeys: readonly string[];
  truth: string;
}

export const FACTIONS: readonly Faction[] = [
  {
    slug: "hovet",
    name: "Hovet",
    kind: "hov",
    members: ["agnes-wrede", "carl-holm", "ruth", "tove-svarte", "alva-hed"],
    meets: "Trapphallen på Stadsmuseet",
    said: "Fursten, hennes ämbeten och Elysium. Traditionerna och freden i Vinterhamn.",
    suspicion: "Seneschalen och sheriffen drar åt olika håll, och fursten gör ingenting åt det.",
    hints: ["hovet.holm-dorren", "hovet.ruth-inte-hos-mig", "faktion.hovet"],
    truthKeys: ["faktion.hovet"],
    truth:
      "Agnes Wrede styr genom att låta Carl Holm och Ruth bevaka varandra. Så länge de gör det, bevakar ingen av dem henne.",
  },
  {
    slug: "seneschalens-krets",
    name: "Seneschalens krets",
    kind: "krets",
    members: ["carl-holm", "alva-hed"],
    meets: "Seneschalens rum bakom sidodörren på Stadsmuseet",
    said: "Seneschalen sköter hovets dagliga ordning. Alva Hed ska bli härold och presentera de nya.",
    suspicion: "Alva Hed bär brev åt Carl Holm, och han vet saker innan någon har sagt dem.",
    hints: ["fe.alvas-brev", "hovet.holm-vet-for-mycket", "hovet.holm-dorren"],
    truthKeys: ["kap.gra-rocken-holm", "hovet.holm-dorren"],
    truth:
      "Carl Holm arbetar mot sheriffen. Han lät Annika Salo komma in mitt i Ruths tal, och mannen i grå rock har sin väg in genom hans sidodörr.",
  },
  {
    slug: "sheriffen-och-hamnen",
    name: "Sheriffen och hamnen",
    kind: "nätverk",
    members: ["ruth", "annika-salo"],
    meets: "Ingenstans där någon ser dem tillsammans",
    said: "Sheriffen håller Maskeraden hel i hamnen. Hamninspektionen sköter sitt.",
    suspicion: "Ruth och hamninspektören Annika Salo känner varandra bättre än de låtsas.",
    hints: ["hovet.ruth-och-annika", "kaj4.ruth-erkanner"],
    truthKeys: ["hovet.ruth-och-annika", "kaj4.ruth-erkanner"],
    truth:
      "Det var Ruth som sköts vid kaj 4, och hon rapporterade det aldrig. Annika Salo är hennes sedan länge: därför tiger hamnen när sheriffen behöver det.",
  },
  {
    slug: "sista-skiftet",
    name: "Sista Skiftet",
    kind: "ställe",
    members: ["nadja"],
    meets: "Sista Skiftet i Söderport",
    said: "Ett ställe för vampyrer utan nätverk vid hovet. Nadja frågar inte vem man är.",
    suspicion: "Nadja ser mot dörren varje gång den går upp. Hon väntar på någon hon är rädd för.",
    hints: ["nadja.vantar-pa-nagon", "nadja.kuvertet"],
    truthKeys: ["tove.den-strukne"],
    truth:
      "Någon som ströks ur Elysiums bok för fyrtio år sedan kan ha kommit tillbaka. Nadja varnade Tove i ett förseglat brev, och hon samlar vänner bland de nya innan det händer.",
  },
];

/** En relation sedd från den ena: vad som syns, och vad den som vet vet. */
export interface Bond {
  from: string;
  to: string;
  said: string;
  truthKeys: readonly string[];
  truth: string;
}

export const BONDS: readonly Bond[] = [
  {
    from: "agnes-wrede",
    to: "carl-holm",
    said: "Fursten litar på sin seneschal.",
    truthKeys: ["faktion.hovet"],
    truth: "Hon låter honom tro att han är oumbärlig, och håller honom sysselsatt med Ruth.",
  },
  {
    from: "carl-holm",
    to: "ruth",
    said: "Kollegialt, i hovets ton.",
    truthKeys: ["hovet.holm-dorren"],
    truth: "Han lät Annika Salo komma in mitt i Ruths tal, för att alla skulle se sheriffen tystna.",
  },
  {
    from: "ruth",
    to: "carl-holm",
    said: "Lojal mot seneschalen.",
    truthKeys: ["hovet.ruth-inte-hos-mig"],
    truth: "Hon säger en sak enskilt och en annan i rummet han leder. Hon litar inte på det rummet.",
  },
  {
    from: "ruth",
    to: "annika-salo",
    said: "Fru Salo, en tjänsteman bland andra.",
    truthKeys: ["hovet.ruth-och-annika"],
    truth: "De känner varandra väl. Ruth använder efternamnet för att ingen ska förstå det.",
  },
  {
    from: "alva-hed",
    to: "carl-holm",
    said: "Den blivande härolden visar seneschalen den respekt han har rätt till.",
    truthKeys: ["fe.alvas-brev"],
    truth: "Alva bär hans förseglade brev, och han vet namn innan de har sagts.",
  },
  {
    from: "tove-svarte",
    to: "alva-hed",
    said: "Elysiums väktare håller avstånd till alla.",
    truthKeys: ["faktion.tove-om-alva"],
    truth: "Tove tycker att Alva pratar för mycket, men respekterar att hon aldrig glömmer en skuld.",
  },
  {
    from: "nadja",
    to: "tove-svarte",
    said: "Krögaren och väktaren har inget med varandra att göra.",
    truthKeys: ["tove.den-strukne"],
    truth: "Nadja varnar Tove i förseglade brev. De delar en rädsla som är fyrtio år gammal.",
  },
];

export const factionBySlug = (slug: string) => FACTIONS.find((f) => f.slug === slug);

export type FactionLevel = 0 | 1 | 2 | 3;

/**
 * Hur mycket en roll vet om en grupp. `met` är bifigurerna hon har mött, `known` hennes kunskapsposter med
 * säkerhet. Säker kunskap om alla sanningsnycklar ger Vet; annars räcker två mötta eller en ledtråd för Misstänker.
 */
export function factionLevel(
  f: Faction,
  met: ReadonlySet<string>,
  known: ReadonlyMap<string, string>,
): FactionLevel {
  const seen = f.members.filter((m) => met.has(m)).length;
  if (f.truthKeys.every((k) => known.get(k) === "säker")) return 3;
  if (seen === 0 && !f.hints.some((k) => known.has(k))) return 0;
  if (seen >= 2 || f.hints.some((k) => known.has(k)) || f.truthKeys.some((k) => known.has(k))) return 2;
  return 1;
}

/** En relation syns när rollen har mött båda; sanningen när hon vet säkert. */
export function bondLevel(b: Bond, met: ReadonlySet<string>, known: ReadonlyMap<string, string>) {
  if (!met.has(b.from) || !met.has(b.to)) return 0;
  if (b.truthKeys.every((k) => known.get(k) === "säker")) return 2;
  return 1;
}
