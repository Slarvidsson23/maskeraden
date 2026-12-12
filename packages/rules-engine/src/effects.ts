/**
 * Effektkatalogen: alla effekter som berättelser (stories), scenarier, agendor och spelledningen kan ge
 * staden. Samma effekt verkställs på samma sätt oavsett källa. Katalogen anger vilka källor som får använda
 * effekten, vem som får veta något och hur den bokförs. Verkställigheten sker i databasen
 * (apply_story_effects och apply_world_effects), aldrig i klienten.
 */

export type EffectSource = "story" | "scenario" | "agenda" | "staff";

export interface EffectInfo {
  /** Vilka källor som får använda effekten. */
  sources: readonly EffectSource[];
  /** Vem som får veta något, i spelets ord. */
  visibility: string;
  /** Hur effekten bokförs så att den inte räknas två gånger. */
  bookkeeping: string;
}

export const EFFECTS: Readonly<Record<string, EffectInfo>> = {
  blood: { sources: ["story"], visibility: "Rollen.", bookkeeping: "En gång per storysteg." },
  willpower: { sources: ["story"], visibility: "Rollen.", bookkeeping: "En gång per storysteg." },
  exposure: {
    sources: ["story", "scenario", "agenda", "staff"],
    visibility: "Ingen direkt. Märks som oro i området.",
    bookkeeping: "Ändrar områdets Exponering inom 0–10.",
  },
  trace: {
    sources: ["story"],
    visibility: "Ingen. Kan upptäckas av hundar och domäninnehavare vid nattbytet.",
    bookkeeping: "Ett spår per steg.",
  },
  flag: { sources: ["story"], visibility: "Ingen. Styr senare stories.", bookkeeping: "Skrivs över." },
  capital: {
    sources: ["story"],
    visibility: "Rollen, i kvittot och huvudboken.",
    bookkeeping: "Ett köp per steg, aldrig mer än rollen har.",
  },
  deed: {
    sources: ["story"],
    visibility: "Rollen, som ord: hur kretsarna ser på henne, epitet och statusar.",
    bookkeeping: "En rad i handlingsloggen per steg.",
  },
  standing: {
    sources: ["story"],
    visibility: "Rollen, och den som läser hovets statusmarkörer i rollens stad.",
    bookkeeping: "Högst en markör per händelse och krets.",
  },
  affected: {
    sources: ["story"],
    visibility: "Rollen: kvittot och raden under platsens namn. Personen själv märker följden i nästa scen.",
    bookkeeping: "En rad per steg och person; flaggan skrivs över.",
  },
  lore: { sources: ["story"], visibility: "Rollen.", bookkeeping: "En gång per roll och lore." },
  rumor: {
    sources: ["story", "scenario", "agenda", "staff"],
    visibility: "Rollen, och de hon berättar för.",
    bookkeeping: "Ett rykte per steg.",
  },
  humanity_check: {
    sources: ["story"],
    visibility: "Spelledningen bedömer.",
    bookkeeping: "En post i bedömningskön.",
  },
  news: {
    sources: ["story", "scenario", "agenda"],
    visibility: "Alla, i nyhetsflödet. Sanningen bakom stannar på servern.",
    bookkeeping: "En nyhet per steg.",
  },
  later: {
    sources: ["story"],
    visibility: "Rollen, när följden inträffar.",
    bookkeeping: "Schemaläggs en gång; körs av nattbytet.",
  },
  tie_threat: {
    sources: ["story"],
    visibility: "Rollen, på bandkortet och i nattkompassen.",
    bookkeeping: "Ett eget fält bredvid bandets läge. Försvinner först när det hanteras.",
  },
  intrigue_clue: {
    sources: ["story"],
    visibility: "Rollen, som ett belägg. Vem det pekar på avgör spelservern ur stadens lottade intrig.",
    bookkeeping: "Blir ett belägg om den skyldige eller ett falskt spår, en gång per nyckel.",
  },
  intrigue_accuse: {
    sources: ["story"],
    visibility: "Hovet, och rollen när hon får veta om hon hade rätt.",
    bookkeeping: "Spelservern jämför med den lottade intrigen och sätter utfallet.",
  },
  relation: {
    sources: ["story"],
    visibility: "Rollen, i bifigurens akt under Människor.",
    bookkeeping: "Förtroendet inom −3 till 3; samma påstående sparas en gång.",
  },
  boon: {
    sources: ["story"],
    visibility: "Rollen, under Hov, Tjänster. Hemlig för andra.",
    bookkeeping: "En gång per roll, bifigur och villkor.",
  },
  knowledge: {
    sources: ["story"],
    visibility: "Rollen. Kan berättas vidare med lägre säkerhet.",
    bookkeeping: "En gång per roll och nyckel.",
  },
  evidence: {
    sources: ["story"],
    visibility: "Den som har beviset. Kan lämnas över; den som lämnar får kvitto när det används vid hovet.",
    bookkeeping: "Originalet finns en gång i staden. Den som kommer efter får kopians kunskap.",
  },
  npc: {
    sources: ["story", "scenario", "staff"],
    visibility: "Rollen ser sin egen relation. Andra märker den genom hur bifiguren beter sig.",
    bookkeeping: "Inställningen hålls inom −3 till 3. Historiken sparas.",
  },
  contribution: {
    sources: ["story"],
    visibility: "Ingen direkt. Ger XP vid berättelseavslut.",
    bookkeeping: "En gång per scenario, roll och slag.",
  },
  clock: {
    sources: ["story", "scenario", "agenda", "staff"],
    visibility: "Offentliga klockor syns för alla, dolda bara för spelledningen.",
    bookkeeping: "Högst ett steg per effekt, inom klockans gränser.",
  },
  opening: {
    sources: ["story", "scenario", "staff"],
    visibility: "De som hör till målgruppen. Den som satte igång den får kvitto när någon svarar, utan namn.",
    bookkeeping: "En öppning per nyckel i krönikan, en mottagarrad per roll.",
  },
  revoke_mandate: {
    sources: ["scenario", "staff"],
    visibility: "Alla, på hovets bräde.",
    bookkeeping: "Ett gällande mandat dras in.",
  },
  edict: { sources: ["scenario", "staff"], visibility: "Alla, som påbud.", bookkeeping: "Ett påbud." },
  ripple: {
    sources: ["story"],
    visibility:
      "Ingen direkt. När tillräckligt många har gjort samma sak når det staden vid nattbytet som nyhet, rykte och följd. De som bidrog får kvitto utan andras namn.",
    bookkeeping: "En gång per roll och ring. En ring når staden en gång.",
  },
  scenario_start: {
    sources: ["story"],
    visibility: "Alla som scenariots krokar riktar sig till.",
    bookkeeping: "Startar bara ett planerat scenario. Ett pågående eller avslutat påverkas inte.",
  },
  phase: {
    sources: ["scenario", "agenda", "staff"],
    visibility: "De som får nästa fas krokar.",
    bookkeeping: "Fasen går bara framåt.",
  },
  propose: {
    sources: ["scenario", "agenda", "staff", "story"],
    visibility: "Spelledningen. I enspelarläget ingen förrän scenariot avgörs; då går utfallet ut som nyhet.",
    bookkeeping:
      "Ett förslag om avslut åt gången; ett förslag ur en berättelse ersätter det som fanns. Spelledningen avgör, och i enspelarläget avgörs huvudscenariot med förslaget när kapitlet tar slut.",
  },
};

/** Effekter som en vändpunkt eller ring aldrig får ha: de avgör en persons skuld eller ett mandat. */
export const DECIDING_EFFECTS: readonly string[] = ["revoke_mandate"];

/** Får källan använda effekten? */
export function effectAllowed(type: string, source: EffectSource): boolean {
  return EFFECTS[type]?.sources.includes(source) ?? false;
}
