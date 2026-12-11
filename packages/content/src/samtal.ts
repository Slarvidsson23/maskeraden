/**
 * Samtal med människorna på platserna. Varje samtal börjar i scenen, när bifiguren är där, och har flera
 * steg med följdval. Det bifiguren minns av rollen (inställning och minnen) ändrar vad hon säger och vad
 * som går att be om. Samtalen kan föras om i nästa kapitel; minnet finns kvar.
 */
import type { Story } from "../../rules-engine/src/index.ts";

export const SAMTAL_NADJA: Story = {
  id: "samtal-nadja",
  version: 1,
  title: "Ett glas hos Nadja",
  teaser: "Nadja har ställt fram ett glas som ingen beställt. Det står framför den tomma stolen bredvid dig.",
  type: "personal",
  area: "soderport",
  conversation: { place: "sista-skiftet", npc: "nadja" },
  themes: [],
  hours: 0,
  cooldown: "chapter",
  entry: "start",
  nodes: {
    start: {
      id: "start",
      text: "Basen går genom golvet. Nadja torkar disken med en trasa som har sett bättre dagar och ställer fram ett glas med något mörkt i. ”Det är inte vin. Drick inte. Det är för att folk ska tro att du hör hemma här.” Hon lutar sig fram. ”Så. Vem är du, och vad vill du ha av min stad?”",
      variants: [
        {
          when: [{ type: "npc", npc: "nadja", min: 2 }],
          text: "Nadja ser dig i dörren och ställer fram ett glas innan du hunnit sätta dig. ”Du igen. Bra. Sätt dig där jag ser dig.” Hon knackar två gånger på bardisken med ringen. ”Vad behöver du i natt?”",
        },
        {
          when: [{ type: "npc", npc: "nadja", max: -1 }],
          text: "Nadja ser dig komma och fortsätter torka samma fläck på disken. ”Jag har inget glas för dig i kväll.” Hon ser inte upp. ”Säg det du ska och gå sedan.”",
        },
      ],
      choices: [
        {
          id: "honest",
          label: "Säg som det är: du är ny och vet inte hur något fungerar.",
          intent: "Få Nadjas hjälp genom att inte låtsas.",
          outcomes: {
            auto: {
              next: "advice",
              text: "Hon nickar långsamt. ”De flesta ljuger första kvällen. Det brukar gå illa.”",
              effects: [
                {
                  type: "npc",
                  npc: "nadja",
                  delta: 1,
                  mark: "ärlig första kvällen",
                  note: "Sa rakt ut att hen var ny.",
                },
              ],
            },
          },
        },
        {
          id: "read",
          label: "Säg ingenting. Läs henne i stället.",
          intent: "Förstå vad Nadja vill innan du ger henne något.",
          roll: { pool: ["attributes.perception", "abilities.empathy"], difficulty: 7 },
          outcomes: {
            success: {
              next: "advice",
              text: "Hon ser på dörren varje gång den går upp. Det är inte du hon är rädd för. Det är någon som ännu inte har kommit. När hon märker att du såg det ler hon för första gången.",
              effects: [
                {
                  type: "knowledge",
                  key: "nadja.vantar-pa-nagon",
                  title: "Nadja väntar på någon",
                  text: "Nadja på Sista Skiftet ser mot dörren varje gång den går upp. Hon är rädd för någon som inte har kommit än.",
                  certainty: "trolig",
                },
              ],
            },
            failure: {
              next: "advice",
              text: "Hon ser rakt tillbaka tills du flyttar blicken. ”Du läser folk som en polis. Gör inte det här.”",
            },
          },
        },
        {
          id: "lie",
          label: "Säg att du har varit i staden länge och känner folk.",
          intent: "Verka starkare än du är.",
          risk: "Hon kan genomskåda det.",
          roll: { pool: ["attributes.manipulation", "abilities.subterfuge"], difficulty: 8 },
          outcomes: {
            success: {
              next: "advice",
              text: "Hon höjer ett ögonbryn men låter det passera. ”Då vet du redan det jag tänkte säga. Jag säger det ändå.”",
            },
            failure: {
              next: "advice",
              text: "”Nej”, säger hon, inte ens otrevligt. ”Du har varit död i en vecka. Det luktar fortfarande sjukhus om dig.”",
              effects: [
                {
                  type: "npc",
                  npc: "nadja",
                  delta: -1,
                  mark: "ljög för mig",
                  note: "Ljög om hur länge hen varit i staden.",
                },
              ],
            },
          },
        },
      ],
    },
    advice: {
      id: "advice",
      text: "Nadja ställer ifrån sig trasan. ”Tre saker. Ta inte mer än du behöver. Presentera dig för hovet innan de hör om dig från någon annan. Och lita inte på någon som erbjuder en tjänst gratis.” Hon lutar sig tillbaka. ”Vad mer?”",
      choices: [
        {
          id: "hunt",
          label: "Fråga var man kan jaga utan att få problem.",
          outcomes: {
            auto: {
              next: "favor",
              text: "”Allmänningarna är Söderport och Centralstationen. Kajerna är inte dina. Inte här, och aldrig på museet.” Hon skriver en adress på en servett. ”Om det går fel: här finns en dörr som är olåst till fem.”",
              effects: [
                {
                  type: "knowledge",
                  key: "nadja.olast-dorr",
                  title: "En olåst dörr i Söderport",
                  text: "Nadja gav dig en adress i Söderport där en dörr är olåst till klockan fem. Ett ställe att ta sig in om natten går fel.",
                  certainty: "säker",
                },
              ],
            },
          },
        },
        {
          id: "court",
          label: "Fråga hur man presenterar sig för hovet.",
          outcomes: {
            auto: {
              next: "favor",
              text: "”Stadsmuseet. Tove Svarte står vid dörren till trapphallen. Säg ditt namn, din klan och vem som gjorde dig. Ljug inte om det sista.”",
              effects: [
                {
                  type: "knowledge",
                  key: "nadja.hovets-dorr",
                  title: "Vägen till hovet",
                  text: "Den som vill presentera sig går till Stadsmuseet och talar med Tove Svarte vid trapphallen: namn, klan och vem som gjorde en.",
                  certainty: "säker",
                },
              ],
            },
          },
        },
        {
          id: "ruth",
          label: "Fråga om sheriffen.",
          requires: [{ type: "npc", npc: "nadja", min: 1 }],
          showWhenUnavailable: true,
          lockedText: "Nadja litar inte tillräckligt på dig än.",
          outcomes: {
            auto: {
              next: "favor",
              text: "Nadja är tyst länge. ”Ruth är hamnens hund. Hon biter den hovet pekar på. För tjugo år sedan pekade de på mig.” Hon visar brännmärket på handryggen utan att förklara det.",
              effects: [
                {
                  type: "npc",
                  npc: "nadja",
                  mark: "berättade om Ruth",
                  note: "Berättade om Ruth och brännmärket.",
                },
              ],
            },
          },
        },
        {
          id: "enough",
          label: "Tacka och gå.",
          outcomes: { auto: { next: "END", text: "”Drick inte glaset”, säger hon när du reser dig." } },
        },
      ],
    },
    favor: {
      id: "favor",
      text: "Hon tar tillbaka glaset du inte druckit ur och häller ut det. ”En sak till. Jag behöver att någon lämnar ett kuvert på Stadsmuseet. Till Tove, ingen annan. Det är inte farligt. Det är bara inte något jag vill göra själv.”",
      choices: [
        {
          id: "accept",
          label: "Ta kuvertet.",
          intent: "Göra Nadja en tjänst och få en vän.",
          risk: "Du vet inte vad som står i det.",
          outcomes: {
            auto: {
              next: "END",
              text: "Kuvertet är tjockt och förseglat med vax. ”Tack”, säger hon, och den här gången menar hon det.",
              effects: [
                {
                  type: "npc",
                  npc: "nadja",
                  delta: 1,
                  mark: "bar kuvertet",
                  note: "Tog kuvertet till Tove.",
                },
                { type: "flag", key: "nadja.kuvert", value: true },
                {
                  type: "knowledge",
                  key: "nadja.kuvertet",
                  title: "Nadjas kuvert till Tove",
                  text: "Du bär ett förseglat kuvert från Nadja till Tove Svarte på Stadsmuseet. Fråga Tove om det.",
                  certainty: "säker",
                },
              ],
            },
          },
        },
        {
          id: "open",
          label: "Ta kuvertet och fråga vad som står i det.",
          roll: { pool: ["attributes.charisma", "abilities.empathy"], difficulty: 7 },
          outcomes: {
            success: {
              next: "END",
              text: "”Ett namn”, säger hon till slut. ”Någon som kom till staden för länge sedan och som jag tror har kommit tillbaka. Tove ska veta det innan hovet gör det.”",
              effects: [
                {
                  type: "npc",
                  npc: "nadja",
                  delta: 1,
                  mark: "bar kuvertet",
                  note: "Tog kuvertet och fick veta varför.",
                },
                { type: "flag", key: "nadja.kuvert", value: true },
                {
                  type: "knowledge",
                  key: "nadja.kuvertet",
                  title: "Nadjas kuvert till Tove",
                  text: "Ett förseglat kuvert från Nadja till Tove Svarte. Det innehåller ett namn: någon som har kommit tillbaka till staden. Nadja vill att Tove vet det före hovet.",
                  certainty: "säker",
                },
              ],
            },
            failure: {
              next: "END",
              text: "”Det är därför jag ber dig och inte någon som frågar”, säger hon och lägger tillbaka kuvertet under disken.",
            },
          },
        },
        {
          id: "refuse",
          label: "Säg nej. Du bär inte andras post.",
          outcomes: {
            auto: {
              next: "END",
              text: "Hon rycker på axlarna. ”Klokt. Ingen tjänst gratis, som sagt.” Men hon ser efter dig när du går.",
            },
          },
        },
      ],
    },
  },
};

export const SAMTAL_BO_VIK: Story = {
  id: "samtal-bo-vik",
  version: 1,
  title: "Grinden vid kaj 4",
  teaser: "Nattchefen Bo Vik står vid grinden och klappar på en bröstficka där passerkortet borde sitta.",
  type: "personal",
  area: "kajerna",
  conversation: { place: "kaj-4", npc: "bo-vik" },
  themes: [],
  hours: 0,
  cooldown: "chapter",
  entry: "start",
  nodes: {
    start: {
      id: "start",
      text: "Ljuskäglorna når inte vattnet. Bo Vik står vid grinden i en arbetsjacka som är för tunn för natten och skrattar innan du hunnit säga något. ”Ingen fara, ingen fara. Du ser ut att höra hemma här.” Hans hand går till bröstfickan och kommer tillbaka tom.",
      variants: [
        {
          // Den som gick skift med Bo minns han (fjärde omtestet).
          when: [{ type: "npc", npc: "bo-vik", mark: "känner sedan förut" }],
          text: "Ljuskäglorna når inte vattnet. Bo Vik står vid grinden i en arbetsjacka som är för tunn för natten. Han känner igen dig på gången innan han ser ansiktet. ”Det är du! Elva år bredvid mig på kaj 4, och sedan bara borta. Ingen fara, ingen fara. Du hör hemma här, det vet vi båda.” Hans hand går till bröstfickan och kommer tillbaka tom. ”Du har inte en cigarett? Nej. Du rökte aldrig.”",
        },
      ],
      choices: [
        {
          id: "friendly",
          label: "Bjud på en cigarett och prata om ingenting.",
          intent: "Få honom att slappna av.",
          roll: { pool: ["attributes.charisma", "abilities.streetwise"], difficulty: 6 },
          outcomes: {
            success: {
              next: "card",
              text: "Han tar två. Efter den första berättar han om spelskulder, efter den andra om kortet.",
              effects: [
                {
                  type: "npc",
                  npc: "bo-vik",
                  delta: 1,
                  mark: "bjöd på cigarett",
                  note: "Bjöd på cigarett och lyssnade.",
                },
              ],
            },
            failure: {
              next: "card",
              text: "Han tar en, men röker den för fort och ser sig om efter Annika.",
            },
          },
        },
        {
          id: "press",
          label: "Fråga rakt ut var hans passerkort är.",
          intent: "Få ett svar innan han hinner ljuga.",
          risk: "Han kan bli rädd och gå.",
          roll: { pool: ["attributes.charisma", "abilities.intimidation"], difficulty: 7 },
          outcomes: {
            success: {
              next: "card",
              text: "Skrattet tar slut mitt i. ”Okej. Okej. Mellan dig och mig.”",
            },
            failure: {
              next: "annika",
              text: "Han backar mot grinden. ”Jag har inget att säga dig.” Han går mot containrarna där inspektören står.",
              effects: [
                {
                  type: "npc",
                  npc: "bo-vik",
                  delta: -1,
                  mark: "pressade mig",
                  note: "Pressade mig om kortet.",
                },
              ],
            },
          },
        },
        {
          id: "annika",
          label: "Låt honom vara och gå till inspektören i stället.",
          outcomes: { auto: { next: "annika" } },
        },
      ],
    },
    card: {
      id: "card",
      text: "”Kortet försvann ur jackan efter ett kortparti”, säger Bo. ”Inte här, på ett ställe vid Centralstationen. Det satt en lång karl med handskar vid bordet. Han förlorade varenda hand och brydde sig inte. Nästa natt öppnades reservporten med mitt kort, och jag var hemma. Det kan min fru intyga. Om hon vill.”",
      variants: [
        {
          when: [{ type: "holds", key: "kaj4.passerkortet" }],
          text: "”Du har det?” Bo ser på kortet i din hand som på en orm. ”Det försvann ur jackan efter ett kortparti, vid Centralstationen. En lång karl med handskar satt med vid bordet. Nästa natt öppnades porten med det där.”",
        },
      ],
      choices: [
        {
          id: "gloves",
          label: "Fråga om mannen med handskarna.",
          outcomes: {
            auto: {
              next: "END",
              text: "”Lång. Grå rock, tror jag. Han luktade som en källare som stått stängd länge.” Bo tänder en ny cigarett på den gamla. ”Han frågade vilken grind jag hade. Jag trodde det var småprat.”",
              effects: [
                {
                  type: "knowledge",
                  key: "kaj4.bo-viks-kortparti",
                  title: "Bo Viks kort försvann efter ett kortparti",
                  text: "Bo Viks passerkort försvann ur hans jacka efter ett kortparti vid Centralstationen. En lång man med handskar, kanske i grå rock, satt vid bordet och frågade vilken grind Bo hade. Natten efter öppnades reservporten med kortet.",
                  certainty: "trolig",
                },
                {
                  type: "npc",
                  npc: "bo-vik",
                  mark: "berättade om mannen med handskarna",
                  note: "Berättade om kortpartiet.",
                },
              ],
            },
          },
        },
        {
          id: "cover",
          label: "Lova att inte säga något till Annika.",
          intent: "Få Bo på din sida.",
          outcomes: {
            auto: {
              next: "END",
              text: "Han tar din hand med båda sina. ”Du är en hederlig människa.” Det är du inte, och det vet ni båda, men han kommer att minnas det.",
              effects: [
                {
                  type: "npc",
                  npc: "bo-vik",
                  delta: 1,
                  mark: "lovade att tiga",
                  note: "Lovade att inte säga något till Annika.",
                },
              ],
            },
          },
        },
        {
          id: "leave",
          label: "Tacka och gå.",
          outcomes: { auto: { next: "END", text: "”Ingen fara”, säger han till din rygg." } },
        },
      ],
    },
    annika: {
      id: "annika",
      text: "Annika Salo står vid containrarna med en pärm i plastfickor och drar upp dragkedjan ända upp. ”Du ska inte vara här. Har du ärende till kajen?”",
      choices: [
        {
          id: "inspector",
          label: "Säg att du vill hjälpa Viktor.",
          requires: [{ type: "knows", key: "kaj4.viktors-vittnesmal" }],
          showWhenUnavailable: true,
          lockedText: "Du vet inte vad Viktor har sett.",
          outcomes: {
            auto: {
              next: "END",
              text: "Hon ser på dig länge. ”Viktor sa att du var schysst.” Hon bläddrar fram ett protokoll och vänder pärmen mot dig i tre sekunder. Containern från natten då porten öppnades är godkänd av henne. Hon har inte skrivit under.",
              effects: [
                {
                  type: "npc",
                  npc: "annika-salo",
                  delta: 1,
                  mark: "hjälper Viktor",
                  note: "Sa att hen ville hjälpa Viktor.",
                },
                {
                  type: "knowledge",
                  key: "kaj4.osignerat-protokoll",
                  title: "Ett protokoll utan underskrift",
                  text: "Containern från natten då reservporten öppnades står som godkänd i Annika Salos pärm, men hennes underskrift saknas.",
                  certainty: "säker",
                },
              ],
            },
          },
        },
        {
          id: "bluff",
          label: "Säg att du är från bolaget.",
          roll: { pool: ["attributes.manipulation", "abilities.subterfuge"], difficulty: 7 },
          outcomes: {
            success: {
              next: "END",
              text: "Hon suckar och räcker över pärmen. ”Det står i protokollet. Allt var i ordning.” Det var det inte: en sida saknar underskrift.",
              effects: [
                {
                  type: "knowledge",
                  key: "kaj4.osignerat-protokoll",
                  title: "Ett protokoll utan underskrift",
                  text: "Containern från natten då reservporten öppnades står som godkänd i Annika Salos pärm, men hennes underskrift saknas.",
                  certainty: "säker",
                },
              ],
            },
            failure: {
              next: "END",
              text: "”Bolaget skickar inte folk mitt i natten.” Hon tar fram telefonen. Du går innan hon hinner ringa.",
              effects: [
                {
                  type: "npc",
                  npc: "annika-salo",
                  delta: -1,
                  mark: "ljög om bolaget",
                  note: "Ljög om att vara från bolaget.",
                },
                { type: "trace", kind: "witness", severity: 1 },
              ],
            },
          },
        },
        {
          id: "go",
          label: "Säg att du gick fel och gå.",
          outcomes: { auto: { next: "END", text: "”Det gör alla”, säger hon utan att se upp." } },
        },
      ],
    },
  },
};

export const SAMTAL_TOVE: Story = {
  id: "samtal-tove",
  version: 1,
  title: "Den svarta boken",
  teaser: "Tove Svarte står vid dörren till trapphallen. Den svarta boken är öppen.",
  type: "personal",
  area: "gamla-stan",
  conversation: { place: "stadsmuseet", npc: "tove-svarte" },
  themes: [],
  hours: 0,
  cooldown: "chapter",
  entry: "start",
  nodes: {
    start: {
      id: "start",
      text: "Marmorn håller kvar kylan från dagen. Tove Svarte är lång och smal och ser ut att ha stått vid den här dörren sedan museet byggdes. Den svarta boken är öppen. ”Du står i Elysium. Här skadar ingen någon. Vad vill du?”",
      choices: [
        {
          id: "envelope",
          label: "Ge henne Nadjas kuvert.",
          requires: [{ type: "flag", key: "nadja.kuvert" }],
          outcomes: {
            auto: {
              next: "after_envelope",
              text: "Tove bryter sigillet med en nagel och läser. Hon läser det två gånger. Sedan river hon arket i fyra delar och stoppar dem i fickan. ”Säg till Nadja att jag har förstått.”",
              effects: [
                { type: "flag", key: "nadja.kuvert", value: false },
                { type: "flag", key: "tove.fick-kuvertet", value: true },
                {
                  type: "npc",
                  npc: "tove-svarte",
                  delta: 1,
                  mark: "kom med Nadjas kuvert",
                  note: "Kom med ett kuvert från Nadja.",
                },
                {
                  type: "npc",
                  npc: "nadja",
                  delta: 1,
                  mark: "lämnade kuvertet",
                  note: "Lämnade kuvertet till Tove.",
                },
                {
                  type: "boon",
                  npc: "nadja",
                  direction: "npc_owes",
                  level: "trivial",
                  terms: "Du bar Nadjas kuvert till Tove utan att öppna det. Hon står i skuld till dig.",
                },
              ],
            },
          },
        },
        {
          id: "rules",
          label: "Fråga om Elysiums regler.",
          outcomes: {
            auto: {
              next: "book",
              text: "”Inget våld. Inga förmågor som tvingar någon. Ingen jakt. Den som bryter det möter mig.” Hon säger det som om hon har sagt det tusen gånger, och som om hon menar det varje gång.",
            },
          },
        },
        {
          id: "name",
          label: "Säg ditt namn och be att få stå i boken.",
          intent: "Bli känd av hovet på rätt sätt.",
          outcomes: {
            auto: {
              next: "book",
              text: "Hon skriver ditt namn i boken med en penna som raspar. ”Hovet tar emot. Begär presentation, så ser jag till att den når rätt bord.”",
              effects: [
                {
                  type: "npc",
                  npc: "tove-svarte",
                  delta: 1,
                  mark: "står i boken",
                  note: "Bad att få stå i boken.",
                },
              ],
            },
          },
        },
      ],
    },
    after_envelope: {
      id: "after_envelope",
      text: "Tove stänger boken. Det är första gången du ser den stängd. ”Det som stod där angår inte dig. Att du bar det utan att öppna det, det angår mig.”",
      choices: [
        {
          id: "ask",
          label: "Fråga vem som har kommit tillbaka.",
          requires: [{ type: "knows", key: "nadja.kuvertet" }],
          roll: { pool: ["attributes.manipulation", "abilities.etiquette"], difficulty: 8 },
          outcomes: {
            success: {
              next: "END",
              text: "”Någon som en gång stod där du står och bad att få stå i boken”, säger hon. ”Han ströks ur den för fyrtio år sedan. Jag var den som strök honom.” Hon håller upp den arm som aldrig riktigt läkt.",
              effects: [
                {
                  type: "knowledge",
                  key: "tove.den-strukne",
                  title: "Den som ströks ur boken",
                  text: "Någon som ströks ur Elysiums bok för fyrtio år sedan, av Tove Svarte, kan ha kommit tillbaka till Vinterhamn. Nadja varnade Tove.",
                  certainty: "trolig",
                },
              ],
            },
            failure: { next: "END", text: "”Nej”, säger hon bara. Boken förblir stängd." },
          },
        },
        {
          id: "bow",
          label: "Buga och gå.",
          outcomes: { auto: { next: "END", text: "Hon nickar en gång. Det är mer än de flesta får." } },
        },
      ],
    },
    book: {
      id: "book",
      text: "Tove vänder ett blad i boken. Du hinner se namn, datum och korta anteckningar med samma raspande handstil. Vid några namn står ett streck. ”Var det något mer?”",
      choices: [
        {
          id: "strokes",
          label: "Fråga vad strecken betyder.",
          roll: { pool: ["attributes.perception", "abilities.alertness"], difficulty: 6 },
          outcomes: {
            success: {
              next: "END",
              text: "”De som bröt freden.” Ett av strecken är gammalt och har gått igenom papperet. Bredvid står ett årtal, fyrtio år bakåt.",
              effects: [
                {
                  type: "knowledge",
                  key: "tove.strecken",
                  title: "Strecken i Toves bok",
                  text: "I Elysiums bok står ett streck vid namnen på dem som brutit freden. Ett av strecken är fyrtio år gammalt och så hårt draget att det gått igenom papperet.",
                  certainty: "säker",
                },
              ],
            },
            failure: { next: "END", text: "Hon stänger boken innan du hinner se mer." },
          },
        },
        {
          id: "alva",
          label: "Fråga om kvinnan i röd kappa.",
          outcomes: {
            auto: {
              next: "END",
              text: "”Alva Hed vill bli härold.” Tove ser bort mot trapphallen där Alva skrattar åt något. ”Hon pratar för mycket. Men hon glömmer aldrig ett namn, och hon glömmer aldrig en skuld.”",
              effects: [
                {
                  type: "knowledge",
                  key: "faktion.tove-om-alva",
                  title: "Tove om Alva Hed",
                  text: "Tove Svarte tycker att Alva Hed pratar för mycket, men respekterar att hon aldrig glömmer ett namn eller en skuld.",
                  certainty: "säker",
                },
              ],
            },
          },
        },
        {
          id: "closest",
          label: "Fråga vem som står närmast fursten.",
          intent: "Förstå hur hovet hänger ihop.",
          requires: [{ type: "npc", npc: "tove-svarte", min: 1 }],
          roll: { pool: ["attributes.manipulation", "abilities.etiquette"], difficulty: 7 },
          outcomes: {
            success: {
              next: "END",
              text: "Tove bläddrar bakåt i boken, till ett uppslag där två namn står bredvid varandra med samma datum: Carl Holm och Ruth. ”Ingen står närmast henne. Hon har sett till att de två står närmast varandra.” Hon stänger boken. ”Det sa jag inte.”",
              effects: [
                {
                  type: "knowledge",
                  key: "faktion.hovet",
                  title: "Hur hovet hänger ihop",
                  text: "Enligt Tove Svarte står ingen närmast fursten. Agnes Wrede låter seneschalen Carl Holm och sheriffen Ruth bevaka varandra, så att ingen av dem bevakar henne.",
                  certainty: "säker",
                },
              ],
            },
            failure: {
              next: "END",
              text: "”Fursten”, säger Tove, ”står närmast fursten.” Det är allt du får.",
            },
          },
        },
        {
          id: "done",
          label: "Nej. Tack.",
          outcomes: {
            auto: { next: "END", text: "”Hovet tar emot”, säger hon, och tittar redan förbi dig." },
          },
        },
      ],
    },
  },
};

export const SAMTAL: readonly Story[] = [SAMTAL_NADJA, SAMTAL_BO_VIK, SAMTAL_TOVE];
