/**
 * Epoker: tiden en krönika utspelar sig i. Epoken bestämmer vilka moduler som finns (telefonen, tidningen, valutan,
 * rörelserna, hovet, jakten, kalendern) och vilka förmågor rollformuläret har. Krönikans regelprofil börjar som
 * epokens moduler och kan sedan ändras för just den krönikan (Teknisk specifikation: Giovannikrönikan, Epoker och
 * världsmallar).
 *
 * Förmågenycklarna är stabila: samma nyckel betyder samma sak i alla epoker. Epoken bestämmer bara om förmågan
 * finns och vad den heter. Vinterhamn ("nutid") har exakt förmågorna i ABILITY_GROUPS.
 */
import { ABILITY_GROUPS, type AbilityGroup, TRAIT_LABEL } from "./catalog.ts";
import type { Story, TraitRef } from "./story.ts";

export const ERA_IDS = ["nutid", "1444", "1666", "1848", "1929"] as const;
export type EraId = (typeof ERA_IDS)[number];

/** Modulerna en krönika kan ha. false betyder att modulen är avstängd. */
export interface RuleModules {
  /** Telefonen. Av: bud och brev i stället. */
  phone: boolean;
  /** Nyhetsflödet: stadens tidning, skvaller på värdshuset eller pamfletter. */
  news: "tidning" | "skvaller" | "pamfletter" | false;
  /** Valutan som visas: kronor (K), dukater, pund eller dollar. */
  currency: "K" | "dukater" | "pund" | "dollar";
  /** Rörelser (verksamheter). */
  businesses: boolean;
  /** Hovet och ämbetsvalen. */
  court: boolean;
  /** Jaktmarker och Exponering. */
  hunting: boolean;
  /** Kalendern: veckor med Elysium, eller akter och dagar. */
  calendar: "veckor" | "akter";
}

export const MODULE_KEYS = [
  "phone",
  "news",
  "currency",
  "businesses",
  "court",
  "hunting",
  "calendar",
] as const satisfies readonly (keyof RuleModules)[];

/** Förmågor som bara finns i äldre epoker. Nycklarna följer samma form som i ABILITY_GROUPS; namnen står i TRAIT_LABEL. */
export const ERA_ABILITY_GROUPS = {
  skills: ["ride", "archery"],
  knowledges: ["theology", "linguistics"],
} as const satisfies Partial<Record<AbilityGroup, readonly string[]>>;

export interface EraInfo {
  id: EraId;
  name: string;
  /** Året krönikan börjar, för datum i texterna. */
  year: number;
  modules: RuleModules;
  /** Förmågorna som finns, per grupp, i formulärets ordning. */
  abilities: Record<AbilityGroup, readonly string[]>;
  /** Namn som skiljer sig från förmågans vanliga namn i den här epoken. */
  abilityNames?: Record<string, string>;
}

const without = (list: readonly string[], drop: readonly string[]) => list.filter((k) => !drop.includes(k));

export const ERAS: Record<EraId, EraInfo> = {
  nutid: {
    id: "nutid",
    name: "Nutid",
    year: 2026,
    modules: {
      phone: true,
      news: "tidning",
      currency: "K",
      businesses: true,
      court: true,
      hunting: true,
      calendar: "veckor",
    },
    abilities: ABILITY_GROUPS,
  },
  "1444": {
    id: "1444",
    name: "Senmedeltid",
    year: 1444,
    modules: {
      phone: false,
      news: "skvaller",
      currency: "dukater",
      businesses: false,
      court: false,
      // Mallarna har inga jaktmarker: blodet kommer ur berättelserna (G9, provspelet 13 december).
      hunting: false,
      calendar: "akter",
    },
    abilities: {
      talents: ABILITY_GROUPS.talents,
      skills: [...without(ABILITY_GROUPS.skills, ["drive", "firearms"]), ...ERA_ABILITY_GROUPS.skills],
      knowledges: [
        ...without(ABILITY_GROUPS.knowledges, ["computer", "technology"]),
        ...ERA_ABILITY_GROUPS.knowledges,
      ],
    },
  },
  "1666": {
    id: "1666",
    name: "Tidigmodern tid",
    year: 1666,
    modules: {
      phone: false,
      news: "pamfletter",
      currency: "pund",
      businesses: false,
      court: false,
      hunting: false,
      calendar: "akter",
    },
    abilities: {
      talents: ABILITY_GROUPS.talents,
      skills: [...ABILITY_GROUPS.skills, ...ERA_ABILITY_GROUPS.skills],
      knowledges: [
        ...without(ABILITY_GROUPS.knowledges, ["computer", "technology"]),
        ...ERA_ABILITY_GROUPS.knowledges,
      ],
    },
  },
  // Del III: London 1848 och Egypten 1882. Ångmaskiner och järnvägar, men inga datorer och ingen elektronik.
  "1848": {
    id: "1848",
    name: "Viktoriansk tid",
    year: 1848,
    modules: {
      phone: false,
      news: "pamfletter",
      currency: "pund",
      businesses: false,
      court: false,
      hunting: false,
      calendar: "akter",
    },
    abilities: {
      talents: ABILITY_GROUPS.talents,
      skills: [...ABILITY_GROUPS.skills, ...ERA_ABILITY_GROUPS.skills],
      knowledges: [
        ...without(ABILITY_GROUPS.knowledges, ["computer", "technology"]),
        ...ERA_ABILITY_GROUPS.knowledges,
      ],
    },
  },
  // Del IV: Boston 1929–1999. Telefoner och bilar, sedan flyg och datorer; krönikan följer en stad i sjuttio år.
  "1929": {
    id: "1929",
    name: "Nittonhundratalet",
    year: 1929,
    modules: {
      phone: false,
      news: "tidning",
      currency: "dollar",
      businesses: false,
      court: false,
      hunting: false,
      calendar: "akter",
    },
    abilities: {
      talents: ABILITY_GROUPS.talents,
      skills: ABILITY_GROUPS.skills,
      knowledges: ABILITY_GROUPS.knowledges,
    },
  },
};

export function isEraId(x: unknown): x is EraId {
  return typeof x === "string" && (ERA_IDS as readonly string[]).includes(x);
}

/** Epoken, eller nutid för en okänd eller saknad epok (krönikor från före epokerna). */
export function eraOf(id: string | null | undefined): EraInfo {
  return isEraId(id) ? ERAS[id] : ERAS.nutid;
}

/** Alla förmågenycklar som finns i epoken. */
export function eraAbilities(era: EraId): readonly string[] {
  return Object.values(ERAS[era].abilities).flat();
}

export function abilityInEra(key: string, era: EraId): boolean {
  return eraAbilities(era).includes(key);
}

/** Förmågans namn i epoken, på svenska. */
export function abilityName(key: string, era: EraId): string {
  return ERAS[era].abilityNames?.[key] ?? TRAIT_LABEL[key] ?? key;
}

/**
 * Krönikans moduler: epokens moduler med krönikans egna ändringar ovanpå. Okända nycklar och värden av fel typ
 * ignoreras, så att en trasig rad i databasen aldrig slår på något epoken inte har.
 */
export function modulesFor(
  era: EraId,
  overrides: Partial<Record<string, unknown>> | null | undefined,
): RuleModules {
  const base = ERAS[era].modules;
  const out: RuleModules = { ...base };
  if (!overrides) return out;
  for (const key of MODULE_KEYS) {
    const v = overrides[key];
    if (v === undefined) continue;
    if (typeof base[key] === "boolean" ? typeof v === "boolean" : typeof v === "string" || v === false) {
      (out as unknown as Record<string, unknown>)[key] = v;
    }
  }
  return out;
}

/** Är modulen påslagen? Värden som inte är false räknas som på (till exempel news: "skvaller"). */
export function moduleOn(modules: RuleModules, key: keyof RuleModules): boolean {
  return modules[key] !== false;
}

/** Varje egenskap en berättelse slår eller kräver, med var den står. */
function traitRefsOf(story: Story): { ref: TraitRef; where: string }[] {
  const out: { ref: TraitRef; where: string }[] = [];
  const fromConditions = (conds: unknown, where: string) => {
    const walk = (c: unknown) => {
      if (!c || typeof c !== "object") return;
      if (Array.isArray(c)) return c.forEach(walk);
      const o = c as Record<string, unknown>;
      if (o.type === "trait" && typeof o.ref === "string") out.push({ ref: o.ref as TraitRef, where });
      for (const v of Object.values(o)) if (v && typeof v === "object") walk(v);
    };
    walk(conds);
  };
  fromConditions(story.requires, `${story.id}: villkor`);
  for (const [nodeId, node] of Object.entries(story.nodes)) {
    for (const choice of node.choices) {
      const where = `${story.id}/${nodeId}/${choice.id}`;
      for (const ref of choice.roll?.pool ?? []) out.push({ ref, where });
      fromConditions(choice.requires, where);
    }
  }
  return out;
}

/**
 * Förmågor som berättelsen använder men som inte finns i epoken. En berättelse i 1444 som slår Datorer ger ett
 * problem. Bara förmågor kontrolleras; egenskaper, discipliner och dygder är desamma i alla epoker.
 */
export function storyEraProblems(story: Story, era: EraId): string[] {
  return traitRefsOf(story)
    .filter(({ ref }) => ref.startsWith("abilities."))
    .filter(({ ref }) => !abilityInEra(ref.slice("abilities.".length), era))
    .map(
      ({ ref, where }) =>
        `${where} använder ${abilityName(ref.slice(10), era)} (${ref}), som inte finns i ${ERAS[era].name.toLowerCase()}`,
    );
}

/* Stånd (G2). I äldre epoker har rollen ett stånd. Det påverkar svarsförslagen, bifigurernas första inställning och
   vilka val som är passande: en bonde som talar till en adelsman som till en jämlike tar en risk, men inget förbjuds. */
export const ESTATES = ["bonde", "borgare", "prast", "adel"] as const;
export type Estate = (typeof ESTATES)[number];
export const ESTATE_LABEL: Record<Estate, string> = {
  bonde: "Bonde",
  borgare: "Borgare",
  prast: "Präst",
  adel: "Adel",
};
export function isEstate(x: unknown): x is Estate {
  return typeof x === "string" && (ESTATES as readonly string[]).includes(x);
}

/* Språk och läskunnighet (G2). Nycklarna är språkens namn i gemener, och namnen visas i villkorens förklaringar.
   Del I kräver italienska och läskunnighet för Mariannas lappar; del II latin, kaldeiska och franska. */
export const LANGUAGE_LABEL: Record<string, string> = {
  svenska: "svenska",
  italienska: "italienska",
  latin: "latin",
  franska: "franska",
  tyska: "tyska",
  engelska: "engelska",
  grekiska: "grekiska",
  ungerska: "ungerska",
  rumanska: "rumänska",
  kaldeiska: "kaldeiska",
  arabiska: "arabiska",
  hebreiska: "hebreiska",
};
export const LANGUAGE_KEY_RE = /^[a-z]{2,24}$/;

/**
 * Kan rollen läsa och skriva? I nutid alla. I äldre epoker den som har minst en punkt i Språk (linguistics): den
 * första punkten är läs- och skrivkunnighet på modersmålet.
 */
export function literacyFor(era: EraId, linguistics: number): boolean {
  return !abilityInEra("linguistics", era) || linguistics >= 1;
}

/** Hur många språk utöver modersmålet rollen kan ha: varje punkt i Språk efter den första ger ett. Nutid: inga gränser. */
export function extraLanguageSlots(era: EraId, linguistics: number): number {
  return abilityInEra("linguistics", era) ? Math.max(0, linguistics - 1) : Infinity;
}

/** Problem med rollens språk: modersmålet först, inga dubbletter, giltiga nycklar och inte fler än Språk ger. */
export function languageProblems(era: EraId, linguistics: number, languages: readonly string[]): string[] {
  const out: string[] = [];
  if (languages.length === 0) out.push("Rollen behöver ett modersmål.");
  if (new Set(languages).size !== languages.length) out.push("Samma språk två gånger.");
  for (const l of languages) if (!LANGUAGE_KEY_RE.test(l)) out.push(`Okänt språk: ${l}.`);
  const extra = Math.max(0, languages.length - 1);
  const slots = extraLanguageSlots(era, linguistics);
  if (extra > slots)
    out.push(
      slots === 0
        ? "Bara modersmålet: varje punkt i Språk efter den första ger ett språk till."
        : `Högst ${slots} språk utöver modersmålet med Språk ${linguistics}.`,
    );
  return out;
}
