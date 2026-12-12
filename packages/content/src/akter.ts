/**
 * Personakterna (steg 4). Allt spelet vet om människorna och vampyrerna i Vinterhamn, som rollen långsamt fyller i:
 * var de bor, vad de lever av, var de jagar, hur deras nätter ser ut och vad de döljer. Akten är källdata. Rollen
 * får se en rad först när hon har tagit reda på den: genom att skugga, fråga runt, pressa eller läsa ett bevis.
 *
 * Hemligheterna är hemlighetsekonomins valuta (steg 5). Varje hemlighet har ett värde (1–3: hur illa det är om den
 * kommer ut) och vad den som pressas med den helst ger: pengar, ett svar eller en tjänst. Den som pressas kan också
 * slå tillbaka.
 */

export type Leverage = "betalar" | "berättar" | "tjänst";

export interface Secret {
  key: string;
  /** Det rollen får veta, i hennes egna ord. */
  text: string;
  /** Hur illa det är om det kommer ut: 1 obehagligt, 2 skadligt, 3 förödande. */
  value: 1 | 2 | 3;
  /** Vad den som pressas med hemligheten helst ger. */
  gives: Leverage;
  /** Det hen berättar om hen väljer att berätta: en kunskap rollen får. */
  tells?: { key: string; title: string; text: string };
}

export interface Dossier {
  slug: string;
  /** Var hen bor: området och något om stället. */
  home: { area: string; text: string };
  /** Vad hen lever av. */
  income: string;
  /** Var hen jagar, för vampyrerna. */
  hunts?: { area: string; text: string };
  /** Hur nätterna brukar se ut. */
  routine: string;
  secrets: readonly Secret[];
  /** Hur hen svarar den som pressar: hårdare, eller hellre betala. 1 viker lätt, 3 slår tillbaka. */
  spine: 1 | 2 | 3;
  /** Hur mycket kapital hen kan betala, i K. */
  purse: number;
}

export const DOSSIERS: readonly Dossier[] = [
  {
    slug: "nadja",
    home: {
      area: "soderport",
      text: "En lägenhet ovanför Sista Skiftet, med igenmålade fönster och tre lås på dörren.",
    },
    income: "Klubben, och det folk är skyldiga henne.",
    hunts: {
      area: "soderport",
      text: "Bakgården bakom klubben, sent, bland dem som inte minns hur kvällen slutade.",
    },
    routine: "Bakom baren från stängning till gryning. Räknar kassan klockan fyra, ensam.",
    secrets: [
      {
        key: "nadja.branden",
        text: "Natten hamnen brann bar Nadja ut två dödliga, och lät en tredje brinna för att Ruth sa att hon skulle.",
        value: 2,
        gives: "berättar",
        tells: {
          key: "akt.nadja.ruths-order",
          title: "Ruths order",
          text: "Ruth gav ordern att lämna den tredje i branden. Nadja lydde. Ingen av dem har förlåtit sig själv, eller den andra.",
        },
      },
      {
        key: "nadja.skulden",
        text: "Sista Skiftet går med förlust. Nadja lånar av någon i Wien, och betalar i tjänster ingen ser.",
        value: 3,
        gives: "betalar",
      },
    ],
    spine: 3,
    purse: 6,
  },
  {
    slug: "lea-nordin",
    home: {
      area: "gamla-stan",
      text: "En etta på Kyrkogatan med tidningar till taket och en katt som heter Pulitzer.",
    },
    income: "Frilanslön från Vinterhamns Tidning, och lite för många kreditkort.",
    routine: "Skriver på natten, på kafé eller i redaktionens tomma lokaler. Sover till lunch.",
    secrets: [
      {
        key: "lea.kallan",
        text: "Lea har en källa inom hamnbolaget som ger henne kopior av lastlistor. Källan är Annika Salo.",
        value: 2,
        gives: "berättar",
        tells: {
          key: "akt.lea.filmen",
          title: "Vad Lea har sett",
          text: "Lea har sett en stillbild ur filmen från kaj 4. Hon tror att den är manipulerad. Hon vill att den ska vara det.",
        },
      },
      {
        key: "lea.lanet",
        text: "Lea är skyldig sjuttio tusen till fel personer, och de har börjat ringa hennes mamma.",
        value: 1,
        gives: "tjänst",
      },
    ],
    spine: 2,
    purse: 1,
  },
  {
    slug: "annika-salo",
    home: { area: "kajerna", text: "Ett radhus i Lilla Varvet, med en trädgård hon aldrig hinner sköta." },
    income: "Lön som hamninspektör. Och ett kuvert varje månad, som hon inte öppnar.",
    routine: "Kaj 4 hela natten. Ringer sin dotter klockan sex, innan dottern går till skolan.",
    secrets: [
      {
        key: "annika.kuvertet",
        text: "Annika tar emot ett kuvert med pengar varje månad för att godkänna laster utan att titta.",
        value: 3,
        gives: "berättar",
        tells: {
          key: "akt.annika.avsandaren",
          title: "Vem som betalar Annika",
          text: "Kuverten kommer från Rederiet Norrström. Den som lämnar dem har handskar, också på sommaren.",
        },
      },
    ],
    spine: 1,
    purse: 3,
  },
  {
    slug: "bo-vik",
    home: {
      area: "kajerna",
      text: "Ett radhus i Söderport med en gräsmatta han inte hinner klippa och en hund som inte är hans.",
    },
    income: "Lön som nattchef. Spelskulder som äter upp den.",
    routine: "Kaj 4 från tolv till två. Kortspel på torsdagar, i lagret bakom Centralstationen.",
    secrets: [
      {
        key: "bo.kortet",
        text: "Bo lånade ut sitt passerkort för att betala en spelskuld, och har ljugit om det sedan.",
        value: 2,
        gives: "berättar",
        tells: {
          key: "akt.bo.handskarna",
          title: "Mannen han lånade ut kortet till",
          text: "Mannen med handskarna bor på hotellet vid färjeterminalen. Han betalar kontant och lämnar aldrig rummet på dagen.",
        },
      },
    ],
    spine: 1,
    purse: 1,
  },
  {
    slug: "tove-svarte",
    home: { area: "gamla-stan", text: "Ett rum under Stadsmuseet som bara hon har nyckel till." },
    income: "Hovets tionde, och museets nattbudget.",
    hunts: {
      area: "gamla-stan",
      text: "Aldrig i Elysium. Hon tar tåget till Centralstationen och dricker av resande.",
    },
    routine: "I dörren till Stadsmuseet från skymning till gryning. Läser den svarta boken när ingen ser.",
    secrets: [
      {
        key: "tove.bladet",
        text: "Bladet som saknas ur den svarta boken var Toves eget: ett namn hon strök för att skydda någon.",
        value: 3,
        gives: "tjänst",
      },
    ],
    spine: 3,
    purse: 4,
  },
  {
    slug: "alva-hed",
    home: {
      area: "gamla-stan",
      text: "En våning vid Stora Teatern, full av kostymer från föreställningar som aldrig blev av.",
    },
    income: "Teaterns styrelse, och gåvor från dem hon har gjort tjänster.",
    hunts: { area: "soderport", text: "Efter föreställningarna, bland dem som vill bli sedda." },
    routine: "Teatern till midnatt, sedan Elysium eller en salong. Aldrig samma väg hem två nätter i rad.",
    secrets: [
      {
        key: "alva.harolden",
        text: "Alva har lovat bort samma tjänst till tre personer. Hon räknar med att bara en av dem kommer att kräva den.",
        value: 2,
        gives: "tjänst",
      },
    ],
    spine: 2,
    purse: 5,
  },
  {
    slug: "agnes-wrede",
    home: {
      area: "gamla-stan",
      text: "Ingen vet. Den som har följt efter henne har inte kommit tillbaka och berättat.",
    },
    income: "Fastigheter, auktioner och hela hamnens tionde.",
    hunts: { area: "gamla-stan", text: "Hon jagar inte. Någon för henne det hon behöver." },
    routine: "Elysium på lördagar. Resten av veckan syns hon inte, men hon vet vad som händer.",
    secrets: [
      {
        key: "agnes.isen",
        text: "Agnes Wredes sire dog vintern då isen låg till Fyrskäret. Ingen har sett kroppen.",
        value: 3,
        gives: "tjänst",
      },
    ],
    spine: 3,
    purse: 20,
  },
  {
    slug: "carl-holm",
    home: {
      area: "gamla-stan",
      text: "Ett hörnrum i Stadsarkivet, med en säng ingen har sett honom sova i.",
    },
    income: "Seneschalens arvode, och protokollet: den som vill stå i det betalar.",
    hunts: { area: "centralstationen", text: "I väntsalen, bland dem som har missat sista tåget." },
    routine: "Protokollet till midnatt, arkivet efter. Han antecknar allt.",
    secrets: [
      {
        key: "carl.protokollet",
        text: "Carl för två protokoll: ett för fursten, och ett för sig själv, där det står vad som verkligen sades.",
        value: 3,
        gives: "berättar",
        tells: {
          key: "akt.carl.holm-och-soner",
          title: "Holm & Söner",
          text: "I Carls eget protokoll står vem som äger Holm & Söner: han själv, under det namn han hade som dödlig. Lånet med kaj 4 som säkerhet går till honom.",
        },
      },
    ],
    spine: 2,
    purse: 8,
  },
  {
    slug: "ruth",
    home: {
      area: "kajerna",
      text: "En container på varvet som hon har gjort om till ett rum, med kaffe och en luftmadrass.",
    },
    income: "Sheriffens del av tiondet. Det räcker inte.",
    hunts: {
      area: "kajerna",
      text: "Nattskiften på kajerna. Hon tar från dem som ändå inte borde vara där.",
    },
    routine: "Går kajerna från elva till tre. Sitter sedan på varvet och ser på vattnet.",
    secrets: [
      {
        key: "ruth.filmen",
        text: "Ruth var på kaj 4 den natten. Hon säger att hon kom efteråt. Hon kom före, och hon gick därifrån utan att göra något.",
        value: 3,
        gives: "tjänst",
      },
    ],
    spine: 3,
    purse: 2,
  },
  {
    slug: "viktor",
    home: {
      area: "farjelaget",
      text: "Ett rum hos sin syster i Biskopsgården, sedan han slutade våga sova hemma.",
    },
    income: "Nattarbete vid reservporten, och sjukskrivning sedan natten med filmen.",
    routine: "Röker vid reservporten mellan tre och fyra. Ringer sin syster varje timme.",
    secrets: [
      {
        key: "viktor.kopian",
        text: "Viktor har en kopia av filmen i skåp 41 på Färjeläget. Nyckeln bär han runt halsen.",
        value: 3,
        gives: "berättar",
        tells: {
          key: "akt.viktor.skap41",
          title: "Skåp 41",
          text: "Kopian av filmen ligger i skåp 41 på Färjeläget. Viktor har nyckeln, och han har sagt det till en person till.",
        },
      },
    ],
    spine: 1,
    purse: 0,
  },
  {
    slug: "inez-sand",
    home: { area: "farjelaget", text: "En tjänstebostad ovanför Nattkliniken, med utsikt mot terminalen." },
    income: "Lön som administratör. Och blod hon inte borde sälja.",
    routine: "Nattkliniken från tio till sex. Hon gör inventering av blodlagret själv, varje natt.",
    secrets: [
      {
        key: "inez.lagret",
        text: "Inez säljer blodpåsar ur klinikens lager till den som betalar. Hon är någons ghoul, och det är inte fursten.",
        value: 3,
        gives: "betalar",
      },
    ],
    spine: 2,
    purse: 2,
  },
  // Harpyorna (Björn, 12 december).
  {
    slug: "henrietta-lowe",
    home: {
      area: "gamla-stan",
      text: "En salong i en våning vid Domkyrkan, där klockorna står stilla på kvart över tre.",
    },
    income: "Arv från en grosshandlarfamilj som slutade fråga var hon tog vägen för hundra år sedan.",
    hunts: { area: "gamla-stan", text: "Bland gästerna i sin egen salong, aldrig två gånger av samma." },
    routine:
      "Salong varje torsdag. Elysium de andra nätterna, alltid vid samma pelare, med ett glas hon inte dricker ur.",
    secrets: [
      {
        key: "henrietta.boken",
        text: "Henrietta för en egen bok över hovets tjänster, och den stämmer inte med seneschalens. Hennes är mer sann.",
        value: 3,
        gives: "berättar",
        tells: {
          key: "henrietta.skulderna",
          title: "Henriettas bok",
          text: "Enligt Henrietta Löwe står seneschalen Carl Holm i skuld till furstinnan sedan isvintern 1911.",
        },
      },
    ],
    spine: 3,
    purse: 6,
  },
  {
    slug: "felix-ahlgren",
    home: { area: "gamla-stan", text: "Ovanför sitt konsthandlarlager, bakom en dörr utan namn." },
    income: "Konsthandeln, och provision på det som byter ägare vid hovet.",
    hunts: { area: "soderport", text: "Vid vernissager, bland dem som har druckit för mycket vin." },
    routine: "Handeln till midnatt, sedan Elysium. Han skriver ner varje pris han hör och vem som sa det.",
    secrets: [
      {
        key: "felix.forfalskningen",
        text: "Hälften av det Felix sålt till hovet de senaste tio åren är kopior. Han vet vilka.",
        value: 2,
        gives: "betalar",
      },
    ],
    spine: 1,
    purse: 8,
  },
  {
    slug: "oscar-rehn",
    home: { area: "gamla-stan", text: "En lägenhet som hans sire äger och som han inte får möblera om." },
    income: "Bolag som hans sire har skrivit över i hans namn, och som han inte får sälja.",
    hunts: { area: "centralstationen", text: "Bland affärsresenärer på nattåget, som Ventrue brukar." },
    routine: "Ett kontor till midnatt. Elysium efter, där han står närmast den som just har vunnit.",
    secrets: [
      {
        key: "oscar.siren",
        text: "Oscar Rehns sire har lämnat staden utan lov, och Oscar sköter hennes affärer som om hon fortfarande var här.",
        value: 3,
        gives: "tjänst",
      },
    ],
    spine: 1,
    purse: 5,
  },
  {
    slug: "margit-sjoo",
    home: {
      area: "soderport",
      text: "Ett vindsrum med väggarna fulla av rim, några av dem skrivna innan hon förvandlades.",
    },
    income:
      "Ett stipendium från en stiftelse som ingen har hört talas om, och dikter som hon läser upp för pengar.",
    hunts: {
      area: "soderport",
      text: "Bland dem som sitter uppe för länge på Sista Skiftet, när de har slutat lyssna.",
    },
    routine:
      "Läser dikter i Elysium när ingen har bett henne. Försvinner i tre nätter varje månad och säger att hon har skrivit.",
    secrets: [
      {
        key: "margit.klanen",
        text: "Margit Sjöö är inte Toreador. Hon är Malkavian, och hovet vet det inte.",
        value: 3,
        gives: "tjänst",
      },
    ],
    spine: 2,
    purse: 2,
  },
];

export function dossierBySlug(slug: string): Dossier | undefined {
  return DOSSIERS.find((d) => d.slug === slug);
}
