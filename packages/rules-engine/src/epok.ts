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

export const ERA_IDS = ["nutid", "1444", "1666"] as const;
export type EraId = (typeof ERA_IDS)[number];

/** Modulerna en krönika kan ha. false betyder att modulen är avstängd. */
export interface RuleModules {
  /** Telefonen. Av: bud och brev i stället. */
  phone: boolean;
  /** Nyhetsflödet: stadens tidning, skvaller på värdshuset eller pamfletter. */
  news: "tidning" | "skvaller" | "pamfletter" | false;
  /** Valutan som visas: kronor (K), dukater eller pund. */
  currency: "K" | "dukater" | "pund";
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
      hunting: true,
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
      court: true,
      hunting: true,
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
