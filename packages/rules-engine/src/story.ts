/**
 * Story-motorn, enligt regelmotorspecifikationen avsnittet Story-motorn. En story är en riktad graf
 * av noder med val. Val har krav, ett eventuellt slag och utfall som leder vidare och ger effekter.
 * Motorn är ren: servern ger tillståndet och verkställer effekterna.
 */
import { isDeed } from "./rykte.ts";
import type { InnerLine } from "./inre.ts";
import { hungerLevel, INNER_TIERS } from "./inre.ts";
import { generationLimits } from "./generation.ts";
import { hasTrait, traitDice } from "./fortjanat.ts";
import { chance, chanceLabel, roll, type Roll } from "./dice.ts";
import type { Denied } from "./result.ts";
import type { XpReason } from "./xp.ts";
import { deny } from "./result.ts";
import type { Rng } from "./rng.ts";
import type { Attribute, Sheet } from "./sheet.ts";
import { physicalBonus } from "./physical.ts";
import { ABILITY_GROUPS, TRAIT_LABEL } from "./catalog.ts";
import { type EraId, ERA_ABILITY_GROUPS, type Estate, LANGUAGE_LABEL } from "./epok.ts";
import {
  conscienceCheck,
  personalize,
  sinReaches,
  type ConscienceResult,
  type Tie,
  type TieState,
  transformationLine,
  VOWS,
} from "./manniskan.ts";

export type TraitRef = `${"attributes" | "abilities" | "disciplines" | "virtues"}.${string}`;

export type Condition =
  | { type: "trait"; ref: TraitRef; min: number }
  | { type: "hungry" }
  | { type: "not_hungry" }
  | { type: "blood"; min: number; max?: number }
  | { type: "flag"; key: string; value?: boolean }
  | { type: "clan"; clans: readonly string[] }
  /* Villkor som läser staden. Servern räknar fram läget; motorn ser bara det rollen har rätt att påverkas av. */
  /** Rollen vet något (en kunskapspost med den nyckeln). */
  | { type: "knows"; key: string; value?: boolean }
  /** Rollen har ett bevis med den nyckeln. */
  | { type: "holds"; key: string; value?: boolean }
  /** Bifigurens inställning till rollen, och eventuellt ett minne. */
  | {
      type: "npc";
      npc: string;
      min?: number;
      max?: number;
      mark?: string;
      met?: boolean;
      /** Bifigurens förtroende för rollen (−3 till 3), skilt från om hen tycker om henne. */
      trustMin?: number;
      trustMax?: number;
      respectMin?: number;
      loyaltyMin?: number;
      /** Något bifiguren tror om rollen, eller (med `value: false`) inte tror. */
      believes?: string;
      value?: boolean;
      /** Ett fält i akten om bifiguren som rollen har tagit reda på: home, routine, income, hunts eller secret. */
      dossier?: string;
    }
  /** Rollen äger rörelsen, eventuellt med föreståndaren inom vissa lägen. */
  | {
      type: "business";
      slug: string;
      minLoyalty?: number;
      maxLoyalty?: number;
      extraction?: readonly string[];
    }
  /** Någon vars namn rollen vet har bifigurens förtroende (inställning 2 eller mer). */
  | { type: "npc_vouched"; npc: string }
  /** Ett scenarios läge: status och klockor. */
  | {
      type: "scenario";
      scenario: string;
      status?: readonly string[];
      clock?: { key: string; min?: number; max?: number };
      /** En vändpunkt i scenariot har inträffat. */
      turned?: string;
      /** Scenariot avgjordes med något av de här utfallen. */
      outcome?: readonly string[];
    }
  /**
   * Vilken säsong det är, och vad som ärvdes från tidigare säsonger: utfall ('slug:nyckel'),
   * vändpunkter ('slug:turn:nyckel') och ringar ('slug:ripple:nyckel').
   */
  | { type: "season"; min?: number; max?: number; legacy?: string }
  /** Har klanen kommit till staden? Offentligt: tidningen skriver om det. */
  | { type: "clan_open"; clan: string }
  /** Ett områdes status och Exponering. */
  | { type: "area"; area: string; status?: readonly string[]; exposureMin?: number; exposureMax?: number }
  /** Vem som har ett ämbete: ledigt, en bifigur, en spelare eller rollen själv. */
  | { type: "office"; office: string; holder: readonly ("vacant" | "npc" | "player" | "me")[] }
  /* Mänskligheten. */
  /** Rollens Humanity. */
  | { type: "humanity"; min?: number; max?: number }
  /** Rollens ambition, som den valdes första natten. */
  | { type: "ambition"; ambitions: readonly string[] }
  /** Det mänskliga bandets läge. Utan band räknas läget som "forlorat". */
  /** Bandets läge. `named`: bara när rollen har ett band (utan band räknas läget annars som förlorat). */
  | { type: "tie"; states: readonly TieState[]; named?: boolean }
  /** Hotet mot bandet: någon i natten vet om människan. */
  | { type: "tie_threat"; value?: boolean }
  /** Rollen har en insikt med den nyckeln. */
  | { type: "insight"; key: string; value?: boolean }
  /** Rollens natur (V20-arketypens engelska namn), för det inre livet. */
  | { type: "nature"; natures: readonly string[] }
  /** Konceptet rollen skapades ur: livet innan. */
  | { type: "concept"; concepts: readonly string[] }
  /** Vilja kvar just nu, för val som kostar Vilja. */
  | { type: "willpower"; min: number }
  /** Rollen har ett eget tillhåll (Björns speltest: Ruth kan inte gå förbi ett som inte finns). */
  | { type: "haven"; value?: boolean }
  /** En status rollen har eller inte har (rykte.ts): i-onad, favorit, utfryst:hovet … */
  | { type: "status"; statuses: readonly string[]; value?: boolean }
  /** Hungerns nivå 0–10 (10 är mätt), som en andel av blodpoolen. */
  | { type: "hunger"; min?: number; max?: number }
  /* Epoken (G2): språk, läskunnighet och stånd. */
  /** Rollen talar språket (nyckel ur LANGUAGE_LABEL, till exempel italienska eller latin). */
  | { type: "language"; lang: string }
  /** Rollen kan läsa och skriva. Okänt räknas som ja, som i nutid. */
  | { type: "literate"; value?: boolean }
  /** Rollens stånd: bonde, borgare, präst eller adel. Rollen utan stånd (nutid) uppfyller det aldrig. */
  | { type: "estate"; estates: readonly Estate[] }
  /* Arvet (G6). */
  /** En arvsnyckel från en tidigare del, eller från rollen själv (giovanni-1: …). */
  | { type: "legacy"; key: string; value?: boolean }
  /**
   * Klockan (G9): hur många flaggor med prefixet som är satta. En rival som tar spår i egen takt har varit på en
   * plats före rollen när rollen redan har besökt så många andra platser som rivalen hann till först.
   */
  | { type: "count"; prefix: string; min: number; max?: number }
  /** Rollen har föremålet, eventuellt i ett av tillstånden. Ett förstört föremål räknas inte som att ha det. */
  | { type: "item"; key: string; states?: readonly ItemState[]; value?: boolean }
  /* Låsta scener och ensemble (G4). */
  /** Rollen är i tillståndet just nu (dominerad, medvetslös, fastkedjad). */
  | { type: "condition"; kind: CharacterCondition; value?: boolean }
  /** En ensemblemedlem som rollen har uppfattat har ett av ödena. En medlem hon inte uppfattat uppfyller det aldrig. */
  | { type: "fate"; ensemble: string; member: string; fates: readonly EnsembleFate[] }
  /** Minst ett av villkoren: flera vägar in till samma scen (tredje omtestet). */
  | { type: "any"; of: readonly Condition[] };

/** Vad en bifigur minns av rollen: inställning, minnen, förtroende, vad hen tror och vad rollen vet om hen. */
export interface NpcMemory {
  attitude: number;
  marks: readonly string[];
  trust?: number;
  respect?: number;
  loyalty?: number;
  beliefs?: readonly string[];
  dossier?: readonly string[];
}

/** Stadens läge så som servern ger det till storymotorn för en viss roll. */
export interface StoryWorld {
  knowledge: readonly string[];
  evidence: readonly string[];
  npc: Readonly<Record<string, NpcMemory>>;
  vouched: readonly string[];
  scenarios: Readonly<
    Record<
      string,
      {
        status: string;
        clocks: Readonly<Record<string, number>>;
        turns?: readonly string[];
        /** Utfallets nyckel när scenariot är avgjort. Utfallet är offentligt. */
        outcome?: string | null;
      }
    >
  >;
  areas: Readonly<Record<string, { status: string; exposure: number }>>;
  offices: Readonly<Record<string, "vacant" | "npc" | "player" | "me">>;
  /** Säsongens nummer (0 om ingen pågår) och arvet från avslutade säsonger. */
  season?: { number: number; legacy: readonly string[] };
  /** Rörelserna rollen äger, med föreståndarens lojalitet och uttaget. */
  businesses?: Readonly<Record<string, { level: number; loyalty: number; extraction: string }>>;
  /** Klanerna som går att välja i krönikan. */
  openClans?: readonly string[];
}

export const EMPTY_WORLD: StoryWorld = {
  knowledge: [],
  evidence: [],
  npc: {},
  vouched: [],
  scenarios: {},
  areas: {},
  offices: {},
};

/** Ett tillstånd som tar kontrollen ifrån rollen en stund (G4). */
export type CharacterCondition = "dominated" | "unconscious" | "chained";
/** En ensemblemedlems öde. */
export type EnsembleFate = "alive" | "dead" | "fled" | "missing";

/** Ett föremåls tillstånd. */
export type ItemState = "dormant" | "active" | "worn" | "destroyed";
/** Ett barns öde. */
export type ProgenyFate = "alive" | "torpor" | "missing" | "dead";

/** Varför rollen flyttades. travel: hon reste själv. */
export type MoveReason = "travel" | "kidnapped" | "unconscious" | "dominated" | "summoned" | "moved";

export type Effect =
  | { type: "blood"; amount: number }
  | { type: "willpower"; amount: number }
  | { type: "exposure"; amount: number }
  | { type: "trace"; kind: string; severity: number }
  | { type: "flag"; key: string; value: boolean }
  | { type: "lore"; id: string; title: string; text: string }
  | { type: "rumor"; claim: string; source: string; teller: string }
  | { type: "humanity_check"; reason: string }
  /** Humanity ändras, efter ett samvetsslag som misslyckades. `conscience` sänker också Samvete. */
  | { type: "humanity"; amount: number; conscience?: number; reason: string }
  /** Det mänskliga bandet får ett nytt läge. */
  | { type: "tie"; state: TieState; note: string }
  /**
   * En insikt: rollen valde det mänskliga när det kostade. Insikter ger aldrig tillbaka Humanity. De är det rollen
   * håller fast vid, och Minnet talar om dem.
   */
  | { type: "insight"; key: string; title: string; text: string }
  /** Ett löfte från första natten bryts. `line` står i dagboken: det hon sa, och det hon gjorde. */
  | { type: "vow"; vow: string; line: string }
  /** En nyhet i stadens nyhetsflöde. Mediet ger alltid en vardaglig förklaring. */
  | { type: "news"; medium: string; headline: string; body: string }
  /** En fördröjd följd: effekterna verkställs efter ett antal nätter. */
  | { type: "later"; nights: number; effects: readonly Effect[]; note: string }
  /**
   * Bara först i en fördröjd följd: följden uteblir om flaggan är satt när den förfaller. Så blir ett löfte med
   * deadline: `promise` är det rollen lovade, och står bland hennes löften tills det hålls eller bryts.
   */
  | {
      type: "unless";
      flag: string;
      promise: string;
      /** Flaggan som säger att löftet omförhandlades i förväg: då uteblir följden, och löftet står som omförhandlat. */
      renegotiated?: string;
      /** Scenen där löftet hålls, så att löfteslistan kan leda dit. */
      scene?: string;
    }
  /**
   * Något händer med en rörelse rollen äger: föreståndarens lojalitet, synligheten, nivån, och vad det kostar ägaren
   * i kapital (hundradelar, negativt). Verkställs bara om rollen fortfarande äger den.
   */
  | {
      type: "business";
      slug: string;
      loyalty?: number;
      visibility?: number;
      level?: number;
      capital?: number;
      note: string;
    }
  /**
   * Något i berättelsen kostar pengar: en kopia som köps, en muta, en biljett. Kapital i hundradelar, alltid negativt.
   * Har rollen mindre dras det hon har (genomspelningarna 12 dec: prosan köpte utan att något drogs).
   */
  | { type: "capital"; amount: number; note: string }
  /**
   * Någon i staden bär en följd av valet, också när samvetet inte prövas (Mänsklighet och korrigeringsplan,
   * 12 dec). Sparar vem, var och vad som hände, sätter flaggan `key` så att nästa möte kan känna av det,
   * och visas i kvittot och under platsens namn.
   */
  | { type: "affected"; person: string; key: string; kind: AffectedKind; place: string; note: string }
  /**
   * Hovets samtal ger rollen en statusmarkör för något hon gjorde inför hovet (genomspelningarna 12 dec: med Harpyans
   * plats tom stod statusspelet still). Utgivaren är samtalen i Elysium, inte en person; samma händelse ger högst en
   * markör.
   */
  | { type: "standing"; positive: boolean; label: string; event: string }
  /**
   * En handling i rykte-biblioteket (rykte.ts): staden räknar rykte, epitet och statusar ur loggen. Oftast läser
   * spelservern handlingarna ur de andra effekterna; den här skrivs när en berättelse vill säga det rakt ut.
   */
  | { type: "deed"; deed: string; circles?: readonly ("hovet" | "gatan" | "klanen" | "manniskorna")[] }
  /* Effekter som når ut i staden. Se effektkatalogen (EFFECTS) för vem som ser dem och hur de bokförs. */
  /** Något rollen nu vet. Kan berättas vidare, med lägre säkerhet. */
  | {
      type: "knowledge";
      key: string;
      title: string;
      text: string;
      certainty?: "säker" | "trolig" | "hörsägen";
    }
  /**
   * Ett bevis. Finns bara en gång i staden: den som kommer efter får i stället kunskapen `copy`.
   * `pointsTo` är en bifigurs nyckel och gör beviset möjligt att lägga fram vid hovet.
   */
  | {
      type: "evidence";
      key: string;
      title: string;
      text: string;
      pointsTo?: string;
      copy: { title: string; text: string };
    }
  /** Bifigurens minne av rollen: ändrad inställning (−3 till 3), ett minne och en rad i historiken. */
  | { type: "npc"; npc: string; delta?: number; mark?: string; note: string }
  /**
   * Relationsmotorn: bifigurens förtroende ändras (−3 till 3), och hen börjar eller slutar tro något om rollen
   * (`belief`; ett ledande minus tar bort det). `note` hamnar i bifigurens historik.
   */
  /**
   * Ett belägg i stadens lottade intrig. `culprit` pekar på den som gjorde det, `decoy` på ett falskt spår. Spelservern
   * avgör vem, och belägget sparas som ett bevis om den bifiguren.
   */
  /** Hotet mot bandet: någon i natten vet om människan. `active: false` när rollen har hanterat det. */
  | { type: "tie_threat"; active: boolean; note: string }
  | { type: "intrigue_clue"; role: IntrigueRole; kind: "culprit" | "decoy" | "verify" }
  /** En anklagelse inför hovet. Spelservern avgör om rollen hade rätt. */
  | { type: "intrigue_accuse"; role: IntrigueRole; npc: string }
  | {
      type: "relation";
      npc: string;
      trust?: number;
      /** Respekt: tar bifiguren rollen på allvar? */
      respect?: number;
      /** Lojalitet: står bifiguren på rollens sida när det kostar? */
      loyalty?: number;
      belief?: string;
      note?: string;
    }
  /** Ett bidrag till ett scenario. Räknas för XP vid berättelseavslut. */
  | { type: "contribution"; scenario: string; note: string }
  /** Flytta en klocka i ett scenario, högst ett steg åt gången. */
  | { type: "clock"; scenario: string; key: string; by: -1 | 1 }
  /**
   * En ring på vattnet: syns i staden först när tillräckligt många rollpersoner har gjort samma sak, och då
   * vid nattbytet. Ringens nyhet, rykte och följd står i scenariot.
   */
  | { type: "ripple"; scenario: string; key: string; note?: string }
  /** Sätter igång ett planerat scenario, när en spelares tråd leder dit. Ett pågående scenario påverkas inte. */
  | { type: "scenario_start"; scenario: string }
  /**
   * Det rollen sa väger in när fursten avgör ett huvudscenario. I enspelarläget avgörs scenariot när kapitlet tar
   * slut, med det senaste förslaget (Björns beslut 12 december: säsongerna ska gå att spela till slut utan spelledare).
   */
  | { type: "propose"; scenario: string; outcome: string }
  /**
   * Berättelsen flyttar rollen till en plats (platsens slug i krönikan). Skälet avgör raden i Sedan sist:
   * kidnappad, medvetslös, dominerad eller kallad vaknar på platsen utan att ha valt det (G3).
   */
  | { type: "move"; place: string; reason?: MoveReason; note?: string }
  /** Resescenens slut: framme, eller (`back`) tillbaka dit resan började. */
  | { type: "arrive"; back?: boolean; note?: string }
  /* Arvet (G6). */
  /** En arvsnyckel för en senare del: giovanni-1: till giovanni-4:, till exempel "giovanni-1:sida:grundarna". */
  | { type: "legacy"; key: string }
  /** Delen är slut: rollens arvsnycklar (för delen, eller alla) förseglas så att nästa del kan läsa dem. */
  | { type: "legacy_seal"; part?: 1 | 2 | 3 | 4 }
  /**
   * Erfarenhet i Giovannikrönikan (planen 14 december): för en avslutad berättelse, en avslutad del, en insikt, att
   * stå emot till ett pris eller att be om nåd för andra. Spelservern räknar taket per del (XP_AWARDS i xp.ts) och
   * ger samma källa bara en gång.
   */
  | { type: "xp"; reason: XpReason; source: string; part: 1 | 2 | 3 | 4; note?: string }
  /**
   * Ett föremål med tillstånd och slitage. Utan `give: false` får rollen det; `drop` lämnar det ifrån sig. `wear`
   * lägger till slitage (vid tio är det förstört).
   */
  | {
      type: "item";
      key: string;
      name?: string;
      description?: string;
      state?: ItemState;
      wear?: number;
      give?: boolean;
      drop?: boolean;
    }
  /** Rollens avkomma: ett nytt barn, eller ett nytt öde för ett som finns. */
  | { type: "progeny"; name: string; clan?: string; fate?: ProgenyFate; note?: string }
  /* Låsta scener och ensemble (G4). */
  /** Låset släpps: rollen kan gå därifrån igen, fast berättelsen fortsätter. */
  | { type: "release" }
  /**
   * Förvandlingen (G5): människan blir vampyr. Klanen är den hon redan har (förberättelsens) om inget annat sägs.
   * Hon får 2 blod, och disciplinerna är låsta tills effekten unlock_disciplines (T57).
   */
  | { type: "embrace"; generation: number; sire: string; clan?: string }
  /** Disciplinerna låses upp, när någon förklarar för henne vad hon har blivit. */
  | { type: "unlock_disciplines" }
  /** Ett tillstånd börjar (`on`, standard) eller slutar: dominerad, medvetslös eller fastkedjad. `by`: av vem. */
  | { type: "condition"; kind: CharacterCondition; by?: string; on?: boolean }
  /** En ensemblemedlems öde ändras. Det rollen ser av det avgör berättelsen; fältet är källdata. */
  | { type: "fate"; ensemble: string; member: string; fate: EnsembleFate }
  /** Rollen uppfattar en ensemblemedlem, och med `name` får hon veta vad hen heter. */
  | { type: "meet"; ensemble: string; member: string; name?: boolean }
  /**
   * En tjänst med en bifigur, överenskommen i berättelsen. `npc_owes`: bifiguren står i skuld till rollen.
   * `owes_npc`: rollen står i skuld till bifiguren. Gäller direkt och syns under Hov, Tjänster.
   */
  | {
      type: "boon";
      npc: string;
      direction: "npc_owes" | "owes_npc";
      level: "trivial" | "minor" | "major";
      terms: string;
    }
  /** En öppning till andra spelare: någon behöver något. Den som satte igång den får ett kvitto när någon svarar. */
  | {
      type: "opening";
      key: string;
      from: string;
      npc?: string;
      title: string;
      text: string;
      audience: "everyone" | "fledglings" | "knows_npc";
      nights: number;
      scenario?: string;
      thanks: string;
    };

/** Stadens lottade intrig: vem som säljer blod, vem som har filmen och vem som ljuger för fursten. */
export type IntrigueRole = "seller" | "holder" | "liar";

export interface Outcome {
  next: string | "END";
  /** Text som visas innan nästa nod, till exempel vad slaget ledde till. */
  text?: string;
  effects?: readonly Effect[];
  /**
   * Det som skrivs i hovets protokoll när det här händer: beslutet, vem som ansvarar och när det ska vara gjort.
   * Seneschalen skickar protokollet när mötet är slut.
   */
  minutes?: { decision: string; owner: string; deadline?: string };
  /**
   * Det rollen faktiskt gjorde, när det skiljer sig från valet (M2 efter granskningen). En synd här prövas i stället
   * för valets; `null` betyder att inget syndigt blev gjort, till exempel ett försök som avbröts. Utan fältet gäller
   * valets synd.
   */
  sin?: { level: number; act: string } | null;
  /** Löftena från första natten som det här bryter. Ett löfte kan brytas utan att Humanity prövas. */
  breaks?: readonly string[];
}

/** Mötesunderlaget inför ett möte vid hovet, som seneschalen skickar ut i förväg. */
export interface CourtBrief {
  /** Mötets fråga. */
  question: string;
  /** Vem som beslutar. */
  decides: string;
  /** Förslagen, med hur långt de har kommit. */
  proposals: readonly { text: string; status: string }[];
  /** Kända positioner: vem som står var. */
  positions: readonly { who: string; stance: string }[];
  /** Det rollen bör tänka på. */
  risks: readonly string[];
}

export interface Choice {
  id: string;
  /**
   * Ett bindande val, som ett löfte eller en borgen inför vittnen. Spelaren ser vem som hör det och bekräftar med
   * knappens egen text innan valet görs. Vanliga repliker går på ett tryck.
   */
  binding?: { confirm: string; witnesses: string };
  /** Vem som hör valet: hela rummet, eller bara den rollen talar med. Visas vid valet. */
  audience?: "public" | "private";
  /** Handlingen, som rollen avser den. Ett bett, en skuld eller något som inte går att ångra ska stå här. */
  label: string;
  /** Kort om avsikten och det kortsiktiga målet, till exempel "Prata med Elin utan att jaga." */
  intent?: string;
  /** En känd risk om det går fel. Aldrig ett dolt utfall. */
  risk?: string;
  /** Teman för innehållsgränser. Ett val med ett tema som spelaren sagt nej till visas inte. */
  themes?: readonly string[];
  /** Varför valet är låst, när kravet är något rollen vet om, till exempel "Du har redan frågat Inez." */
  lockedText?: string;
  /**
   * Valet är en synd med en nivå i syndahierarkin (10–1). Når nivån rollens Humanity visas en förvarning, och
   * samvetet prövas när valet görs.
   */
  sin?: {
    level: number;
    act: string;
    /** Löftet från första natten som valet bryter, till exempel "sovande". Ger förvandlingen i dagboken. */
    breaks?: string;
  };
  requires?: readonly Condition[];
  /** Visa valet nedtonat när kraven inte är uppfyllda. Annars döljs det. */
  showWhenUnavailable?: boolean;
  roll?: { pool: readonly TraitRef[]; difficulty: number };
  /**
   * Ett fast utfall (G5): slaget slås men lyckas aldrig, vad tärningarna än visar. För händelser som boken låter ske
   * hur det än går, som att rollen grips när hon spionerar. Klienten får aldrig veta att utfallet var bestämt.
   */
  alwaysCaught?: boolean;
  outcomes: { success?: Outcome; failure?: Outcome; botch?: Outcome; auto?: Outcome };
  /**
   * Odjuret kan ta över repliken när rollen är hungrig. Hon slår Självbehärskning mot 7 innan hon talar; går det
   * illa säger Odjuret `label` i stället, och `outcome` gäller.
   */
  beast?: { label: string; outcome: Outcome };
}

export interface StoryNode {
  id: string;
  text: string;
  /** Samma ögonblick för den som vet mer: den första varianten vars villkor uppfylls ersätter texten. */
  variants?: readonly { when: readonly Condition[]; text: string }[];
  /** Vilka som är närvarande, så att spelaren vet vem som hör det hon säger. */
  present?: readonly string[];
  /** Ensemblen som är i rummet (G4): de medlemmar rollen har uppfattat och som lever läggs till i "Här är". */
  ensemble?: string;
  /**
   * Bara det första valet vars villkor uppfylls erbjuds (G4, vinjettuppsättningar). Det sista valet ska sakna villkor,
   * så att ett val alltid finns.
   */
  exclusive?: boolean;
  /**
   * Det bara den här rollen lägger märke till, efter vad hon vet och vilka hon känner. Alla som uppfylls visas, i
   * ordning, skilda från den gemensamma texten. Två spelare kan läsa samma rum olika.
   */
  notices?: readonly { when: readonly Condition[]; text: string }[];
  /** Det inre livet: rader för de inre rösterna, i underlagets lager (inre.ts). */
  inner?: readonly InnerLine[];
  choices: readonly Choice[];
}

export interface Story {
  id: string;
  version: number;
  title: string;
  /** Epoken berättelsen hör till. Saknas den: nutid (Vinterhamn). En berättelse erbjuds bara i sin egen epok. */
  era?: EraId;
  /** En resescen: startas bara av en resa längs en väg (route.travel_story) och visas aldrig i listan. */
  travel?: boolean;
  /**
   * En låst berättelse (G4): rollen kan inte gå därifrån, inte resa, jaga eller vila förrän berättelsen är slut eller
   * effekten release släpper låset. Berättelsen äger tiden, inte nattens timmar.
   */
  locked?: boolean;
  /** Kort lockrad i listan. */
  teaser: string;
  type: "street" | "job" | "personal" | "lore";
  /**
   * Hur scenen läses. Hovet är formellt, med vittnen och vem som har ordet nära handlingen. Den privata scenen ger
   * replikerna utrymme. Gatan är kort och rak. Utan register: privat för personliga berättelser, annars gatan.
   */
  register?: "court" | "private" | "street";
  /** Området där storyn utspelar sig, som slug. */
  area: string;
  /** Teman för innehållsgränser. */
  themes: readonly string[];
  hours: number;
  /** Hur ofta samma rollperson kan uppleva den. */
  cooldown: "chapter" | "once";
  entry: string;
  nodes: Readonly<Record<string, StoryNode>>;
  /** Storyn hör till ett scenario och visas bara medan det pågår. */
  scenario?: string;
  /** Villkor för att storyn alls ska erbjudas. */
  requires?: readonly Condition[];
  /**
   * Storyn är ett steg i en tråd som bär spelaren genom flera nätter. `invitation` visas i I natt när
   * steget väntar på spelaren. `because` säger varför steget väntar, efter det rollen har varit med om:
   * den första raden vars villkor uppfylls visas (tredje omtestet: nästa steg med en rad om vad som ledde dit).
   */
  thread?: {
    id: string;
    title: string;
    step: number;
    invitation: string;
    because?: readonly { when: readonly Condition[]; text: string }[];
  };
  /**
   * Ett samtal med en bifigur på en plats. Det börjar i scenen på platsen, inte från listan, och bara när
   * bifiguren är där.
   */
  conversation?: { place: string; npc: string };
  /**
   * Platsen där berättelsen utspelar sig (platskatalogens id). Den visas i platsvyn när rollen står där, med
   * kostnaden före start (fjärde omtestet).
   */
  place?: string;
  /**
   * Storyn hör till en väv av sidouppdrag. Varje slut leder vidare till en annan story i väven genom ett spår (en
   * kunskap med nyckeln `spår.<story>`), utom i vävens sista. Se `webProblems`.
   */
  web?: { id: string; title: string; final?: boolean };
  /** Mötesunderlaget, för ett möte vid hovet. Visas innan mötet börjar. */
  brief?: CourtBrief;
  /** En perspektivscen: spelaren är en bifigur i natt, med egna val. */
  perspective?: { npc: string; name: string };
  /**
   * En natt i staden (Giovannikrönikan, 14 december): en sidoscen mellan två huvudscener. Den hör till ett fönster
   * med ett begränsat antal nätter, och varje sådan scen tar en natt. Fönstrets id; se content/giovanni/natter.ts.
   */
  night?: string;
}

export interface StoryContext {
  sheet: Sheet;
  clan: string;
  selfControl: number;
  virtues?: Readonly<Record<string, number>>;
  flags: Readonly<Record<string, boolean>>;
  /** Stadens läge för rollen. Saknas det räknas allt som okänt. */
  world?: StoryWorld;
  /** Spelarens innehållsgränser: tema → "ok", "fade" eller "no". */
  limits?: Readonly<Record<string, string>>;
  /** Ambitionen och det mänskliga bandet, som de valdes första natten. */
  ambition?: string | null;
  tie?: Tie | null;
  /** Insikter rollen har fått. */
  insights?: readonly string[];
  /** Löftena från första natten som rollen har gett och ännu inte brutit. */
  vows?: readonly string[];
  /** Löften rollen redan har brutit en gång. Förvandlingen visar första gången; kvittot säger när det händer igen. */
  brokenVows?: readonly string[];
  /** Rollens natur och konceptet hon skapades ur, för det inre livet. */
  nature?: string | null;
  concept?: string | null;
  /**
   * Rollens statusar just nu (rykte.ts), som spelservern räknar dem: id:n, och för utfryst och favorit också
   * `utfryst:<krets>` och `favorit:<namn>`.
   */
  statuses?: readonly string[];
  /** Har rollen ett eget tillhåll? Okänt räknas som nej. */
  hasHaven?: boolean;
  /**
   * Det rollen har gjort mot människor de senaste nätterna (person_trace), nyast först: vem, var, hur, och hur många
   * nätter sedan. Det inre livet låter det komma tillbaka.
   */
  traces?: readonly { person: string; kind: string; place: string; note: string; nightsAgo: number }[];
  /** Hur många gånger rollen har gjort varje sorts handling (deed_log). Odjuret lär sig av det. */
  deedCounts?: Readonly<Record<string, number>>;
  /** Det rollen tror på, och hur det står till med det (overtygelser.ts). */
  convictions?: readonly { key: string; state: "lever" | "sviktar" | "brusten" }[];
  /** Språken rollen talar, modersmålet först (epok.ts). */
  languages?: readonly string[];
  /** Kan rollen läsa och skriva? Saknas det: ja. */
  literate?: boolean;
  /** Rollens stånd i äldre epoker. Null i nutid. */
  estate?: Estate | null;
  /** Krönikans epok. Saknas den: nutid. */
  era?: EraId;
  /** Arvsnycklarna rollen läser (G6). */
  legacy?: readonly string[];
  /** Föremålen rollen har (G6). */
  items?: readonly { key: string; state: ItemState; wear: number }[];
  /** Tillstånden rollen är i just nu (G4). */
  conditions?: readonly { kind: CharacterCondition; by?: string | null }[];
  /**
   * Ensemblerna så som rollen har uppfattat dem (G4): per ensemble och medlem ödet och om hon vet vad hen heter.
   * Medlemmar hon inte har uppfattat finns inte med.
   */
  ensemble?: Readonly<Record<string, Readonly<Record<string, { fate: EnsembleFate; named: boolean }>>>>;
  /** Hur ensemblens medlemmar ser ut och heter, för "Här är" (innehållet sätter det). */
  ensembleCast?: Readonly<Record<string, Readonly<Record<string, { name: string; desc: string }>>>>;
}

/** Får spelaren möta valet med sina innehållsgränser? "Tonas ned" tillåter, "Inte alls" döljer. */
export function themesAllowed(themes: readonly string[] | undefined, ctx: StoryContext): boolean {
  return (themes ?? []).every((t) => ctx.limits?.[t] !== "no");
}

export function traitValue(ctx: StoryContext, ref: TraitRef): number {
  const [group, key] = ref.split(".") as [string, string];
  if (group === "attributes") return ctx.sheet.attributes[key as keyof Sheet["attributes"]] ?? 0;
  if (group === "abilities") return ctx.sheet.abilities[key] ?? 0;
  if (group === "disciplines") return ctx.sheet.disciplines[key as keyof Sheet["disciplines"]] ?? 0;
  if (group === "virtues") return ctx.virtues?.[key] ?? (key === "self_control" ? ctx.selfControl : 0);
  return 0;
}

export function isHungry(ctx: StoryContext): boolean {
  // Hungrig blick: hungern kommer ett blod tidigare.
  return ctx.sheet.bloodCur < 7 - ctx.selfControl + (hasTrait(ctx, "hungrig-blick") ? 1 : 0);
}

export function meets(ctx: StoryContext, c: Condition): boolean {
  switch (c.type) {
    case "trait":
      return traitValue(ctx, c.ref) >= c.min;
    case "hungry":
      return isHungry(ctx);
    case "not_hungry":
      return !isHungry(ctx);
    case "blood":
      return ctx.sheet.bloodCur >= c.min && (c.max === undefined || ctx.sheet.bloodCur <= c.max);
    case "flag":
      return (ctx.flags[c.key] ?? false) === (c.value ?? true);
    case "clan":
      return c.clans.includes(ctx.clan);
    case "knows":
      return world(ctx).knowledge.includes(c.key) === (c.value ?? true);
    case "holds":
      // Bevis eller föremål (G6): svepningen är inget bevis, men rollen har den.
      return (
        (world(ctx).evidence.includes(c.key) ||
          (ctx.items ?? []).some((i) => i.key === c.key && i.state !== "destroyed")) === (c.value ?? true)
      );
    case "legacy":
      return (ctx.legacy ?? []).includes(c.key) === (c.value ?? true);
    case "count": {
      const n = Object.entries(ctx.flags).filter(([k, v]) => v && k.startsWith(c.prefix)).length;
      return n >= c.min && (c.max === undefined || n <= c.max);
    }
    case "condition":
      return (ctx.conditions ?? []).some((x) => x.kind === c.kind) === (c.value ?? true);
    case "fate": {
      const m = ctx.ensemble?.[c.ensemble]?.[c.member];
      return !!m && c.fates.includes(m.fate);
    }
    case "item": {
      const it = (ctx.items ?? []).find((i) => i.key === c.key && i.state !== "destroyed");
      const has = !!it && (!c.states || c.states.includes(it.state));
      return has === (c.value ?? true);
    }
    case "business": {
      const b = world(ctx).businesses?.[c.slug];
      if (!b) return false;
      if (c.minLoyalty !== undefined && b.loyalty < c.minLoyalty) return false;
      if (c.maxLoyalty !== undefined && b.loyalty > c.maxLoyalty) return false;
      if (c.extraction && !c.extraction.includes(b.extraction)) return false;
      return true;
    }
    case "npc": {
      const m = world(ctx).npc[c.npc];
      const attitude = m?.attitude ?? 0;
      if (c.min !== undefined && attitude < c.min) return false;
      if (c.max !== undefined && attitude > c.max) return false;
      if (c.mark !== undefined && !(m?.marks ?? []).includes(c.mark)) return false;
      // Har rollen mött bifiguren alls? Ett minne finns först när de har haft med varandra att göra.
      if (c.met !== undefined && !!m !== c.met) return false;
      const trust = m?.trust ?? 0;
      if (c.trustMin !== undefined && trust < c.trustMin) return false;
      if (c.trustMax !== undefined && trust > c.trustMax) return false;
      if (c.respectMin !== undefined && (m?.respect ?? 0) < c.respectMin) return false;
      if (c.loyaltyMin !== undefined && (m?.loyalty ?? 0) < c.loyaltyMin) return false;
      if (c.believes !== undefined && (m?.beliefs ?? []).includes(c.believes) !== (c.value ?? true))
        return false;
      if (c.dossier !== undefined && !(m?.dossier ?? []).includes(c.dossier)) return false;
      return true;
    }
    case "npc_vouched":
      return world(ctx).vouched.includes(c.npc);
    case "scenario": {
      const sc = world(ctx).scenarios[c.scenario];
      if (!sc) return false;
      if (c.status && !c.status.includes(sc.status)) return false;
      if (c.clock) {
        const v = sc.clocks[c.clock.key] ?? 0;
        if (c.clock.min !== undefined && v < c.clock.min) return false;
        if (c.clock.max !== undefined && v > c.clock.max) return false;
      }
      if (c.turned !== undefined && !(sc.turns ?? []).includes(c.turned)) return false;
      if (c.outcome && !c.outcome.includes(sc.outcome ?? "")) return false;
      return true;
    }
    case "clan_open":
      return (world(ctx).openClans ?? []).includes(c.clan);
    case "season": {
      const se = world(ctx).season ?? { number: 0, legacy: [] };
      if (c.min !== undefined && se.number < c.min) return false;
      if (c.max !== undefined && se.number > c.max) return false;
      if (c.legacy !== undefined && !se.legacy.includes(c.legacy)) return false;
      return true;
    }
    case "area": {
      const a = world(ctx).areas[c.area];
      if (!a) return false;
      if (c.status && !c.status.includes(a.status)) return false;
      if (c.exposureMin !== undefined && a.exposure < c.exposureMin) return false;
      if (c.exposureMax !== undefined && a.exposure > c.exposureMax) return false;
      return true;
    }
    case "office":
      return c.holder.includes(world(ctx).offices[c.office] ?? "vacant");
    case "humanity":
      if (c.min !== undefined && ctx.sheet.humanity < c.min) return false;
      if (c.max !== undefined && ctx.sheet.humanity > c.max) return false;
      return true;
    case "ambition":
      return !!ctx.ambition && c.ambitions.includes(ctx.ambition);
    case "tie":
      if (c.named && !ctx.tie) return false;
      return c.states.includes(ctx.tie?.state ?? "forlorat");
    case "tie_threat":
      return !!ctx.tie && (ctx.tie.threat ?? false) === (c.value ?? true);
    case "insight":
      return (ctx.insights ?? []).includes(c.key) === (c.value ?? true);
    case "nature":
      return !!ctx.nature && c.natures.includes(ctx.nature);
    case "concept":
      return !!ctx.concept && c.concepts.includes(ctx.concept);
    case "willpower":
      return ctx.sheet.willpowerCur >= c.min;
    case "haven":
      return !!ctx.hasHaven === (c.value ?? true);
    case "status":
      return c.statuses.some((x) => (ctx.statuses ?? []).includes(x)) === (c.value ?? true);
    case "hunger": {
      const lvl = hungerLevel(
        ctx.sheet.bloodCur,
        generationLimits(ctx.sheet.tempGeneration ?? ctx.sheet.generation ?? 13).maxBlood,
      );
      return (c.min === undefined || lvl >= c.min) && (c.max === undefined || lvl <= c.max);
    }
    case "language":
      return (ctx.languages ?? []).includes(c.lang);
    case "literate":
      return (ctx.literate ?? true) === (c.value ?? true);
    case "estate":
      return !!ctx.estate && c.estates.includes(ctx.estate);
    case "any":
      return c.of.some((x) => meets(ctx, x));
  }
}

/** Det första valet rollen kan göra i noden, för noder där bara ett erbjuds. */
function firstAvailable(node: StoryNode, ctx: StoryContext): Choice | undefined {
  return node.choices.find(
    (c) => themesAllowed(c.themes, ctx) && (c.requires ?? []).every((r) => meets(ctx, r)),
  );
}

/**
 * Ensemblens medlemmar i rummet, som rollen ser dem: de hon har uppfattat och som lever, med namn om hon vet det och
 * annars hur de ser ut (G4).
 */
export function ensemblePresent(node: StoryNode, ctx: StoryContext): string[] {
  if (!node.ensemble) return [];
  const seen = ctx.ensemble?.[node.ensemble] ?? {};
  const cast = ctx.ensembleCast?.[node.ensemble] ?? {};
  return Object.entries(seen)
    .filter(([, m]) => m.fate === "alive")
    .map(([id, m]) => (m.named ? (cast[id]?.name ?? id) : (cast[id]?.desc ?? id)));
}

/** Villkoren platt, med varje väg i ett `any` för sig. För kontroller som letar efter vad som läses. */
export function flatConditions(cs: readonly Condition[]): Condition[] {
  return cs.flatMap((c) => (c.type === "any" ? flatConditions(c.of) : [c]));
}

const world = (ctx: StoryContext): StoryWorld => ctx.world ?? EMPTY_WORLD;

/** Erbjuds storyn rollen just nu? Ett scenario måste pågå, och storyns villkor måste vara uppfyllda. */
export function storyAvailable(story: Story, ctx: StoryContext): boolean {
  if ((story.era ?? "nutid") !== (ctx.era ?? "nutid")) return false;
  if (
    story.scenario &&
    !meets(ctx, { type: "scenario", scenario: story.scenario, status: ["active", "resolution"] })
  )
    return false;
  return (story.requires ?? []).every((r) => meets(ctx, r));
}

/** Varför trådens steg väntar på just den här rollen, efter det hon har varit med om. Null när inget särskilt ledde dit. */
export function threadBecause(story: Story, ctx: StoryContext): string | null {
  const line = story.thread?.because?.find((b) => b.when.every((w) => meets(ctx, w)))?.text;
  return line ? personalize(line, ctx.tie) : null;
}

/**
 * Ord som beror på en flagga, mitt i en text: {om:nyckel|om sann|annars}. Mariannas sista barn är Nora eller Danny,
 * och texten ska säga hon eller han, inte hen (granskningen 13 december). Okända nycklar räknas som falska.
 */
export function flagWords(text: string, ctx: Pick<StoryContext, "flags" | "legacy">): string {
  if (!text.includes("{om:")) return text;
  // En nyckel med kolon är ett arv ("giovanni-4:sekt-sabbat"), annars en flagga.
  return text.replace(
    /\{om:([a-z0-9.:_-]+)\|([^|}]*)\|([^}]*)\}/g,
    (_, key: string, yes: string, no: string) =>
      (key.includes(":") ? (ctx.legacy ?? []).includes(key) : ctx.flags[key]) ? yes : no,
  );
}

/** Texten för rollen: bandets namn och flaggornas ord. */
export function textFor(text: string, ctx: StoryContext): string {
  return flagWords(personalize(text, ctx.tie), ctx);
}

/** Nodens text för just den här rollen: den första varianten vars villkor uppfylls, annars grundtexten. */
export function nodeText(node: StoryNode, ctx: StoryContext): string {
  return textFor(node.variants?.find((v) => v.when.every((w) => meets(ctx, w)))?.text ?? node.text, ctx);
}

export type ChanceWord = "Små" | "Rimliga" | "Goda";

export function poolOf(ctx: StoryContext, refs: readonly TraitRef[]): number {
  // Celerity och Potence ger tärningar på Dexterity- och Strength-slag.
  const physical = refs
    .filter((r) => r.startsWith("attributes."))
    .reduce((sum, r) => sum + physicalBonus(ctx.sheet, r.split(".")[1] as Attribute), 0);
  return refs.reduce((sum, r) => sum + traitValue(ctx, r), 0) + physical;
}

/**
 * Chansen att lyckas med valets kortsiktiga mål (minst en framgång), i samma ord som på handlingskorten:
 * Små under 30 %, Rimliga från 30 till under 70 %, Goda från 70 %.
 */
export function chanceWord(pool: number, difficulty: number): ChanceWord {
  return chanceLabel(chance({ pool, difficulty }).success);
}

export interface ChoiceView {
  id: string;
  label: string;
  available: boolean;
  chance: ChanceWord | null;
  /** Kräver valet ett slag? */
  roll: boolean;
  /**
   * Tärningarna och svårigheten, så att spelaren ser vad chansen bygger på (provspelet 13 december: "Rimliga
   * chanser" säger lite när en ensam tärning avgör). Null utan slag.
   */
  dice: { pool: number; difficulty: number } | null;
  /** Avslutar valet berättelsen, vad som än händer? */
  ends: boolean;
  intent: string | null;
  risk: string | null;
  /** Varför ett nedtonat val är låst, när kravet är känt för rollen. */
  locked: string | null;
  /** En förvarning när valet kan kosta rollen hennes mänsklighet. Under tröskeln märker hon inget. */
  sin: string | null;
  /**
   * Egenskaperna slaget bygger på, med sin kategori, så att valet kan märkas i färg (feedbacken 13 december: "visa
   * vilket värde som används före klick"). Null utan slag.
   */
  traits: TraitTag[] | null;
  /**
   * Vad valet kostar i det vanliga utfallet: blod, Vilja eller Mänsklighet (designgenomgången 14 december: systemen
   * ska visa både möjligheter och följder före klicket). Null när det inte kostar något av det.
   */
  costs: { blood?: number; willpower?: number; humanity?: number } | null;
  /** Förutsättningarna, för den som vill väga oddsen: vad som slås och mot vad. Visas först på begäran. */
  helps: string | null;
  /** Bindande: bekräftas med egen knapp, och spelaren ser vem som hör det. */
  binding: { confirm: string; witnesses: string } | null;
  /** Inför alla, eller enskilt. */
  audience: "public" | "private" | null;
  /** Vad Odjuret skulle säga i stället, när rollen är hungrig och valet kan tas över. */
  beast: string | null;
  /** Vid hovet: vad valet brukar leda till för Maskeraden, Människligheten och förtroendet. */
  tends: string[] | null;
  /** Löftet valet bryter, när rollen har gett det. Visas före valet. */
  breaks: string | null;
}

export type TraitTagKind =
  "fysisk" | "social" | "mental" | "talang" | "fardighet" | "kunskap" | "disciplin" | "dygd" | "ovrigt";

export interface TraitTag {
  ref: string;
  label: string;
  kind: TraitTagKind;
}

const ATTRIBUTE_TAG_KIND: Record<string, TraitTagKind> = {
  strength: "fysisk",
  dexterity: "fysisk",
  stamina: "fysisk",
  charisma: "social",
  manipulation: "social",
  appearance: "social",
  perception: "mental",
  intelligence: "mental",
  wits: "mental",
};

/** Kategorin för en egenskap i ett slag: attributets slag, förmågans grupp, disciplin eller dygd. */
export function traitKind(ref: string): TraitTagKind {
  const [group, key = ""] = ref.split(".");
  if (group === "attributes") return ATTRIBUTE_TAG_KIND[key] ?? "ovrigt";
  if (group === "disciplines") return "disciplin";
  if (group === "virtues" || key === "willpower" || key === "humanity") return "dygd";
  if (group === "abilities") {
    const has = (g: "talents" | "skills" | "knowledges") =>
      (ABILITY_GROUPS[g] as readonly string[]).includes(key) ||
      ((ERA_ABILITY_GROUPS as Record<string, readonly string[]>)[g] ?? []).includes(key);
    if (has("talents")) return "talang";
    if (has("skills")) return "fardighet";
    if (has("knowledges")) return "kunskap";
  }
  return "ovrigt";
}

/** Kostnaderna i valets vanliga utfall: det lyckade eller det enda. Ett slag som misslyckas kan kosta mer. */
function costsOf(c: StoryNode["choices"][number]): ChoiceView["costs"] {
  const out = c.outcomes.success ?? c.outcomes.auto ?? c.outcomes.failure;
  const res: { blood?: number; willpower?: number; humanity?: number } = {};
  for (const e of out?.effects ?? []) {
    if (e.type === "blood" && e.amount < 0) res.blood = (res.blood ?? 0) - e.amount;
    if (e.type === "willpower" && e.amount < 0) res.willpower = (res.willpower ?? 0) - e.amount;
    if (e.type === "humanity" && "amount" in e && (e.amount as number) < 0)
      res.humanity = (res.humanity ?? 0) - (e.amount as number);
  }
  return Object.keys(res).length ? res : null;
}

/** Tärningar i ord: "1 tärning", "3 tärningar". Samma böjning överallt (feedbacken: hjälpraden sa "1 tärningar"). */
export function diceWord(n: number): string {
  return `${n} ${n === 1 ? "tärning" : "tärningar"}`;
}

/** Vad ett val brukar leda till, läst ur det vanliga utfallet. Bara riktningen, aldrig detaljerna. */
function tendsOf(c: Choice): string[] {
  const out = c.outcomes.auto ?? c.outcomes.success;
  const fx = out?.effects ?? [];
  const tends: string[] = [];
  const exposure = fx.reduce(
    (n, e) => n + (e.type === "exposure" ? e.amount : e.type === "trace" ? 1 : 0),
    0,
  );
  if (exposure > 0) tends.push("Maskeraden tunnas ut");
  else if (exposure < 0) tends.push("Maskeraden stärks");
  if (c.sin || fx.some((e) => e.type === "humanity" && e.amount < 0)) tends.push("Människligheten prövas");
  const trust = fx.reduce(
    (n, e) => n + (e.type === "npc" ? (e.delta ?? 0) : e.type === "relation" ? (e.trust ?? 0) : 0),
    0,
  );
  if (trust > 0) tends.push("Förtroendet växer");
  else if (trust < 0) tends.push("Förtroendet sjunker");
  return tends;
}

/** En begriplig förklaring till ett känt krav. Dolda krav förklaras aldrig. */
function lockedHint(c: Choice, ctx: StoryContext): string | null {
  if (c.lockedText) return c.lockedText;
  const unmet = (c.requires ?? []).find((r) => !meets(ctx, r));
  if (!unmet) return null;
  switch (unmet.type) {
    case "trait": {
      const key = unmet.ref.split(".")[1] ?? "";
      return `Kräver ${TRAIT_LABEL[key] ?? key} ${unmet.min}.`;
    }
    case "hungry":
      return "Bara när du är hungrig.";
    case "not_hungry":
      return "Bara när du inte är hungrig.";
    case "blood":
      return `Kräver ${unmet.min} blod.`;
    case "willpower":
      return `Kräver ${unmet.min} Vilja.`;
    case "haven":
      return unmet.value === false ? "Bara utan eget tillhåll." : "Kräver ett eget tillhåll.";
    case "clan":
      return "Inte för din klan.";
    case "language":
      return `Kräver att du talar ${LANGUAGE_LABEL[unmet.lang] ?? unmet.lang}.`;
    case "literate":
      return unmet.value === false ? "Bara för den som inte kan läsa." : "Kräver att du kan läsa.";
    case "estate":
      return "Inte för någon av ditt stånd.";
    case "condition":
      if (unmet.value === false) {
        const by = (ctx.conditions ?? []).find((x) => x.kind === unmet.kind)?.by;
        return unmet.kind === "dominated"
          ? `${by ? `${by} håller dig` : "Någon annans vilja håller dig"}. Du kan inte.`
          : unmet.kind === "chained"
            ? "Du är fastkedjad."
            : "Du är inte vid medvetande.";
      }
      return "Inte möjligt just nu.";
    case "humanity":
      return unmet.min !== undefined && ctx.sheet.humanity < unmet.min
        ? "Du minns inte längre hur man gör."
        : "Inte möjligt just nu.";
    default:
      return "Inte möjligt just nu.";
  }
}

export function viewNode(
  story: Story,
  nodeId: string,
  ctx: StoryContext,
): { text: string; choices: ChoiceView[]; present: string[]; notices: string[] } | null {
  const node = story.nodes[nodeId];
  if (!node) return null;
  const choices: ChoiceView[] = [];
  const only = node.exclusive ? firstAvailable(node, ctx) : null;
  for (const c of node.choices) {
    if (only && c !== only) continue;
    if (!themesAllowed(c.themes, ctx)) continue;
    const ok = (c.requires ?? []).every((r) => meets(ctx, r));
    if (!ok && !c.showWhenUnavailable) continue;
    const outs = Object.values(c.outcomes).filter(Boolean) as Outcome[];
    const tie = ctx.tie;
    const td = c.roll ? traitDice(ctx, c.roll.pool, story.register, c.audience) : { dice: 0, difficulty: 0 };
    choices.push({
      id: c.id,
      label: flagWords(personalize(c.label, tie), ctx),
      available: ok,
      chance: c.roll
        ? chanceWord(poolOf(ctx, c.roll.pool) + td.dice, c.roll.difficulty + td.difficulty)
        : null,
      roll: !!c.roll,
      dice: c.roll
        ? {
            pool: Math.max(1, poolOf(ctx, c.roll.pool) + td.dice),
            difficulty: Math.min(10, Math.max(2, c.roll.difficulty + td.difficulty)),
          }
        : null,
      ends: outs.length > 0 && outs.every((o) => o.next === "END"),
      intent: c.intent ? flagWords(personalize(c.intent, tie), ctx) : null,
      risk: c.risk ? flagWords(personalize(c.risk, tie), ctx) : null,
      locked: ok ? null : lockedHint(c, ctx),
      sin: (() => {
        // Förvarningen gäller valets synd, eller den synd det vanliga utfallet gör.
        const usual = c.outcomes.auto ?? c.outcomes.success;
        const sn = c.sin ?? usual?.sin ?? null;
        return sn && sinReaches(sn.level, ctx.sheet.humanity)
          ? `Det här kan kosta dig en del av din mänsklighet: ${personalize(sn.act, tie).toLowerCase()}.`
          : null;
      })(),
      breaks: (() => {
        const usual = c.outcomes.auto ?? c.outcomes.success;
        const vows = usual?.breaks ?? (usual?.sin === undefined && c.sin?.breaks ? [c.sin.breaks] : []);
        const v = vows.find((x) => (ctx.vows ?? []).includes(x));
        return v
          ? `Det här bryter ditt löfte: ”${personalize((VOWS[v] ?? "").replaceAll("{band}", tie?.name ?? "någon du älskar"), tie)}”`
          : null;
      })(),
      audience: c.audience ?? null,
      binding: c.binding
        ? { confirm: personalize(c.binding.confirm, tie), witnesses: personalize(c.binding.witnesses, tie) }
        : null,
      beast:
        c.beast && ok && isHungry(ctx)
          ? `Du är hungrig. Sviker Självbehärskningen säger Odjuret: ${personalize(c.beast.label, tie)}`
          : null,
      tends: story.register === "court" ? tendsOf(c) : null,
      costs: costsOf(c),
      traits: c.roll
        ? c.roll.pool.map((r) => ({
            ref: r,
            label: TRAIT_LABEL[r.split(".")[1] ?? ""] ?? r,
            kind: traitKind(r),
          }))
        : null,
      helps: c.roll
        ? `${c.roll.pool.map((r) => TRAIT_LABEL[r.split(".")[1] ?? ""] ?? r).join(" + ")} mot ${c.roll.difficulty + td.difficulty}. ` +
          `Du slår ${diceWord(Math.max(1, poolOf(ctx, c.roll.pool) + td.dice))}.` +
          (td.dice || td.difficulty ? " Dina egenskaper räknas in." : "")
        : null,
    });
  }
  return {
    text: nodeText(node, ctx),
    choices,
    present: [...(node.present ?? []), ...ensemblePresent(node, ctx)],
    notices: [
      ...(node.notices ?? [])
        .filter((n) => n.when.every((w) => meets(ctx, w)))
        .map((n) => textFor(n.text, ctx)),
      // Statusarna syns i hur rummet tar emot rollen, första gången i varje scen.
      ...(nodeId === story.entry ? statusNotices(ctx, story) : []),
    ],
  };
}

/** Bandets namn i allt som sparas och visas efteråt: lägen, insikter, kunskap, bevis, rykten och minnen. */
function personalizeEffect(e: Effect, tie: StoryContext["tie"]): Effect {
  const p = (t: string) => personalize(t, tie);
  const out: Record<string, unknown> = { ...e };
  for (const k of ["note", "title", "text", "claim", "person"] as const)
    if (typeof out[k] === "string") out[k] = p(out[k] as string);
  if (e.type === "evidence") out.copy = { title: p(e.copy.title), text: p(e.copy.text) };
  if (e.type === "later") out.effects = e.effects.map((x) => personalizeEffect(x, tie));
  return out as unknown as Effect;
}

export interface StepResult {
  roll: Roll | null;
  /** Samvetsslaget, när valet var en synd som nådde rollens tröskel. */
  conscience: ConscienceResult | null;
  outcome: "success" | "failure" | "botch" | "auto";
  next: string | "END";
  text: string | null;
  effects: Effect[];
  /** Odjuret: höll rollen emot, eller tog det över repliken? Null när det inte prövades. */
  beast: "held" | "took" | null;
  /** Det som skrivs i hovets protokoll. */
  minutes: Outcome["minutes"] | null;
  /**
   * Gärningen som moralen räknar på, och om samvetet prövades. Null när valet inte rörde moralen alls. `act` är null
   * när ett försök aldrig blev en gärning.
   */
  moral: MoralReceipt | null;
  /** Löften som bröts igen: de står redan i Förvandlingen, och kvittot hänvisar dit. */
  vowsAgain: readonly string[];
}

export interface MoralReceipt {
  act: string | null;
  level: number;
  humanity: number;
  tested: boolean;
}

/**
 * Kvittots rad om moralen (omtestet 7 december, R3): vad som faktiskt hände och varför det räknas, eller inte räknas,
 * vid tröskeln. Synder räknas som i V20: en gärning på nivå N prövar samvetet när mänskligheten är N eller högre.
 */
export function moralLine(m: MoralReceipt): string {
  if (m.act === null) return "Försöket blev aldrig en gärning, så samvetet prövades inte.";
  const act = m.act.replace(/^./, (x) => x.toLowerCase()).replace(/[.!]$/, "");
  const rule = `Vid mänsklighet ${m.humanity} prövar synder på nivå ${m.humanity} och lägre samvetet`;
  return `Det du gjorde: ${act}. En synd på nivå ${m.level}. ${rule}, så det prövades${m.tested ? "" : " inte"}.`;
}

/** Kvittots rad när ett redan brutet löfte bryts igen (omtestet 7 december). */
export function vowAgainLine(vow: string, tie?: Tie | null): string {
  const line = VOWS[vow] ? personalize(VOWS[vow]!, tie) : null;
  return line
    ? `Du bröt löftet ”${line}” igen. Första gången står i Förvandlingen, i din dagbok.`
    : "Du bröt ett löfte igen. Första gången står i Förvandlingen, i din dagbok.";
}

export function choose(
  story: Story,
  nodeId: string,
  choiceId: string,
  ctx: StoryContext,
  rng: Rng,
): StepResult | Denied {
  const node = story.nodes[nodeId];
  const c = node?.choices.find((x) => x.id === choiceId);
  if (!node || !c) return deny("INVALID", "Det valet finns inte här.");
  if (!themesAllowed(c.themes, ctx) || !themesAllowed(story.themes, ctx))
    return deny("REQUIREMENT", "Det här valet innehåller något du har valt bort.");
  if (!(c.requires ?? []).every((r) => meets(ctx, r))) return deny("REQUIREMENT", "Det kan du inte göra.");
  if (node.exclusive && firstAvailable(node, ctx)?.id !== c.id)
    return deny("REQUIREMENT", "Det kan du inte göra.");
  let r: Roll | null = null;
  let key: StepResult["outcome"] = "auto";
  // Odjuret först: en hungrig roll slår Självbehärskning innan hon talar.
  let beast: StepResult["beast"] = null;
  if (c.beast && isHungry(ctx)) {
    // Odjurets röst: en tärning mindre att hålla emot med.
    const pool = ctx.selfControl - (hasTrait(ctx, "odjurets-rost") ? 1 : 0);
    const held = roll({ pool: Math.max(1, pool), difficulty: 7 }, rng);
    beast = held.result === "success" ? "held" : "took";
  }
  if (c.roll && beast !== "took") {
    const td = traitDice(ctx, c.roll.pool, story.register, c.audience);
    r = roll(
      {
        pool: poolOf(ctx, c.roll.pool) + td.dice,
        difficulty: Math.min(10, c.roll.difficulty + td.difficulty),
      },
      rng,
    );
    key = r.result;
    // Fasta händelser (always_caught): slaget slås och visas, men lyckas aldrig (T59). Det fasta syns inte i klienten.
    if (c.alwaysCaught && key === "success") key = "failure";
  }
  const out =
    beast === "took"
      ? c.beast!.outcome
      : (c.outcomes[key] ?? (key === "botch" ? c.outcomes.failure : undefined) ?? c.outcomes.auto);
  if (!out) return deny("INVALID", "Storyn saknar ett utfall här.");
  // Bandets namn i det som visas efteråt: lägen och insikter.
  const effects: Effect[] = (out.effects ?? []).map((e) => personalizeEffect(e, ctx.tie));
  // Det som faktiskt blev gjort: utfallets egen synd och egna löftesbrott, annars valets (M2).
  const sin = out.sin !== undefined ? out.sin : c.sin ? { level: c.sin.level, act: c.sin.act } : null;
  const breaks: readonly string[] =
    out.breaks ?? (out.sin === undefined && c.sin?.breaks ? [c.sin.breaks] : []);
  const act = personalize(sin?.act ?? c.sin?.act ?? c.label, ctx.tie);
  // Synden prövas efter att handlingen är gjord, vad slaget än gav. Samvete mot 8, utan Vilja. Högst ett prov per
  // gärning: ett steg är en gärning.
  let conscience: ConscienceResult | null = null;
  if (sin && sinReaches(sin.level, ctx.sheet.humanity)) {
    conscience = conscienceCheck(ctx.virtues?.conscience ?? 1, rng);
    if (conscience.result !== "held")
      effects.push({
        type: "humanity",
        amount: -1,
        ...(conscience.result === "broken" ? { conscience: -1 } : {}),
        reason: act,
      });
  }
  // Förvandlingen: ett löfte bryts vad Humanity än är. Det är ofta just då det inte märks.
  for (const vow of breaks)
    effects.push({ type: "vow", vow, line: transformationLine(vow, act, ctx.tie?.name ?? null) });
  const moral: MoralReceipt | null = sin
    ? { act, level: sin.level, humanity: ctx.sheet.humanity, tested: conscience !== null }
    : c.sin
      ? { act: null, level: c.sin.level, humanity: ctx.sheet.humanity, tested: false }
      : null;
  return {
    roll: r,
    conscience,
    outcome: key,
    next: out.next,
    text: out.text ? textFor(out.text, ctx) : null,
    effects,
    beast,
    minutes: out.minutes ?? null,
    moral,
    vowsAgain: breaks.filter((v) => ctx.brokenVows?.includes(v)),
  };
}

/** Noderna som ett val i noden kan leda till (inte END). */
/** Alla utfall ett val kan få, också när Odjuret tar över. */
function outcomesOf(c: Choice): Outcome[] {
  return [...Object.values(c.outcomes), c.beast?.outcome].filter((o): o is Outcome => !!o);
}

function exits(node: StoryNode): string[] {
  return node.choices.flatMap((c) =>
    outcomesOf(c)
      .filter((o): o is Outcome => !!o && o.next !== "END")
      .map((o) => o.next),
  );
}

/** Kan noden leda direkt till ett slut? */
function endsHere(node: StoryNode): boolean {
  return node.choices.some((c) => outcomesOf(c).some((o) => o.next === "END"));
}

/**
 * Kontroll vid publicering: alla val leder till noder som finns, alla noder går att nå från startnoden, och
 * från varje nod finns en väg till ett slut.
 */
export function validateStory(story: Story): string[] {
  const problems: string[] = [];
  if (!story.nodes[story.entry]) problems.push(`Startnoden ${story.entry} finns inte.`);
  // Det inre livet: varje rad har en röst, ett lager och en text.
  for (const node of Object.values(story.nodes))
    for (const l of node.inner ?? []) {
      if (!l.voice.trim() || !l.text.trim()) problems.push(`${node.id}: en inre rad saknar röst eller text.`);
      if (!INNER_TIERS.includes(l.tier)) problems.push(`${node.id}: lagret ${l.tier} finns inte.`);
    }

  // Nåbart: bara det som går att nå från startnoden räknas.
  const reached = new Set<string>();
  const queue = story.nodes[story.entry] ? [story.entry] : [];
  while (queue.length > 0) {
    const id = queue.shift()!;
    if (reached.has(id)) continue;
    reached.add(id);
    const node = story.nodes[id];
    if (node) for (const next of exits(node)) if (!reached.has(next) && story.nodes[next]) queue.push(next);
  }

  // Ett slut: noder som kan leda till END, direkt eller genom andra sådana noder.
  const canEnd = new Set<string>();
  let grew = true;
  while (grew) {
    grew = false;
    for (const node of Object.values(story.nodes)) {
      if (canEnd.has(node.id)) continue;
      if (endsHere(node) || exits(node).some((n) => canEnd.has(n))) {
        canEnd.add(node.id);
        grew = true;
      }
    }
  }

  for (const node of Object.values(story.nodes)) {
    if (node.choices.length === 0) problems.push(`Noden ${node.id} har inga val.`);
    else if (node.choices.every((c) => (c.requires ?? []).length > 0 || (c.themes ?? []).length > 0))
      problems.push(`Noden ${node.id} kan låsa fast spelaren: minst ett val behöver sakna krav.`);
    for (const c of node.choices) {
      const outs = Object.values(c.outcomes);
      if (outs.length === 0) problems.push(`Valet ${node.id}/${c.id} saknar utfall.`);
      if (c.roll && !c.outcomes.success)
        problems.push(`Valet ${node.id}/${c.id} har slag men inget utfall för framgång.`);
      if (c.roll && !c.outcomes.failure)
        problems.push(`Valet ${node.id}/${c.id} har slag men inget utfall för misslyckande.`);
      if (c.beast && !c.beast.label.trim())
        problems.push(`Valet ${node.id}/${c.id} har ett odjur utan replik.`);
      for (const o of outcomesOf(c)) {
        if (o.next !== "END" && !story.nodes[o.next])
          problems.push(`Valet ${node.id}/${c.id} leder till ${o.next}, som saknas.`);
      }
    }
  }
  for (const id of Object.keys(story.nodes))
    if (!reached.has(id)) problems.push(`Noden ${id} går inte att nå.`);
    else if (!canEnd.has(id)) problems.push(`Från noden ${id} finns ingen väg till ett slut.`);
  for (const node of Object.values(story.nodes))
    for (const c of node.choices)
      for (const o of outcomesOf(c))
        for (const e of o.effects ?? [])
          if (
            e.type === "later" &&
            (e.nights < 1 || e.nights > 28 || e.effects.some((x) => x.type === "later"))
          )
            problems.push(`Valet ${node.id}/${c.id} har en fördröjd följd som inte går att schemalägga.`);
          else if (
            e.type === "unless" ||
            (e.type === "later" && e.effects.some((x, i) => x.type === "unless" && i > 0))
          )
            problems.push(
              `Valet ${node.id}/${c.id} har ett villkor för ett löfte som inte står först i en fördröjd följd.`,
            );
  for (const node of Object.values(story.nodes))
    for (const c of node.choices)
      for (const o of outcomesOf(c)) {
        if (o.sin && (o.sin.level < 1 || o.sin.level > 10 || !o.sin.act.trim()))
          problems.push(
            `Valet ${node.id}/${c.id} har ett utfall med en synd utan nivå 1–10 eller beskrivning.`,
          );
        for (const v of o.breaks ?? [])
          if (!(v in VOWS)) problems.push(`Valet ${node.id}/${c.id} bryter ett löfte som inte finns: ${v}.`);
      }
  for (const node of Object.values(story.nodes))
    for (const c of node.choices)
      if (c.sin && (c.sin.level < 1 || c.sin.level > 10 || !c.sin.act.trim()))
        problems.push(`Valet ${node.id}/${c.id} har en synd utan nivå 1–10 eller beskrivning.`);
      else if (c.sin?.breaks && !(c.sin.breaks in VOWS))
        problems.push(`Valet ${node.id}/${c.id} bryter ett löfte som inte finns: ${c.sin.breaks}.`);
  for (const node of Object.values(story.nodes))
    for (const c of node.choices) {
      // Ett nedtonat val får inte avslöja dolda lägen: klockor, ämbeten eller vem bifiguren litar på.
      if (c.showWhenUnavailable && (c.requires ?? []).some(hidden))
        problems.push(`Valet ${node.id}/${c.id} visas nedtonat men beror på ett dolt läge.`);
      for (const o of outcomesOf(c))
        for (const e of o.effects ?? []) {
          const why = effectProblem(e);
          if (why) problems.push(`Valet ${node.id}/${c.id}: ${why}`);
        }
    }
  return problems;
}

const hidden = (c: Condition) =>
  (c.type === "scenario" && (c.clock !== undefined || c.turned !== undefined)) ||
  (c.type === "season" && c.legacy !== undefined) ||
  c.type === "office" ||
  c.type === "npc_vouched";

/** Kapital i hundradelar som K, med en decimal när det behövs: 200 → "2 K", 40 → "0,4 K". */
export function kronor(hundredths: number): string {
  const k = Math.round(hundredths / 10) / 10;
  return `${k.toLocaleString("sv-SE")} K`;
}

/** Kontroll av en enskild effekt mot effektkatalogens gränser. */
export function effectProblem(e: Effect): string | null {
  switch (e.type) {
    case "intrigue_clue":
    case "intrigue_accuse":
      return ["seller", "holder", "liar"].includes(e.role) ? null : "intrigen har bara tre frågor.";
    case "deed":
      return isDeed(e.deed) ? null : "handlingen finns inte i rykte-biblioteket.";
    case "propose":
      return /^[a-z0-9-]{2,40}$/.test(e.outcome) ? null : "utfallet saknar nyckel.";
    case "standing":
      if (e.label.trim().length < 2 || e.label.length > 40)
        return "en statusmarkör har en etikett på 2–40 tecken.";
      return e.event.trim().length >= 3 && e.event.length <= 300
        ? null
        : "en statusmarkör säger vad som hände.";
    case "affected":
      if (!e.person.trim() || !e.note.trim()) return "en följd behöver en person och en rad.";
      if (!/^[a-z0-9.-]+$/.test(e.key)) return "en följds nyckel är gemener, siffror, punkt och bindestreck.";
      if (!/^[a-z0-9-]+$/.test(e.place)) return "en följd hör till en plats ur platskatalogen.";
      return ["hjalp", "skada", "lofte", "mote"].includes(e.kind)
        ? null
        : "en följd är hjälp, skada, löfte eller möte.";
    case "capital":
      if (e.amount >= 0) return "en berättelse kan kosta kapital men inte ge det.";
      if (e.amount < -2000) return "en berättelse kostar högst 20 K.";
      return e.note.trim() ? null : "en kostnad behöver en rad.";
    case "business": {
      const p: string[] = [];
      if (Math.abs(e.loyalty ?? 0) > 2 || Math.abs(e.visibility ?? 0) > 2)
        p.push("lojalitet och synlighet ändras högst två steg åt gången.");
      if (Math.abs(e.level ?? 0) > 1) p.push("en rörelse växer eller krymper högst en nivå åt gången.");
      if ((e.capital ?? 0) > 0) p.push("en berättelse kan kosta kapital men inte ge det.");
      if (!e.note.trim()) p.push("en följd för en rörelse behöver en rad.");
      return p.length ? p.join(" ") : null;
    }
    case "boon":
      if (!e.terms.trim()) return "en tjänst behöver villkor.";
      if (e.level === "major") return "en större tjänst avtalas mellan spelare, inte i en story.";
      return null;
    case "npc":
      if ((e.delta ?? 0) < -2 || (e.delta ?? 0) > 2)
        return "en bifigurs inställning ändras högst två steg åt gången.";
      if (!e.note.trim()) return "ett minne hos en bifigur behöver en rad i historiken.";
      return null;
    case "relation":
      if ([e.trust, e.respect, e.loyalty].some((v) => (v ?? 0) < -2 || (v ?? 0) > 2))
        return "förtroende, respekt och lojalitet ändras högst två steg åt gången.";
      if (!e.trust && !e.respect && !e.loyalty && !e.belief)
        return "en relationsändring behöver förtroende, respekt, lojalitet eller något bifiguren tror.";
      if (e.belief !== undefined && !/^-?[a-zåäö ]{2,30}$/.test(e.belief))
        return "det bifiguren tror skrivs med små bokstäver, högst trettio tecken.";
      return null;
    case "opening": {
      const p: string[] = [];
      if (e.nights < 1 || e.nights > 14) p.push("en öppning gäller mellan en och fjorton nätter.");
      if (e.audience === "knows_npc" && !e.npc)
        p.push("en öppning till dem som känner bifiguren behöver bifigurens nyckel.");
      return p.length ? p.join(" ") : null;
    }
    case "evidence":
      if (!e.copy.text.trim()) return "ett bevis behöver en text för den som kommer efter.";
      return null;
    case "ripple":
      if (!/^[a-z0-9_.-]{2,60}$/.test(e.key))
        return "en rings nyckel får bara ha små bokstäver, siffror, punkt och streck.";
      return null;
    default:
      return null;
  }
}

/**
 * Vad ett val ändrade, i spelets ord, så att spelaren ser följderna direkt. Dolda saker (flaggor, klockor,
 * bidrag) nämns inte. `names` översätter bifigurernas nycklar till namn.
 */
export function effectNotes(
  effects: readonly Effect[],
  names: Readonly<Record<string, string>> = {},
): string[] {
  const notes: string[] = [];
  const add = (n: string) => {
    if (!notes.includes(n)) notes.push(n);
  };
  for (const e of effects)
    switch (e.type) {
      case "blood":
        if (e.amount !== 0) add(`${e.amount > 0 ? "+" : "−"}${Math.abs(e.amount)} blod`);
        break;
      case "willpower":
        if (e.amount !== 0) add(`${e.amount > 0 ? "+" : "−"}${Math.abs(e.amount)} Vilja`);
        break;
      case "exposure":
        add(e.amount > 0 ? "Någon kan ha sett något." : "Det blir lugnare här.");
        break;
      case "trace":
        add("Du lämnade spår efter dig.");
        break;
      case "lore":
        add(`Du har lärt dig något: ${e.title}.`);
        break;
      case "knowledge":
        add(`Du vet nu: ${e.title}.`);
        break;
      case "evidence":
        add(`Du har: ${e.title}.`);
        break;
      case "npc": {
        const who = names[e.npc] ?? "Bifiguren";
        add((e.delta ?? 0) < 0 ? `${who} kommer inte att glömma det här.` : `${who} kommer ihåg det här.`);
        break;
      }
      case "rumor":
        add("Du har hört ett rykte. Det finns i inkorgen.");
        break;
      case "humanity_check":
        add("Spelledningen bedömer vad det här gör med dig.");
        break;
      case "humanity":
        if (e.amount < 0)
          add(
            e.conscience
              ? "Något i dig gick sönder. Du har förlorat en del av din mänsklighet och ditt samvete."
              : "Du har förlorat en del av din mänsklighet.",
          );
        else if (e.amount > 0) add("Du har fått tillbaka en del av din mänsklighet.");
        break;
      case "tie":
        add(e.note);
        break;
      case "insight":
        add(`Insikt: ${e.title}.`);
        break;
      case "vow":
        add(e.line);
        break;
      case "tie_threat":
        add(
          e.active
            ? "Någon i natten vet om den du inte vill förlora."
            : "Hotet mot den du inte vill förlora är borta.",
        );
        break;
      case "intrigue_clue":
        add("Du har ett belägg. Om det håller vet du inte än.");
        break;
      case "intrigue_accuse":
        add("Det du sa inför hovet kan inte tas tillbaka.");
        break;
      case "later":
        add(
          e.effects[0]?.type === "unless"
            ? `Du har lovat något: ${e.effects[0].promise} Du har ${e.nights} nätter på dig.`
            : "Det här får följder längre fram.",
        );
        break;
      case "unless":
        break;
      case "business":
        add(e.note);
        break;
      case "capital":
        add(`${e.note} (${kronor(-e.amount)})`);
        break;
      case "affected":
        add(`${e.person}: ${e.note}`);
        break;
      case "standing":
        add(
          `Hovet talar om dig: ${e.label.toLowerCase()} (${e.positive ? "till din fördel" : "till din nackdel"}).`,
        );
        break;
      case "news":
        add("Det här kan hamna i tidningen.");
        break;
      case "opening":
        add("Andra i staden kan svara.");
        break;
      case "ripple":
        add("Om fler gör som du kommer staden att märka det.");
        break;
      case "scenario_start":
        add("Något har satts i rörelse i staden.");
        break;
      case "propose":
        add("Det du sa väger in när fursten avgör saken.");
        break;
      case "boon": {
        const who = names[e.npc] ?? "Bifiguren";
        add(e.direction === "npc_owes" ? `${who} står i skuld till dig.` : `Du står i skuld till ${who}.`);
        break;
      }
      default:
        break;
    }
  return notes;
}

/**
 * En effekt så som databasen faktiskt verkställde den. `amount` är den verkliga ändringen efter taket,
 * `result` säger till exempel om ett bevis blev originalet eller kopians uppgift.
 */
/** Hur valet träffade personen: hjälp, skada, ett löfte eller bara ett möte. */
export type AffectedKind = "hjalp" | "skada" | "lofte" | "mote";
export const AFFECTED_LABEL: Record<AffectedKind, string> = {
  hjalp: "fick hjälp",
  skada: "drabbades",
  lofte: "väntar på ett löfte",
  mote: "minns mötet",
};

export type AppliedEffect = Effect & {
  result?: "original" | "copy" | "new" | "known" | "started" | "unchanged";
  applied?: number;
  copyTitle?: string;
  /** Det en kostnad faktiskt drog, i hundradelar. */
  paid?: number;
};

/**
 * Kvittot efter ett val, byggt på det som faktiskt hände: blod efter taket, kopians uppgift i stället för
 * originalet, och ingenting om en uppgift som rollen redan kände till.
 */
export function resultNotes(
  applied: readonly AppliedEffect[],
  names: Readonly<Record<string, string>> = {},
): string[] {
  const notes: string[] = [];
  const effects: Effect[] = [];
  for (const a of applied) {
    if ((a.type === "blood" || a.type === "willpower") && a.applied !== undefined) {
      if (a.applied === 0 && a.amount > 0)
        notes.push(a.type === "blood" ? "Du kan inte ta emot mer blod." : "Din Vilja är redan full.");
      else effects.push({ ...a, amount: a.applied });
      continue;
    }
    // Erfarenhet i krönikan: bara det som faktiskt gavs, med varifrån det kom (planen 14 december).
    if (a.type === "xp") {
      if ((a.applied ?? 0) > 0) notes.push(`+${a.applied} erfarenhetspoäng: ${a.note ?? "erfarenhet"}`);
      continue;
    }
    if (a.type === "capital" && a.paid !== undefined) {
      if (a.paid === 0) notes.push("Du hade inga pengar att betala med.");
      else effects.push({ ...a, amount: -a.paid });
      continue;
    }
    if (a.type === "evidence" && a.result === "copy") {
      effects.push({ type: "knowledge", key: a.key, title: a.copyTitle ?? a.copy.title, text: a.copy.text });
      continue;
    }
    if (a.type === "knowledge" && a.result === "known") continue;
    if (a.type === "scenario_start" && a.result === "unchanged") continue;
    if (a.type === "boon" && a.result === "unchanged") continue;
    // Ett löfte som inte gavs, eller redan är brutet, nämns inte.
    if (a.type === "vow" && a.result === "unchanged") continue;
    effects.push(a);
  }
  return [...effectNotes(effects, names), ...notes];
}

/**
 * Ett löfte med deadline. Hålls det inte inom `nights` nätter (flaggan `kept` sätts inte), verkställs `broken`. Till
 * dess står `text` bland rollens löften.
 */
export function promise(opts: {
  kept: string;
  text: string;
  nights: number;
  broken: readonly Effect[];
  note: string;
  /** Flagga som sätts när rollen omförhandlar i förväg (korrigeringsplanen 12 dec). */
  renegotiated?: string;
  /** Scenen där löftet hålls. */
  scene?: string;
}): Effect {
  return {
    type: "later",
    nights: opts.nights,
    note: opts.note,
    effects: [
      {
        type: "unless",
        flag: opts.kept,
        promise: opts.text,
        ...(opts.renegotiated ? { renegotiated: opts.renegotiated } : {}),
        ...(opts.scene ? { scene: opts.scene } : {}),
      },
      ...opts.broken,
    ],
  };
}

/** Ett löftes läge, i ord: "brutet", "hållet" och "väntar" ska gå att läsa utan färg. */
export type PromiseStatus = "vantar" | "hallet" | "brutet" | "omforhandlat";
export const PROMISE_STATUS_LABEL: Record<PromiseStatus, string> = {
  vantar: "Väntar",
  hallet: "Hållet",
  brutet: "Brutet",
  omforhandlat: "Omförhandlat",
};

/* ---------------------------------------------------------------------------------------------------------------
 * Uppdragsväven. Sidouppdrag som leder till varandra: inga återvändsgränder, inga upprepade scener.
 * ------------------------------------------------------------------------------------------------------------- */

/** Spårets nyckel för en story i en väv. */
export function leadKey(storyId: string): string {
  return `spår.${storyId}`;
}

/** Ett spår till en annan story: en kunskap rollen får, som öppnar nästa uppdrag. */
export function lead(storyId: string, title: string, text: string): Effect {
  return { type: "knowledge", key: leadKey(storyId), title, text, certainty: "trolig" };
}

/** Villkoret för en story som man bara hittar genom ett spår. */
export function followsLead(storyId: string): Condition {
  return { type: "knows", key: leadKey(storyId) };
}

function normalized(text: string): string {
  return text.toLowerCase().replace(/\s+/g, " ").trim();
}

/**
 * Vad som är fel i uppdragsvävarna. Körs i CI.
 * - Varje story i en väv upplevs en gång.
 * - Varje slut i en story som inte är vävens sista lämnar ett spår till en annan story i samma väv.
 * - Varje spår pekar på en story som finns, hör till väven och kräver spåret.
 * - Varje story i väven utom den första nås genom ett spår.
 * - Ingen scen upprepas: ingen nodtext förekommer två gånger bland alla stories.
 */
export function webProblems(stories: readonly Story[]): string[] {
  const out: string[] = [];
  const byId = new Map(stories.map((s) => [s.id, s]));
  const reached = new Set<string>();
  for (const s of stories) {
    if (!s.web) continue;
    if (s.cooldown !== "once") out.push(`${s.id}: en story i en väv upplevs en gång (cooldown "once").`);
    for (const node of Object.values(s.nodes)) {
      for (const c of node.choices) {
        for (const o of Object.values(c.outcomes)) {
          if (!o) continue;
          const leads = (o.effects ?? []).flatMap((e) =>
            e.type === "knowledge" && e.key.startsWith("spår.") ? [e.key.slice("spår.".length)] : [],
          );
          for (const target of leads) {
            const t = byId.get(target);
            if (!t) out.push(`${s.id}/${node.id}/${c.id}: spåret leder till ${target}, som inte finns.`);
            else if (t.web?.id !== s.web.id) out.push(`${s.id}: spåret till ${target} leder ut ur väven.`);
            else if (!(t.requires ?? []).some((r) => r.type === "knows" && r.key === leadKey(target)))
              out.push(`${target}: storyn kräver inte sitt spår och syns för tidigt.`);
            else reached.add(target);
          }
          if (o.next === "END" && !s.web.final && leads.length === 0)
            out.push(`${s.id}/${node.id}/${c.id}: slutet leder ingenstans. Lämna ett spår vidare i väven.`);
        }
      }
    }
  }
  const webs = new Map<string, Story[]>();
  for (const s of stories) if (s.web) webs.set(s.web.id, [...(webs.get(s.web.id) ?? []), s]);
  for (const [id, list] of webs) {
    const firsts = list.filter(
      (s) => !(s.requires ?? []).some((r) => r.type === "knows" && r.key.startsWith("spår.")),
    );
    if (firsts.length !== 1) out.push(`väven ${id}: ska ha precis en första story, har ${firsts.length}.`);
    if (!list.some((s) => s.web?.final)) out.push(`väven ${id}: saknar en sista story.`);
    for (const s of list)
      if (!firsts.includes(s) && !reached.has(s.id)) out.push(`${s.id}: inget spår leder hit.`);
  }
  const seen = new Map<string, string>();
  for (const s of stories) {
    for (const node of Object.values(s.nodes)) {
      const texts = [node.text, ...(node.variants ?? []).map((v) => v.text)];
      for (const t of texts) {
        const k = normalized(t);
        if (k.length < 40) continue;
        const prev = seen.get(k);
        if (prev && prev !== `${s.id}/${node.id}`) out.push(`${s.id}/${node.id}: samma scen som ${prev}.`);
        else seen.set(k, `${s.id}/${node.id}`);
      }
    }
  }
  return out;
}

/** Hur rummet tar emot rollen efter hennes statusar (Björn, 12 december: statusarna ska ändra beteenden). */
const STATUS_NOTICES: Readonly<Record<"court" | "street", readonly { status: string; text: string }[]>> = {
  court: [
    {
      status: "i-onad",
      text: "Ingen ger dig ordet först. När du talar ser harpyorna på varandra i stället för på dig.",
    },
    {
      status: "utfryst:hovet",
      text: "Det blir tomt omkring dig när du ställer dig. Ingen säger något. Det behövs inte.",
    },
    {
      status: "favorit",
      text: "Någon flyttar sig så att du får plats längre fram. Det har inte gått obemärkt förbi.",
    },
    { status: "misstankt", text: "Ruth står så att hon ser dig hela tiden. Hon gör ingen hemlighet av det." },
    {
      status: "i-ropet",
      text: "Folk vänder sig om när du kommer in. Det du säger i kväll kommer att återberättas.",
    },
    {
      status: "skuldsatt",
      text: "Den du står i skuld till nickar åt dig från andra sidan rummet. Det är en påminnelse.",
    },
  ],
  street: [
    { status: "utfryst:gatan", text: "Den som brukar nicka åt dig tittar åt ett annat håll i kväll." },
    {
      status: "i-ropet",
      text: "Någon på andra sidan gatan säger ditt namn till någon annan. Du har blivit någon man pratar om.",
    },
    {
      status: "misstankt",
      text: "En bil har stått med motorn igång vid hörnet sedan du kom. Den är kvar när du går.",
    },
  ],
};

function statusNotices(ctx: StoryContext, story: Story): string[] {
  const register = story.register ?? (story.type === "personal" ? "private" : "street");
  const reg = register === "court" ? "court" : register === "street" ? "street" : null;
  if (!reg) return [];
  const st = ctx.statuses ?? [];
  return STATUS_NOTICES[reg]
    .filter((n) => (n.status === "favorit" ? st.some((x) => x.startsWith("favorit")) : st.includes(n.status)))
    .slice(0, 2)
    .map((n) => n.text);
}
