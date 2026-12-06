/**
 * Kaj 4 som kapitel: tre vägar från en avsikt till ett slut.
 *
 *   1. Avsikten: vad rollen vill med kaj 4. Skydda Viktor, få fram sanningen eller vinna en plats vid hovet.
 *   2. Vägen: det rollen gör. Tidigare val märks (hur hon bemötte Viktor, om hon ljög för Ruth, om hon har kopian).
 *   3. Motdraget: nästa natt svarar en bifigur, och det kräver ett svar. Varje väg har ett eget slut, också när
 *      det går dåligt. Motgång flyttar berättelsen i stället för att stoppa den.
 *
 * Varje slut lämnar ett underlag (kap.underlag.*) som förhandlingen vid hovet läser, och en flagga för vägens slut
 * (kap.slut.*) som kvittot läser.
 */
import type { Story } from "../../rules-engine/src/index.ts";

const KAJ4 = "vittnet-fran-kaj-4";
const THREAD = { id: "kaj4-kapitlet", title: "Kaj 4: vad du vill" };

const motdrag = (flag: string, note: string) =>
  ({ type: "later", nights: 1, note, effects: [{ type: "flag", key: flag, value: true }] }) as const;

// ---------------------------------------------------------------------------------------------------------------
// 1. Avsikten
// ---------------------------------------------------------------------------------------------------------------

export const KAP_AVSIKTEN: Story = {
  id: "kap-avsikten",
  version: 1,
  title: "Vad vill du med kaj 4?",
  teaser: "Filmen, vittnet och sheriffen. Alla i staden vill något med kaj 4. Vad vill du?",
  type: "personal",
  area: "kajerna",
  themes: [],
  hours: 1,
  cooldown: "once",
  scenario: KAJ4,
  requires: [{ type: "flag", key: "fn.6" }],
  entry: "start",
  thread: {
    ...THREAD,
    step: 1,
    invitation: "Kaj 4 håller på att bli hela stadens sak. Bestäm vad den ska bli för dig.",
  },
  nodes: {
    start: {
      id: "start",
      text: "Du står vid reservporten där allt började. Containrarna är desamma, lysrören också. Men nu vet du saker: att det finns ett vittne som heter Viktor, att det finns en film, att sheriffen har något att förlora. Någon kommer att bestämma vad kaj 4 betyder för staden. Frågan är vad den ska betyda för dig.",
      variants: [
        {
          when: [{ type: "npc", npc: "viktor", mark: "hotad" }],
          text: "Du står vid reservporten där allt började. Du tänker på hur Viktor backade när du kom för nära, förra gången. Det finns ett vittne, en film och en sheriff med något att förlora. Någon kommer att bestämma vad kaj 4 betyder för staden. Frågan är vad den ska betyda för dig.",
        },
      ],
      choices: [
        {
          id: "skydda",
          label: "Skydda Viktor.",
          intent: "Se till att människan i mitten av det här kommer ut ur det helt.",
          risk: "Det kostar dig i makt. Hovet ser vem som skyddar vittnen.",
          outcomes: {
            auto: {
              next: "END",
              text: "Det är inte filmen du tänker på när du går därifrån. Det är en man med en sportbag som inte har sovit på en vecka.",
              effects: [{ type: "flag", key: "kap.vag.skydda", value: true }],
            },
          },
        },
        {
          id: "sanning",
          label: "Få fram sanningen.",
          intent: "Ta reda på vad som hände på kaj 4, och bestämma vem som får veta det.",
          risk: "Sanningen pressas ibland ur någon.",
          outcomes: {
            auto: {
              next: "END",
              text: "Tre versioner finns av samma natt: Viktors, filmens och den som står i ett papper någonstans. Du tänker ta reda på vilken som ljuger.",
              effects: [{ type: "flag", key: "kap.vag.sanning", value: true }],
            },
          },
        },
        {
          id: "hovet",
          label: "Vinna en plats vid hovet.",
          intent: "Använda kaj 4 för att bli någon hovet räknar med.",
          risk: "Den effektiva vägen kostar ofta någon annan.",
          outcomes: {
            auto: {
              next: "END",
              text: "Hovet sammanträder om några nätter. Den som har något att lägga fram då, och någon som går i god för henne, kommer att bli ihågkommen.",
              effects: [{ type: "flag", key: "kap.vag.hovet", value: true }],
            },
          },
        },
      ],
    },
  },
};

// ---------------------------------------------------------------------------------------------------------------
// 2a. Skydda Viktor
// ---------------------------------------------------------------------------------------------------------------

export const KAP_FRISTAD: Story = {
  id: "kap-fristad",
  version: 1,
  title: "En fristad",
  teaser:
    "Viktor behöver någonstans att vara där ingen letar. Och någon att prata med som inte vill något av honom.",
  type: "personal",
  area: "farjelaget",
  themes: [],
  hours: 2,
  cooldown: "once",
  scenario: KAJ4,
  requires: [{ type: "flag", key: "kap.vag.skydda" }],
  entry: "start",
  thread: { ...THREAD, step: 2, invitation: "Viktor behöver en fristad. Du vet ett par ställen." },
  nodes: {
    start: {
      id: "start",
      text: "Viktor sitter i väntsalen på Färjeläget med jackan på och sportbagen mellan fötterna. Han ser dig och reser sig halvvägs. ”Jag kan inte sova hemma”, säger han. ”Annika frågar och frågar.”",
      variants: [
        {
          when: [{ type: "flag", key: "fn.viktor-glomde" }],
          text: "Viktor sitter i väntsalen på Färjeläget. Han ser på dig utan att känna igen dig, och det gör ont på ett sätt du inte väntat dig. ”Ursäkta”, säger han. ”Har vi träffats?” Han har inte sovit hemma på flera nätter. ”Annika frågar och frågar, och jag vet inte vad jag ska säga.”",
        },
        {
          when: [{ type: "npc", npc: "viktor", mark: "hotad" }],
          text: "Viktor sitter i väntsalen på Färjeläget. När han ser dig drar han bagen närmare. ”Jag har inte sagt något”, säger han, innan du har frågat. Han minns hur du talade till honom förra gången. ”Annika frågar och frågar.”",
        },
        {
          when: [{ type: "flag", key: "fe.borgen" }],
          text: "Viktor sitter i väntsalen på Färjeläget. Han reser sig när han ser dig, som för någon som har rätt att bestämma. ”Du gick i borgen för mig”, säger han. ”Då får du väl säga vart jag ska.” Han försöker skämta. Det går inte. ”Annika frågar och frågar.”",
        },
      ],
      choices: [
        {
          id: "kyrkan",
          label: "Ta honom till Sjömanskyrkan. Elsa Berg frågar inte.",
          intent: "En säng i värmestugan, bland dem som ingen letar efter.",
          outcomes: {
            auto: {
              next: "annika",
              text: "Elsa Berg ser på honom, sedan på dig, och bäddar en brits längst in. ”Han får stanna så länge han behöver”, säger hon. ”Och du får komma på besök.”",
              effects: [
                {
                  type: "npc",
                  npc: "viktor",
                  delta: 1,
                  mark: "fristad",
                  note: "Fick en säng i Sjömanskyrkan.",
                },
                { type: "flag", key: "kap.a.kyrkan", value: true },
              ],
            },
          },
        },
        {
          id: "tillhall",
          label: "Ta honom till ditt eget tillhåll.",
          intent: "Han är säkrast där du kan se honom.",
          risk: "Den som hittar honom hittar dig.",
          outcomes: {
            auto: {
              next: "annika",
              text: "Han ser sig om i ditt rum länge, som för att förstå vem du är. Sedan sätter han sig på golvet med ryggen mot dörren och somnar så.",
              effects: [
                { type: "npc", npc: "viktor", delta: 2, mark: "fristad", note: "Fick sova i ditt tillhåll." },
                { type: "flag", key: "kap.a.tillhall", value: true },
              ],
            },
          },
        },
      ],
    },
    annika: {
      id: "annika",
      text: "Innan han somnar frågar han en sak till. ”Annika. Hon måste få veta att jag lever. Men om hon vet var jag är, vet de andra det också.”",
      choices: [
        {
          id: "ring",
          label: "Låt honom ringa henne från din telefon. Stå bredvid.",
          intent: "Hjälpa honom tala med sin sambo, utan att säga var han är.",
          outcomes: {
            auto: {
              next: "vad",
              text: "Samtalet är kort. Han säger ”jag lever” och ”inte än” och ”jag älskar dig”, i den ordningen. När han lägger på är han en annan människa, för en stund.",
              effects: [
                { type: "npc", npc: "annika-salo", delta: 1, note: "Fick höra Viktors röst, tack vare dig." },
                { type: "flag", key: "kap.a.annika", value: true },
              ],
            },
          },
        },
        {
          id: "vanta",
          label: "Säg att det får vänta tills det är över.",
          intent: "Inte riskera något, inte ens för det.",
          risk: "Annika fortsätter fråga, och fler hör frågan.",
          outcomes: { auto: { next: "vad" } },
        },
      ],
    },
    vad: {
      id: "vad",
      text: "”Om de tar mig till hovet”, säger Viktor, ”vad ska jag säga?” Han menar det. Han vet inte vad som skyddar honom och vad som sänker honom.",
      choices: [
        {
          id: "allt",
          label: "”Säg allt du såg. Det är det enda som skyddar dig.”",
          intent: "Sanningen som skydd.",
          outcomes: {
            auto: {
              next: "END",
              text: "Han nickar långsamt. ”Allt”, säger han. ”Också mannen med handskarna.” Han ser rädd ut, och lättad.",
              effects: [
                { type: "flag", key: "kap.a.allt", value: true },
                { type: "flag", key: "kap.a.1", value: true },
                motdrag("kap.a.motdrag", "Ruth har fått veta att Viktor har en fristad."),
              ],
            },
          },
        },
        {
          id: "lite",
          label: "”Säg bara det du såg, inte vem du tror det var.”",
          intent: "Skydda honom genom att han vet mindre.",
          outcomes: {
            auto: {
              next: "END",
              text: "”Det jag såg”, upprepar han. ”Inte vem.” Han säger det några gånger till, som en läxa.",
              effects: [
                { type: "flag", key: "kap.a.lite", value: true },
                { type: "flag", key: "kap.a.1", value: true },
                motdrag("kap.a.motdrag", "Ruth har fått veta att Viktor har en fristad."),
              ],
            },
          },
        },
      ],
    },
  },
};

export const KAP_RUTH_VILL_HA_HONOM: Story = {
  id: "kap-ruth-vill-ha-honom",
  version: 1,
  title: "Ruth vill ha honom vid hovet",
  teaser: "Ruth vet var Viktor sover. Hon har kommit för att hämta honom, eller för att förhandla.",
  type: "personal",
  area: "farjelaget",
  themes: [],
  hours: 1,
  cooldown: "once",
  scenario: KAJ4,
  requires: [{ type: "flag", key: "kap.a.motdrag" }],
  entry: "start",
  thread: { ...THREAD, step: 3, invitation: "Ruth vet var Viktor sover. Hon väntar på dig." },
  nodes: {
    start: {
      id: "start",
      present: ["Ruth, sheriff", "Viktor Ed"],
      text: "Ruth står utanför när du kommer, med händerna i fickorna. ”Han vittnar inför hovet”, säger hon. ”Antingen kommer han med mig i natt, eller så kommer han med dig när hovet sammanträder. Du får välja vilket. Han får inte.”",
      variants: [
        {
          when: [{ type: "npc", npc: "ruth", mark: "ljog" }],
          text: "Ruth står utanför när du kommer. ”Du sa till mig att du inte visste var han var”, säger hon. ”Det var en lögn, och nu vet vi det båda två.” Hon låter inte arg. Det är värre. ”Han vittnar inför hovet. Antingen kommer han med mig i natt, eller med dig när hovet sammanträder.”",
        },
      ],
      notices: [
        {
          when: [{ type: "flag", key: "fn.alva-presenterar" }],
          text: "I ett fönster tvärs över gatan står någon i röd kappa. Alva Hed vill också ha något av Viktor: hans namn, att säga högt på rätt ställe.",
        },
      ],
      choices: [
        {
          id: "ge",
          label: "Låt Ruth ta honom nu.",
          intent: "Han är tryggare hos sheriffen än hos dig.",
          risk: "Viktor kommer att minnas att du lämnade över honom.",
          audience: "private",
          outcomes: {
            auto: {
              next: "END",
              text: "Viktor ser på dig när han går, en gång. Ruth håller i hans arm som man håller i någon som kan falla. ”Han kommer att vittna”, säger hon. ”Och han kommer att vara hel när han gör det. Det lovar jag.”",
              effects: [
                {
                  type: "npc",
                  npc: "viktor",
                  delta: -1,
                  mark: "overlamnad",
                  note: "Lämnades över till sheriffen.",
                },
                { type: "npc", npc: "ruth", delta: 1, note: "Lät henne ta vittnet." },
                { type: "flag", key: "kap.underlag.vittne", value: true },
                { type: "flag", key: "kap.slut.a.overlamnad", value: true },
              ],
            },
          },
        },
        {
          id: "neka",
          label: "”Han stannar. Han kommer till hovet när han själv vill.”",
          intent: "Välja människan före hovet.",
          risk: "Ruth glömmer inte ett nej.",
          outcomes: {
            auto: {
              next: "END",
              text: "Ruth ser länge på dig. ”Då får hovet klara sig utan honom”, säger hon. ”Och utan dig.” När hon har gått kommer Viktor ut och sätter sig på trappan bredvid dig. Ni säger ingenting.",
              effects: [
                { type: "npc", npc: "ruth", delta: -1, mark: "nekade", note: "Vägrade lämna över vittnet." },
                {
                  type: "npc",
                  npc: "viktor",
                  delta: 1,
                  mark: "skyddad",
                  note: "Du vägrade lämna över honom.",
                },
                {
                  type: "insight",
                  key: "kap.valde-manniskan",
                  title: "Han stannade",
                  text: "När sheriffen ville ha Viktor sa du nej. Det kostade dig hovet, och han satt kvar bredvid dig på trappan.",
                },
                { type: "flag", key: "kap.slut.a.skyddad", value: true },
              ],
            },
          },
        },
        {
          id: "skrift",
          label: "Föreslå att han skriver ner det han såg, utan namn. Ruth får papperet, inte honom.",
          intent: "Ge hovet sanningen utan att ge bort människan.",
          risk: "Misslyckas du vet Ruth var han sover, och hon väntar inte.",
          roll: { pool: ["attributes.manipulation", "abilities.subterfuge"], difficulty: 7 },
          outcomes: {
            success: {
              next: "END",
              text: "Viktor skriver på baksidan av en färjetidtabell, med darrande handstil. Ruth läser det två gånger och stoppar det i innerfickan. ”Det här räcker inför hovet”, säger hon. ”Om han har skrivit sanningen.”",
              effects: [
                {
                  type: "npc",
                  npc: "viktor",
                  delta: 1,
                  mark: "skyddad",
                  note: "Fick skriva i stället för att vittna.",
                },
                {
                  type: "evidence",
                  key: "kaj4.viktors-skrift",
                  title: "Viktors skrift",
                  text: "Viktor Eds egen redogörelse för natten på kaj 4, nedskriven på baksidan av en färjetidtabell. Sheriffen Ruth har läst den.",
                  copy: {
                    title: "Viktor har redan skrivit",
                    text: "Viktor säger att han redan har skrivit ner allt en gång, åt någon annan. Han orkar inte göra det igen.",
                  },
                },
                { type: "flag", key: "kap.underlag.skrift", value: true },
                { type: "flag", key: "kap.slut.a.skrift", value: true },
              ],
            },
            failure: {
              next: "END",
              text: "Ruth skakar på huvudet. ”Ett papper utan namn är ett rykte”, säger hon. Hon går in. När hon kommer ut har hon Viktor med sig, och han tittar inte på dig. Det går ändå: han lever, och han kommer att vittna. Men han kommer att minnas att det var du som visade var han sov.",
              effects: [
                {
                  type: "npc",
                  npc: "viktor",
                  delta: -1,
                  mark: "overlamnad",
                  note: "Ruth hittade honom genom dig.",
                },
                { type: "flag", key: "kap.underlag.vittne", value: true },
                { type: "flag", key: "kap.slut.a.forlorad", value: true },
              ],
            },
          },
        },
      ],
    },
  },
};

// ---------------------------------------------------------------------------------------------------------------
// 2b. Få fram sanningen
// ---------------------------------------------------------------------------------------------------------------

export const KAP_TRE_VERSIONER: Story = {
  id: "kap-tre-versioner",
  version: 1,
  title: "Tre versioner av samma natt",
  teaser: "Viktors berättelse, filmen och ett papper från Hamnbolaget. Någon av dem ljuger.",
  type: "street",
  area: "kajerna",
  themes: [],
  hours: 2,
  cooldown: "once",
  scenario: KAJ4,
  requires: [{ type: "flag", key: "kap.vag.sanning" }],
  entry: "start",
  thread: { ...THREAD, step: 2, invitation: "Tre versioner av natten på kaj 4. Lägg dem bredvid varandra." },
  nodes: {
    start: {
      id: "start",
      text: "Hamnbolagets nattkontor är olåst, som alltid efter tre. I en pärm märkt ”Lån och borgen” ligger en lånehandling från i våras: Hamnbolaget har lånat pengar av ett bolag som heter Holm & Söner, med kaj 4 som säkerhet. Undertecknat C. H.",
      variants: [
        {
          when: [{ type: "holds", key: "kaj4.garderobskvittot" }],
          text: "Hamnbolagets nattkontor är olåst, som alltid efter tre. I en pärm märkt ”Lån och borgen” ligger en lånehandling från i våras: Hamnbolaget har lånat pengar av Holm & Söner, med kaj 4 som säkerhet. Undertecknat C. H. Samma initialer som på garderobskvittot i din ficka.",
        },
      ],
      choices: [
        {
          id: "ta",
          label: "Ta lånehandlingen.",
          intent: "Ett papper som inte går att förneka.",
          risk: "Någon kommer att sakna den.",
          outcomes: {
            auto: {
              next: "jamfor",
              effects: [
                {
                  type: "evidence",
                  key: "kaj4.lanehandlingen",
                  title: "Lånehandlingen",
                  text: "En lånehandling där Hamnbolaget lånar av Holm & Söner med kaj 4 som säkerhet. Undertecknad C. H.",
                  pointsTo: "carl-holm",
                  copy: {
                    title: "Pärmen är tom",
                    text: "Pärmen märkt ”Lån och borgen” är tom. Någon har tagit det som låg i den.",
                  },
                },
              ],
            },
          },
        },
        {
          id: "foto",
          label: "Fotografera den och lägg tillbaka den.",
          intent: "Veta utan att någon märker att du vet.",
          outcomes: {
            auto: {
              next: "jamfor",
              effects: [
                {
                  type: "knowledge",
                  key: "kap.lanet",
                  title: "Lånet med kaj 4 som säkerhet",
                  text: "Hamnbolaget har lånat av Holm & Söner med kaj 4 som säkerhet. Undertecknat C. H. Du har ett foto, inte originalet.",
                  certainty: "säker",
                },
              ],
            },
          },
        },
      ],
    },
    jamfor: {
      id: "jamfor",
      text: "Du lägger det du har bredvid varandra. Viktor såg en man falla. Filmen visar ett skott. Papperet visar varför kaj 4 var värd ett skott för någon. Det som saknas är vem som ska få veta det, och när.",
      notices: [
        {
          when: [{ type: "knows", key: "kaj4.viktors-vittnesmal" }],
          text: "Viktors berättelse och filmen skiljer sig på en punkt: han säger att mannen föll innan skottet. Antingen minns han fel, eller så sköt någon en man som redan var död.",
        },
      ],
      choices: [
        {
          id: "lea",
          label: "Ge det du vet till Lea Nordin på tidningen.",
          intent: "Sanningen ska ut, och hon kan skriva den så att maskeraden håller.",
          risk: "Du bestämmer inte längre när saken blir offentlig.",
          outcomes: {
            auto: {
              next: "END",
              text: "Lea läser i tystnad och ritar en ring runt C. H. ”Jag kan skriva om lånet”, säger hon. ”Inte om skottet. Inte än.”",
              effects: [
                { type: "npc", npc: "lea-nordin", delta: 1, note: "Fick lånehandlingen av dig." },
                {
                  type: "news",
                  medium: "Vinterhamns Tidning",
                  headline: "Hamnbolagets lån granskas",
                  body: "Hamnbolaget har lånat pengar med en kaj som säkerhet. Långivaren vill inte kommentera.",
                },
                { type: "flag", key: "kap.b.1", value: true },
                { type: "flag", key: "kap.b.lea", value: true },
                motdrag("kap.b.motdrag", "Mannen i grå rock har hört att någon har lånehandlingen."),
              ],
            },
          },
        },
        {
          id: "behall",
          label: "Behåll det. Du bestämmer när.",
          intent: "Kontroll över när saken blir offentlig.",
          outcomes: {
            auto: {
              next: "END",
              text: "Du lägger papperen i en kartong i ditt tillhåll. Det är tre papper. De väger mer än de borde.",
              effects: [
                { type: "flag", key: "kap.b.1", value: true },
                motdrag("kap.b.motdrag", "Mannen i grå rock har hört att någon har lånehandlingen."),
              ],
            },
          },
        },
      ],
    },
  },
};

export const KAP_GRA_ROCKEN_KOPER: Story = {
  id: "kap-gra-rocken-koper",
  version: 1,
  title: "Mannen i grå rock vill köpa",
  teaser: "En lång man med handskar väntar på dig. Han har ett kuvert, och han vill ha något i utbyte.",
  type: "street",
  area: "centralstationen",
  themes: [],
  hours: 1,
  cooldown: "once",
  scenario: KAJ4,
  requires: [{ type: "flag", key: "kap.b.motdrag" }],
  entry: "start",
  thread: { ...THREAD, step: 3, invitation: "Någon har hört att du vet. Han väntar vid Centralstationen." },
  nodes: {
    start: {
      id: "start",
      present: ["mannen i grå rock"],
      text: "Han sitter på en bänk i Väntsalen med ett kuvert på knät och handskarna på. ”Ni har något som tillhör min arbetsgivare”, säger han vänligt. ”Han vill ha det tillbaka, och han vill att ni glömmer var ni hittade det. Det här är för besväret.” Kuvertet är tjockt.",
      choices: [
        {
          id: "salj",
          label: "Ta kuvertet och lämna ifrån dig det du har.",
          intent: "Pengar, och slippa vara den som vet.",
          risk: "Sanningen blir någon annans igen.",
          sin: { level: 7, act: "Att sälja ut det som kan ge en död man rättvisa" },
          outcomes: {
            auto: {
              next: "END",
              text: "Han räknar inte pengarna åt dig. Han vet att de stämmer. ”Ni har gjort rätt”, säger han, och det är det värsta han kunde säga.",
              effects: [
                { type: "flag", key: "kap.slut.b.salde", value: true },
                { type: "flag", key: "kap.underlag.kopt", value: true },
              ],
            },
          },
        },
        {
          id: "folj",
          label: "Säg att du ska tänka på saken, och följ efter honom när han går.",
          intent: "Ta reda på vem arbetsgivaren är.",
          risk: "Upptäcker han dig vet han att du inte tänker sälja.",
          roll: { pool: ["attributes.dexterity", "abilities.stealth"], difficulty: 7 },
          outcomes: {
            success: {
              next: "END",
              text: "Han går genom stationshallen, över Stortorget och in genom en sidodörr till Stadsmuseet. Den dörren har bara seneschalens folk nyckel till.",
              effects: [
                {
                  type: "knowledge",
                  key: "kap.gra-rocken-holm",
                  title: "Mannen i grå rock går till seneschalen",
                  text: "Mannen i grå rock gick in genom seneschalens sidodörr på Stadsmuseet efter att ha försökt köpa tillbaka lånehandlingen.",
                  certainty: "säker",
                },
                { type: "flag", key: "kap.underlag.sanning", value: true },
                { type: "flag", key: "kap.slut.b.avslojad", value: true },
              ],
            },
            failure: {
              next: "END",
              text: "Vid torget vänder han sig om och ser rakt på dig. Han ler. Nästa morgon har någon lagt ett kuvert under din dörr. Det är tomt, och det är meddelandet. Du vet fortfarande vad du vet. Men nu vet han att du vet.",
              effects: [
                { type: "flag", key: "kap.underlag.sanning", value: true },
                { type: "flag", key: "kap.slut.b.hotad", value: true },
                { type: "trace", kind: "witness", severity: 1 },
              ],
            },
          },
        },
        {
          id: "pressa",
          label: "Ta honom i kragen och pressa fram ett namn.",
          intent: "Få sanningen nu, ur honom.",
          risk: "Sanningen du pressar fram är också något du gjorde.",
          sin: { level: 6, act: "Att pressa sanningen ur en människa med hot och smärta" },
          roll: { pool: ["attributes.strength", "abilities.intimidation"], difficulty: 6 },
          outcomes: {
            success: {
              next: "END",
              text: "Han säger namnet efter den tredje frågan: Carl Holm. Han säger det som någon som inte längre bryr sig om vad som händer honom. När du släpper honom sitter han kvar på bänken och ser på sina handskar.",
              effects: [
                {
                  type: "knowledge",
                  key: "kap.gra-rocken-holm",
                  title: "Mannen i grå rock arbetar för Carl Holm",
                  text: "Pressad av dig sa mannen i grå rock att han arbetar för seneschalen Carl Holm.",
                  certainty: "trolig",
                },
                { type: "flag", key: "kap.underlag.sanning", value: true },
                { type: "flag", key: "kap.slut.b.pressad", value: true },
              ],
            },
            failure: {
              next: "END",
              text: "Han är starkare än han ser ut. Han tar sig loss, rättar till rocken och går. Två resenärer har sett er. Du vet inget mer än förut.",
              effects: [
                { type: "trace", kind: "witness", severity: 2 },
                { type: "flag", key: "kap.slut.b.hotad", value: true },
              ],
            },
          },
        },
      ],
    },
  },
};

// ---------------------------------------------------------------------------------------------------------------
// 2c. Vinna en plats vid hovet
// ---------------------------------------------------------------------------------------------------------------

export const KAP_ETT_BYTE: Story = {
  id: "kap-ett-byte",
  version: 1,
  title: "Ett byte vid hovet",
  register: "court",
  teaser: "Seneschalen behöver något gjort. Den som gör det får tala när hovet sammanträder.",
  type: "lore",
  area: "gamla-stan",
  themes: [],
  hours: 1,
  cooldown: "once",
  scenario: KAJ4,
  requires: [{ type: "flag", key: "kap.vag.hovet" }],
  entry: "start",
  thread: { ...THREAD, step: 2, invitation: "Seneschalen tar emot i trapphallen. Han har ett erbjudande." },
  nodes: {
    start: {
      id: "start",
      present: ["Carl Holm, seneschal", "Tove Svarte"],
      text: "Carl Holm tar emot dig i ett rum bakom trapphallen, med dörren på glänt så att Tove Svarte hör. ”När hovet sammanträder om kaj 4 får tre personer tala”, säger han. ”Sheriffen, jag, och någon som står mitt emellan. Den platsen kan bli din. Jag behöver bara en sak: att vittnet säger det han såg, och inget han tror sig ha sett.”",
      notices: [
        {
          when: [{ type: "holds", key: "kaj4.garderobskvittot" }],
          text: "Kvittot i din ficka bär hans initialer. Han vet inte att du har det. Eller så vet han det, och det är därför du sitter här.",
        },
      ],
      choices: [
        {
          id: "ja",
          label: "Ta emot erbjudandet.",
          intent: "En plats att tala från, mot en tjänst till seneschalen.",
          risk: "Du står i skuld till honom.",
          binding: {
            confirm: "Ta emot seneschalens erbjudande",
            witnesses: "Tove Svarte hör det genom dörren och skriver ner det.",
          },
          outcomes: {
            auto: {
              next: "END",
              text: "Han skakar hand som någon som redan vet hur det här slutar. ”Ni talar efter sheriffen”, säger han. ”Kort.”",
              effects: [
                {
                  type: "boon",
                  npc: "carl-holm",
                  direction: "owes_npc",
                  level: "minor",
                  terms:
                    "Seneschalen gav dig en plats att tala vid hovet om kaj 4. Han får be om något i gengäld.",
                },
                { type: "flag", key: "kap.c.holm", value: true },
                { type: "flag", key: "kap.c.1", value: true },
                motdrag("kap.c.motdrag", "Harpyan har hört vem som ska tala vid hovet."),
              ],
            },
          },
        },
        {
          id: "ruth",
          label: "Tacka nej, och erbjud sheriffen samma sak i stället.",
          intent: "Stöda Ruth, och få platsen av henne.",
          risk: "Seneschalen glömmer inte ett nej.",
          outcomes: {
            auto: {
              next: "END",
              text: "Ruth lyssnar på dig vid garderoben. ”Om du står bakom mig när hovet prövar det”, säger hon, ”så talar du efter mig. Men du står bakom mig hela vägen. Inte bara när det går bra.”",
              effects: [
                { type: "npc", npc: "carl-holm", delta: -1, note: "Tackade nej till hans erbjudande." },
                {
                  type: "npc",
                  npc: "ruth",
                  delta: 1,
                  mark: "stod-bakom",
                  note: "Erbjöd sig att stå bakom henne vid hovet.",
                },
                { type: "flag", key: "kap.c.ruth", value: true },
                { type: "flag", key: "kap.c.1", value: true },
                motdrag("kap.c.motdrag", "Harpyan har hört vem som ska tala vid hovet."),
              ],
            },
          },
        },
      ],
    },
  },
};

export const KAP_HARPYAN_PROVAR: Story = {
  id: "kap-harpyan-provar",
  version: 1,
  title: "Harpyan prövar ditt ord",
  register: "court",
  teaser: "Alva Hed vill veta om ditt ord håller, innan hela hovet får veta det.",
  type: "lore",
  area: "gamla-stan",
  themes: [],
  hours: 1,
  cooldown: "once",
  scenario: KAJ4,
  requires: [{ type: "flag", key: "kap.c.motdrag" }],
  entry: "start",
  thread: {
    ...THREAD,
    step: 3,
    invitation: "Alva Hed har frågor om ditt ord. Hon ställer dem inför publik.",
  },
  nodes: {
    start: {
      id: "start",
      present: ["Alva Hed", "ett dussin på Elysium"],
      text: "Alva Hed tar dig under armen mitt i Elysiums salong, där alla hör. ”Älskling”, säger hon, ”du ska tala vid hovet. Då måste vi veta att ditt ord håller. Har du någonsin lovat något och inte hållit det?”",
      variants: [
        {
          when: [{ type: "npc", npc: "ruth", mark: "ljog" }],
          text: "Alva Hed tar dig under armen mitt i Elysiums salong, där alla hör. ”Älskling”, säger hon, ”du ska tala vid hovet. Men sheriffen säger att du ljög för henne om var vittnet var. Är det sant?” Det blir tyst runt er.",
        },
      ],
      choices: [
        {
          id: "sanning",
          label: "Svara sant, inför alla, vad det än kostar.",
          intent: "Låta ditt ord vara det enda du har.",
          audience: "public",
          outcomes: {
            auto: {
              next: "END",
              text: "Du säger som det är. Några ler, några vänder bort blicken. Alva klappar dig på kinden. ”Ärlig”, säger hon. ”Så ovanligt. Hovet kommer att lyssna på dig, och hata dig lite.”",
              effects: [
                {
                  type: "npc",
                  npc: "alva-hed",
                  delta: 1,
                  mark: "arlig",
                  note: "Svarade sant inför Elysium.",
                },
                { type: "flag", key: "kap.underlag.ord", value: true },
                { type: "flag", key: "kap.slut.c.arlig", value: true },
              ],
            },
          },
        },
        {
          id: "skulden",
          label: "Säg att det var Viktor som ljög, inte du.",
          intent: "Rädda ditt ord på någon annans bekostnad.",
          risk: "Det är Viktor som får betala.",
          audience: "public",
          sin: { level: 7, act: "Att lägga sin skuld på en människa som inte kan försvara sig" },
          outcomes: {
            auto: {
              next: "END",
              text: "Det går lätt, och det är det som skrämmer dig. Alva nickar. ”Vittnen”, säger hon, ”de ljuger ju alltid.” Hovet lyssnar på dig. Någon kommer att berätta för Viktor vad du sa.",
              effects: [
                {
                  type: "npc",
                  npc: "viktor",
                  delta: -2,
                  mark: "forradd",
                  note: "Du lade din lögn på honom inför Elysium.",
                },
                { type: "flag", key: "kap.underlag.ord", value: true },
                { type: "flag", key: "kap.slut.c.forradde", value: true },
              ],
            },
          },
        },
        {
          id: "backa",
          label: "Säg att du inte tänker tala vid hovet ändå.",
          intent: "Hellre ingen plats än en plats byggd på det här.",
          outcomes: {
            auto: {
              next: "END",
              text: "Alva släpper din arm. ”Synd”, säger hon. ”Du hade varit roligare än de andra.” Platsen går till någon annan. Du kommer att sitta i publiken när hovet sammanträder, och veta vad du valde bort.",
              effects: [
                { type: "npc", npc: "alva-hed", delta: -1, note: "Backade inför hennes fråga." },
                { type: "flag", key: "kap.slut.c.backade", value: true },
              ],
            },
          },
        },
      ],
    },
  },
};

export const KAJ4_KAPITLET: readonly Story[] = [
  KAP_AVSIKTEN,
  KAP_FRISTAD,
  KAP_RUTH_VILL_HA_HONOM,
  KAP_TRE_VERSIONER,
  KAP_GRA_ROCKEN_KOPER,
  KAP_ETT_BYTE,
  KAP_HARPYAN_PROVAR,
];
