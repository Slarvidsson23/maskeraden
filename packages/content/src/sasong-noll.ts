/**
 * Säsong noll (Björn, 12 december): rollen spelas fram i Vinterhamn, åren innan hon kommer till hovet. Fyra skapare,
 * en per klan som går att spela från början. Ingen av dem har synts i staden; de finns kvar i bakgrunden och kan dyka
 * upp i senare säsonger. Alla fyra förvandlade utan furstinnans tillstånd, och det är därför rollen har gömt sig.
 */
import type { S0Season } from "../../rules-engine/src/index.ts";

export const SEASON_ZERO: S0Season = {
  entry: "klockan-tre",
  sires: {
    brujah: {
      clan: "brujah",
      name: "Edvin Mård",
      who: "Svetsare och fackombud på varvet när det lades ner 1979. Han förvandlades samma vinter och har aldrig slutat tro att staden går att vända.",
    },
    nosferatu: {
      clan: "nosferatu",
      name: "Ylva Bäck",
      who: "Hon har bott i kulvertarna under Gamla stan sedan sextiotalet. Hon vet vem som ljuger i staden, och hon har aldrig behövt säga det högt.",
    },
    toreador: {
      clan: "toreador",
      name: "Rafael Sand",
      who: "Han har fotograferat Vinterhamn varje natt i fyrtio år och aldrig visat en enda bild. Han säger att han väntar på att staden ska bli färdig.",
    },
    malkavian: {
      clan: "malkavian",
      name: "Signe Wall",
      who: "Bibliotekarie på Stadsbiblioteket i femtio år, de sista trettio om nätterna. Hon läser staden som en text och hör det den inte säger. Andra kallar hennes klan galen; hon kallar det att se.",
    },
    tremere: {
      clan: "tremere",
      name: "Arvid Ekelund",
      who: "Docent i kemi vid gamla Tekniska skolan. Han har bett sina överordnade om lov att finnas i Vinterhamn i fyrtio år och aldrig fått svar. Dig frågade han inte om lov för.",
    },
    gangrel: {
      clan: "gangrel",
      name: "Jon Tallqvist",
      who: "Fyrvaktare på Fyrskäret så länge det fanns fyrvaktare. Han kommer in till staden när isen bär och går när den släpper, och han har aldrig presenterat sig för någon furste.",
    },
    ventrue: {
      clan: "ventrue",
      name: "Cecilia Hjortsköld",
      who: "Hon har suttit i rederiernas styrelser under fyra namn sedan kriget. Hon tror att någon måste ta ansvar, och att det sällan är de som vill.",
    },
  },
  convictions: {
    "ingen-ska-do": "Ingen människa ska behöva dö för att jag ska leva.",
    "aldrig-mot-bandet": "Jag ska aldrig använda mina förmågor på {band}.",
    "halla-ord": "Det jag lovar håller jag, vad det än kostar.",
    "inte-de-svaga": "Jag tar aldrig från den som redan har minst.",
    sanningen: "Jag ska få veta varför det blev jag.",
    "ingen-ager-mig": "Ingen ska äga mig igen.",
    "staden-ar-min": "Den här staden är min, och jag lämnar den inte.",
    "fortfarande-jag": "Jag är fortfarande den jag var. Jag ska bevisa det.",
  },
  reasons: {
    forsvunnen: {
      title: "Skaparen är borta",
      text: "{skapare} kom inte tillbaka en natt i november. Utan någon som håller dig gömd har du två val: att gå till furstinnan själv innan någon hittar dig, eller att vänta tills de gör det.",
    },
    skickad: {
      title: "Skickad till hovet",
      text: "{skapare} har sagt att det är dags. ”Gå till furstinnan och säg vem du är. Säg inte vem jag är.” Du vet inte om det är för att skydda dig eller sig själv.",
    },
    lamnade: {
      title: "Du lämnade din skapare",
      text: "Du gick från {skapare} med det du hade lärt dig och ingenting annat. Den som inte har någon skapare som står för henne har bara hovet.",
    },
    jagad: {
      title: "Någon letar efter dig",
      text: "Sheriffen har frågat efter en okänd vampyr i Söderport. {skapare} säger att det är dig hon letar efter. Det är bättre att komma till hovet än att bli hämtad dit.",
    },
  },
  scenes: {
    // ---------------------------------------------------------------- Människan
    "klockan-tre": {
      id: "klockan-tre",
      act: "manniska",
      title: "Klockan tre",
      text: "Det är natt i Vinterhamn, någon gång för ett år sedan. Snön har inte kommit än. Klockan är tre och du är vaken, som du nästan alltid är. Var är du?",
      next: "den-du-bryr-dig-om",
      choices: [
        {
          id: "kranen",
          label: "I hytten på kranen vid kaj 4, med termosen mellan knäna.",
          intent: "Du är den som lyfter det andra lastar.",
          effects: [
            { type: "clan", clan: "gangrel" },
            { type: "concept", concept: "hamnarbetaren" },
            { type: "clan", clan: "brujah" },
            { type: "nature", nature: "Survivor" },
          ],
        },
        {
          id: "museet",
          label: "I en mörk sal på Stadsmuseet, med moppen och tavlorna som bara är dina nu.",
          intent: "Du ser det andra går förbi.",
          effects: [
            { type: "clan", clan: "malkavian" },
            { type: "concept", concept: "konststaderskan" },
            { type: "clan", clan: "toreador" },
            { type: "nature", nature: "Visionary" },
          ],
        },
        {
          id: "jouren",
          label: "På Nattkliniken, med ett journalsystem som har hängt sig för tredje gången.",
          intent: "Du är den som stannar när andra går.",
          effects: [
            { type: "concept", concept: "lakarstudenten" },
            { type: "clan", clan: "nosferatu" },
            { type: "nature", nature: "Caregiver" },
          ],
        },
        {
          id: "akuten",
          label: "I korridoren på akuten, med en främlings hand i din.",
          intent: "Du är den som håller handen.",
          effects: [
            { type: "clan", clan: "malkavian" },
            { type: "concept", concept: "sjukskoterskan" },
            { type: "clan", clan: "toreador" },
            { type: "nature", nature: "Martyr" },
          ],
        },
        {
          id: "bilen",
          label: "I bilen utanför ett hus i Söderport. Du är avstängd, men du vaktar ändå.",
          intent: "Du vet vad som är rätt, och du har slutat vänta på lov.",
          effects: [
            { type: "clan", clan: "gangrel" },
            { type: "concept", concept: "polisen" },
            { type: "clan", clan: "brujah" },
            { type: "nature", nature: "Judge" },
          ],
        },
        {
          id: "redaktionen",
          label: "På redaktionen, med en historia som någon har betalat för att den aldrig ska tryckas.",
          intent: "Du vill veta det som andra vill gömma.",
          effects: [
            { type: "clan", clan: "tremere" },
            { type: "concept", concept: "journalisten" },
            { type: "clan", clan: "nosferatu" },
            { type: "nature", nature: "Rebel" },
          ],
        },
        {
          id: "sandningen",
          label: "Live i telefonen, för tusentals som inte heller kan sova.",
          intent: "Du är den som alla ser.",
          effects: [
            { type: "concept", concept: "influencern" },
            { type: "clan", clan: "toreador" },
            { type: "nature", nature: "Gallant" },
          ],
        },
        {
          id: "huset",
          label: "I huset vid vattnet, där familjens advokater har gått hem och papperen ligger kvar.",
          intent: "Du är den som ska ta över.",
          effects: [
            { type: "clan", clan: "tremere" },
            { type: "concept", concept: "arvtagaren" },
            { type: "clan", clan: "ventrue" },
            { type: "nature", nature: "Autocrat" },
          ],
        },
      ],
    },
    "den-du-bryr-dig-om": {
      id: "den-du-bryr-dig-om",
      act: "manniska",
      title: "Den du bryr dig om",
      text: "Telefonen ligger med skärmen nedåt. Det finns en människa som du alltid svarar, vad klockan än är. Det är {band}. Vem är hen för dig?",
      next: "natten-det-gallde",
      choices: [
        { id: "syster", label: "Min syster.", effects: [{ type: "tie", relation: "syster" }] },
        { id: "bror", label: "Min bror.", effects: [{ type: "tie", relation: "bror" }] },
        { id: "mor", label: "Min mor.", effects: [{ type: "tie", relation: "mor" }] },
        { id: "far", label: "Min far.", effects: [{ type: "tie", relation: "far" }] },
        { id: "van", label: "Min bästa vän, sedan skolan.", effects: [{ type: "tie", relation: "van" }] },
        {
          id: "karlek",
          label: "Någon jag älskade och inte slutade älska.",
          effects: [{ type: "tie", relation: "karlek" }],
        },
        {
          id: "gudbarn",
          label: "Mitt gudbarn. Ingen annan vuxen hör av sig till hen.",
          effects: [{ type: "tie", relation: "gudbarn" }],
        },
      ],
    },
    "natten-det-gallde": {
      id: "natten-det-gallde",
      act: "manniska",
      title: "Natten det gällde",
      text: "Den natten ringer {band}. Rösten är fel. Två män står utanför hens dörr och säger att en skuld ska betalas i kväll, och det är inte hens skuld. Hen vet inte vem annars hen ska ringa.",
      next: "det-du-tror-pa",
      choices: [
        {
          id: "stalla",
          label: "Åk dit och ställ dig mellan {band} och dem.",
          intent: "Den som ska skrämmas får skrämma dig först.",
          effects: [
            { type: "clan", clan: "brujah", weight: 2 },
            { type: "virtue", virtue: "courage" },
            { type: "ability", ability: "brawl" },
            { type: "nature", nature: "Rebel" },
            {
              type: "memory",
              key: "s0.trappan",
              title: "Trappan",
              text: "Du stod i trappan hos {band} och sa åt två män att gå. De gick. Du har aldrig vetat varför.",
            },
          ],
        },
        {
          id: "losa",
          label: "Ring de rätta personerna och lös det med pengar och ett löfte före morgonen.",
          intent: "Problem är till för att ägas, inte för att slåss med.",
          effects: [
            { type: "clan", clan: "ventrue", weight: 2 },
            { type: "virtue", virtue: "self_control" },
            { type: "ability", ability: "finance" },
            { type: "nature", nature: "Director" },
            {
              type: "memory",
              key: "s0.skulden",
              title: "Skulden",
              text: "Du betalade någon annans skuld åt {band} och fick ett telefonnummer i utbyte. Du har det kvar.",
            },
          ],
        },
        {
          id: "ta-reda",
          label: "Ta reda på vem de är och vem de jobbar för, innan du gör något alls.",
          intent: "Den som vet först bestämmer sedan.",
          effects: [
            { type: "clan", clan: "nosferatu", weight: 2 },
            { type: "virtue", virtue: "self_control" },
            { type: "ability", ability: "investigation" },
            { type: "nature", nature: "Judge" },
            {
              type: "memory",
              key: "s0.namnet",
              title: "Namnet",
              text: "Du hittade namnet på mannen som skickade dem till {band}. Du har aldrig berättat för någon att du vet det.",
            },
          ],
        },
        {
          id: "stanna",
          label: "Åk dit och sitt med {band} hela natten. Låt dem knacka.",
          intent: "Det viktiga är att hen inte är ensam.",
          effects: [
            { type: "clan", clan: "toreador", weight: 2 },
            { type: "virtue", virtue: "conscience" },
            { type: "ability", ability: "empathy" },
            { type: "nature", nature: "Caregiver" },
            {
              type: "memory",
              key: "s0.koket",
              title: "Köket",
              text: "Ni satt i köket hos {band} till ljuset kom. Ingen av er sa något om knackningarna. Det var det närmaste ni har varit varandra.",
            },
          ],
        },
        {
          id: "dromde",
          label:
            "Ring polisen innan de ens har knackat. Du vet redan hur det slutar; du drömde det i förrgår.",
          intent: "Lita på det du ser, fast ingen annan ser det.",
          when: [{ type: "open", clan: "malkavian" }],
          effects: [
            { type: "clan", clan: "malkavian", weight: 2 },
            { type: "virtue", virtue: "self_control" },
            { type: "ability", ability: "awareness" },
            { type: "nature", nature: "Visionary" },
            {
              type: "memory",
              key: "s0.drommen",
              title: "Drömmen",
              text: "Du ringde polisen innan männen hade knackat hos {band}. Du hade drömt det. Ingen har frågat dig hur du visste.",
            },
          ],
        },
        {
          id: "laroren",
          label:
            "Ring din gamla lärare, som alltid visste lite för mycket om stadens folk, och be om ett råd.",
          intent: "Den som vet mest bestämmer hur det går.",
          when: [{ type: "open", clan: "tremere" }],
          effects: [
            { type: "clan", clan: "tremere", weight: 2 },
            { type: "virtue", virtue: "self_control" },
            { type: "ability", ability: "academics" },
            { type: "nature", nature: "Architect" },
            {
              type: "memory",
              key: "s0.radet",
              title: "Rådet",
              text: "Din gamla lärare sa ett namn i telefonen, och männen utanför dörren hos {band} gick. Du har aldrig fått veta vad namnet betydde.",
            },
          ],
        },
        {
          id: "bakvagen",
          label: "Hämta {band} genom bakgården och kör ut ur staden tills det ljusnar.",
          intent: "Det finns alltid en väg ut. Ta den.",
          when: [{ type: "open", clan: "gangrel" }],
          effects: [
            { type: "clan", clan: "gangrel", weight: 2 },
            { type: "virtue", virtue: "courage" },
            { type: "ability", ability: "survival" },
            { type: "nature", nature: "Survivor" },
            {
              type: "memory",
              key: "s0.vagen",
              title: "Vägen ut",
              text: "Ni körde mot Fyrskäret med lyset släckt tills det ljusnade. {band} sov i passagerarsätet. Du har aldrig känt dig så fri.",
            },
          ],
        },
      ],
    },
    "det-du-tror-pa": {
      id: "det-du-tror-pa",
      act: "manniska",
      title: "Det du tror på",
      text: "Senare, ensam, tänker du på vad du hade gjort om det hade gått värre. Det finns saker du vet om dig själv. Vad är det första?",
      next: "det-du-tror-pa-2",
      choices: [
        {
          id: "ingen-ska-do",
          label: "Ingen människa ska behöva dö för min skull.",
          effects: [
            { type: "conviction", key: "ingen-ska-do" },
            { type: "clan", clan: "toreador" },
          ],
        },
        {
          id: "aldrig-mot-bandet",
          label: "Jag gör aldrig {band} illa. Aldrig.",
          effects: [{ type: "conviction", key: "aldrig-mot-bandet" }],
        },
        {
          id: "halla-ord",
          label: "Det jag lovar håller jag.",
          effects: [
            { type: "conviction", key: "halla-ord" },
            { type: "clan", clan: "ventrue" },
          ],
        },
        {
          id: "inte-de-svaga",
          label: "Jag tar aldrig från den som har minst.",
          effects: [
            { type: "conviction", key: "inte-de-svaga" },
            { type: "clan", clan: "brujah" },
          ],
        },
        {
          id: "ingen-ager-mig",
          label: "Ingen ska någonsin äga mig.",
          effects: [
            { type: "conviction", key: "ingen-ager-mig" },
            { type: "clan", clan: "brujah" },
          ],
        },
        {
          id: "staden-ar-min",
          label: "Den här staden är min. Jag lämnar den aldrig.",
          effects: [
            { type: "conviction", key: "staden-ar-min" },
            { type: "clan", clan: "nosferatu" },
          ],
        },
      ],
    },
    "det-du-tror-pa-2": {
      id: "det-du-tror-pa-2",
      act: "manniska",
      title: "Och det andra",
      text: "Det finns en sak till. Den har du aldrig sagt högt.",
      next: "nagon-har-sett-dig",
      choices: [
        {
          id: "ingen-ska-do",
          label: "Ingen människa ska behöva dö för min skull.",
          when: [{ type: "conviction", key: "ingen-ska-do", value: false }],
          effects: [{ type: "conviction", key: "ingen-ska-do" }],
        },
        {
          id: "aldrig-mot-bandet",
          label: "Jag gör aldrig {band} illa. Aldrig.",
          when: [{ type: "conviction", key: "aldrig-mot-bandet", value: false }],
          effects: [{ type: "conviction", key: "aldrig-mot-bandet" }],
        },
        {
          id: "halla-ord",
          label: "Det jag lovar håller jag.",
          when: [{ type: "conviction", key: "halla-ord", value: false }],
          effects: [{ type: "conviction", key: "halla-ord" }],
        },
        {
          id: "inte-de-svaga",
          label: "Jag tar aldrig från den som har minst.",
          when: [{ type: "conviction", key: "inte-de-svaga", value: false }],
          effects: [{ type: "conviction", key: "inte-de-svaga" }],
        },
        {
          id: "fortfarande-jag",
          label: "Vad som än händer är jag fortfarande jag.",
          effects: [
            { type: "conviction", key: "fortfarande-jag" },
            { type: "clan", clan: "toreador" },
          ],
        },
        {
          id: "staden-ar-min",
          label: "Den här staden är min. Jag lämnar den aldrig.",
          when: [{ type: "conviction", key: "staden-ar-min", value: false }],
          effects: [{ type: "conviction", key: "staden-ar-min" }],
        },
      ],
    },
    // ---------------------------------------------------------------- Skaparen
    "nagon-har-sett-dig": {
      id: "nagon-har-sett-dig",
      act: "skaparen",
      title: "Någon har sett dig",
      text: "Någon har sett dig.",
      variants: [
        {
          when: [{ type: "sire", clans: ["brujah"] }],
          text: "Det är en man i sextioårsåldern på bänken utanför varvets gamla grind, i en jacka som har varit för tunn i trettio år. Han har suttit där tre nätter i rad. Den fjärde säger han ditt namn och att han såg dig i trappan, eller något som liknar den. ”Folk som du blir sällsynta”, säger han. ”Edvin.” Han räcker inte fram handen. Han väntar på att du ska göra det.",
        },
        {
          when: [{ type: "sire", clans: ["nosferatu"] }],
          text: "Det börjar med lappar. En i din jacka, en i brevlådan, en under vindrutetorkaren: korta saker om dig som ingen borde veta. Den femte säger var du ska stå klockan tre. Du står där. Rösten kommer från gallret i trottoaren. ”Du är bra på att lägga märke till saker”, säger den. ”Det är jag också. Jag heter Ylva. Titta inte efter mig.”",
        },
        {
          when: [{ type: "sire", clans: ["toreador"] }],
          text: "Det sitter en svartvit bild i porten där du bor. Det är du, tagen genom ett fönster, en natt du trodde att ingen såg. Det är den vackraste bild som någonsin har tagits av dig. På baksidan står en adress och ett namn: Rafael. Han öppnar innan du har knackat.",
        },
        {
          when: [{ type: "sire", clans: ["malkavian"] }],
          text: "Du hittar en bok i din jackficka som du aldrig har lånat. Den är från Stadsbiblioteket, och den handlar om dig: inte med ditt namn, men med din natt i trappan, ditt kök, din telefon med skärmen nedåt. Sista sidan är tom utom en rad: ”Läsesalen, klockan tre.” En kvinna med glasögonen i ett snöre sitter där och väntar. ”Jag heter Signe”, säger hon. ”Du läser också mellan raderna. Det syns.”",
        },
        {
          when: [{ type: "sire", clans: ["tremere"] }],
          text: "Din gamla lärare ger dig ett telefonnummer och säger att du inte ska ringa det. Du ringer. En man svarar som om han hade väntat, och ber dig komma till ett laboratorium i gamla Tekniska skolan som borde ha varit stängt sedan sjuttiotalet. Lampan ovanför bänken lyser. ”Arvid Ekelund”, säger han, utan att se upp från provröret. ”Du ställer rätt frågor. Det är ovanligt.”",
        },
        {
          when: [{ type: "sire", clans: ["gangrel"] }],
          text: "En man står vid vägkanten på väg ut mot Fyrskäret, i snö upp till knäna, utan mössa. Han ser inte frusen ut. Han ser ut som om det är snön som borde vara rädd. När du saktar in öppnar han dörren och sätter sig. ”Jon”, säger han. ”Du kör bra i mörker. Kör vidare.”",
        },
        {
          when: [{ type: "sire", clans: ["ventrue"] }],
          text: "Ett brev kommer till dig med bud, på papper som känns som tyg. En kvinna du aldrig har träffat vill ha middag med dig på Hotell Ankaret klockan halv två. Hon har redan beställt. När du kommer har hon vetat allt om dig i en vecka. ”Cecilia Hjortsköld”, säger hon. ”Sätt dig. Du har gjort ett intryck.”",
        },
      ],
      next: "provningen",
      choices: [
        {
          id: "tala",
          label: "Sätt dig och fråga vad hen vill.",
          intent: "Ta reda på vad det här är, rakt.",
          effects: [
            { type: "demeanor", demeanor: "Conformist" },
            { type: "ability", ability: "empathy" },
          ],
        },
        {
          id: "folja",
          label: "Säg nej, och följ efter hen när hen går.",
          intent: "Se vem det är innan hen får se mer av dig.",
          effects: [
            { type: "demeanor", demeanor: "Loner" },
            { type: "ability", ability: "stealth" },
          ],
        },
        {
          id: "utmana",
          label: "Säg åt hen att sluta förfölja dig, annars blir det värre för hen.",
          intent: "Visa att du inte är rädd.",
          effects: [
            { type: "demeanor", demeanor: "Bravo" },
            { type: "ability", ability: "intimidation" },
          ],
        },
        {
          id: "charmen",
          label: "Le, och låt hen tro att hen leder samtalet.",
          intent: "Den som tror sig styra pratar mest.",
          effects: [
            { type: "demeanor", demeanor: "Conniver" },
            { type: "ability", ability: "subterfuge" },
          ],
        },
      ],
    },
    provningen: {
      id: "provningen",
      act: "skaparen",
      title: "Prövningen",
      text: "Hen kommer tillbaka.",
      variants: [
        {
          when: [{ type: "sire", clans: ["brujah"] }],
          text: "Edvin tar dig till kylhuset vid kaj 4 en natt när skiftet strejkar. Förmannen har låst in tre av de strejkande i ett kylrum ”tills de lugnar sig”. Edvin har nyckeln. Han ger den inte till dig. ”Säg vad som ska hända nu”, säger han. ”Det är det enda jag vill veta om dig.”",
        },
        {
          when: [{ type: "sire", clans: ["nosferatu"] }],
          text: "Ylva ger dig en mapp. Den handlar om en läkare på Nattkliniken som skriver ut mer än han borde, till fel personer, och om vem som skyddar honom. ”Nu vet du”, säger rösten i gallret. ”Det är det svåra. Vad du gör med det är det lätta.”",
        },
        {
          when: [{ type: "sire", clans: ["toreador"] }],
          text: "Rafael visar dig ett enda fotografi, det enda han har framkallat på ett år. Det är en kvinna som sover på en bänk vid Färjeläget, med ansiktet i ljuset från en reklamskylt. ”Hon är döende”, säger han. ”Det är därför det är vackert. Vill du att jag ska väcka henne?”",
        },
        {
          when: [{ type: "sire", clans: ["malkavian"] }],
          text: "Signe lägger tre tidningsurklipp framför dig, från tre olika år. En drunknad hamnarbetare, en brand i Söderport, en försvunnen flicka. ”Samma person”, säger hon. ”Ingen har sett det. Du ser det nu. Vad gör man med något som bara man själv ser?”",
        },
        {
          when: [{ type: "sire", clans: ["tremere"] }],
          text: "Arvid visar dig en ampull med något mörkt som inte riktigt rör sig som vätska. ”Blod från en som är mycket gammal”, säger han. ”En droppe på tungan, och du vet saker om honom som han inte vet själv. Två droppar, och han vet att du vet.” Han räcker dig pipetten.",
        },
        {
          when: [{ type: "sire", clans: ["gangrel"] }],
          text: "Jon tar dig ut på isen en natt när den knappt bär. Långt ute står en räv som har gått igenom med bakbenen och inte kommer upp. Den tittar på er. ”Det här är allt jag kan lära dig”, säger Jon. ”Vad gör du?”",
        },
        {
          when: [{ type: "sire", clans: ["ventrue"] }],
          text: "Cecilia lägger ett kontrakt på bordet. Ett litet åkeri i Söderport ska köpas upp i morgon; tolv människor förlorar jobbet om ingen tar över. Hon har satt ditt namn som köpare. ”Någon ska bestämma över de tolv”, säger hon. ”Antingen du eller någon som inte bryr sig.”",
        },
      ],
      next: "forvandlingen",
      choices: [
        // Edvin
        {
          id: "slapp",
          label: "Ta nyckeln ur hans hand och släpp ut dem.",
          when: [{ type: "sire", clans: ["brujah"] }],
          effects: [
            { type: "ambition", ambition: "skydda" },
            { type: "nature", nature: "Rebel" },
            { type: "attribute", attribute: "strength" },
          ],
        },
        {
          id: "formannen",
          label: "Gå till förmannen och lås in honom i stället.",
          when: [{ type: "sire", clans: ["brujah"] }],
          effects: [
            { type: "ambition", ambition: "doman" },
            { type: "nature", nature: "Judge" },
            { type: "ability", ability: "intimidation" },
          ],
        },
        {
          id: "forhandla",
          label: "Säg att det här löses med fler människor, inte med en nyckel. Väck hela skiftet.",
          when: [{ type: "sire", clans: ["brujah"] }],
          effects: [
            { type: "ambition", ambition: "hovet" },
            { type: "nature", nature: "Director" },
            { type: "ability", ability: "leadership" },
          ],
        },
        // Ylva
        {
          id: "avsloja",
          label: "Skicka mappen till Vinterhamns Tidning.",
          when: [{ type: "sire", clans: ["nosferatu"] }],
          effects: [
            { type: "ambition", ambition: "sanningen" },
            { type: "nature", nature: "Rebel" },
            { type: "attribute", attribute: "wits" },
          ],
        },
        {
          id: "behalla",
          label: "Behåll mappen. Det är värt mer så länge ingen vet att du har den.",
          when: [{ type: "sire", clans: ["nosferatu"] }],
          effects: [
            { type: "ambition", ambition: "hovet" },
            { type: "nature", nature: "Conniver" },
            { type: "ability", ability: "investigation" },
          ],
        },
        {
          id: "varna",
          label: "Varna patienterna, en i taget, utan att säga hur du vet.",
          when: [{ type: "sire", clans: ["nosferatu"] }],
          effects: [
            { type: "ambition", ambition: "skydda" },
            { type: "nature", nature: "Caregiver" },
            { type: "ability", ability: "medicine" },
          ],
        },
        // Rafael
        {
          id: "vack",
          label: "Väck henne själv och följ henne till akuten.",
          when: [{ type: "sire", clans: ["toreador"] }],
          effects: [
            { type: "ambition", ambition: "skydda" },
            { type: "nature", nature: "Caregiver" },
            { type: "attribute", attribute: "charisma" },
          ],
        },
        {
          id: "bilden",
          label: "Säg att bilden är vacker, och att han ska behålla den.",
          when: [{ type: "sire", clans: ["toreador"] }],
          effects: [
            { type: "ambition", ambition: "hovet" },
            { type: "nature", nature: "Visionary" },
            { type: "ability", ability: "expression" },
          ],
        },
        {
          id: "fraga",
          label: "Fråga honom vad han ser när han tittar på dig.",
          when: [{ type: "sire", clans: ["toreador"] }],
          effects: [
            { type: "ambition", ambition: "sanningen" },
            { type: "nature", nature: "Gallant" },
            { type: "attribute", attribute: "perception" },
          ],
        },
        // Signe
        {
          id: "polisen",
          label: "Ta urklippen till polisen, fast de kommer att skratta.",
          when: [{ type: "sire", clans: ["malkavian"] }],
          effects: [
            { type: "ambition", ambition: "skydda" },
            { type: "nature", nature: "Judge" },
            { type: "attribute", attribute: "perception" },
          ],
        },
        {
          id: "monstret",
          label: "Leta själv efter mönstret, tills du vet vem det är.",
          when: [{ type: "sire", clans: ["malkavian"] }],
          effects: [
            { type: "ambition", ambition: "sanningen" },
            { type: "nature", nature: "Visionary" },
            { type: "ability", ability: "investigation" },
          ],
        },
        {
          id: "spara",
          label: "Spara urklippen. Den som vet något ingen annan vet har något att byta.",
          when: [{ type: "sire", clans: ["malkavian"] }],
          effects: [
            { type: "ambition", ambition: "hovet" },
            { type: "nature", nature: "Conniver" },
            { type: "ability", ability: "awareness" },
          ],
        },
        // Arvid
        {
          id: "en-droppe",
          label: "Ta en droppe. Bara en.",
          when: [{ type: "sire", clans: ["tremere"] }],
          effects: [
            { type: "ambition", ambition: "sanningen" },
            { type: "nature", nature: "Architect" },
            { type: "ability", ability: "occult" },
          ],
        },
        {
          id: "tva-droppar",
          label: "Ta två. Låt honom veta att du vet.",
          when: [{ type: "sire", clans: ["tremere"] }],
          effects: [
            { type: "ambition", ambition: "hovet" },
            { type: "nature", nature: "Autocrat" },
            { type: "attribute", attribute: "intelligence" },
          ],
        },
        {
          id: "ingen",
          label: "Lägg ner pipetten. Det där är någon annans.",
          when: [{ type: "sire", clans: ["tremere"] }],
          effects: [
            { type: "ambition", ambition: "skydda" },
            { type: "nature", nature: "Caregiver" },
            { type: "virtue", virtue: "conscience" },
          ],
        },
        // Jon
        {
          id: "raven",
          label: "Gå ut på isen och dra upp räven.",
          when: [{ type: "sire", clans: ["gangrel"] }],
          effects: [
            { type: "ambition", ambition: "skydda" },
            { type: "nature", nature: "Caregiver" },
            { type: "attribute", attribute: "dexterity" },
          ],
        },
        {
          id: "vanta",
          label: "Vänta och se om den klarar sig själv.",
          when: [{ type: "sire", clans: ["gangrel"] }],
          effects: [
            { type: "ambition", ambition: "doman" },
            { type: "nature", nature: "Survivor" },
            { type: "ability", ability: "survival" },
          ],
        },
        {
          id: "ga-hem",
          label: "Vänd om. Det är inte din räv och inte din is.",
          when: [{ type: "sire", clans: ["gangrel"] }],
          effects: [
            { type: "ambition", ambition: "upprattelse" },
            { type: "nature", nature: "Loner" },
            { type: "attribute", attribute: "stamina" },
          ],
        },
        // Cecilia
        {
          id: "kop",
          label: "Skriv under och behåll alla tolv.",
          when: [{ type: "sire", clans: ["ventrue"] }],
          effects: [
            { type: "ambition", ambition: "doman" },
            { type: "nature", nature: "Autocrat" },
            { type: "ability", ability: "finance" },
          ],
        },
        {
          id: "riv",
          label: "Riv kontraktet. Ingen ska bestämma över dem.",
          when: [{ type: "sire", clans: ["ventrue"] }],
          effects: [
            { type: "ambition", ambition: "skydda" },
            { type: "nature", nature: "Rebel" },
            { type: "attribute", attribute: "manipulation" },
          ],
        },
        {
          id: "villkor",
          label: "Skriv under, men bara om du får veta varför hon valde dig.",
          when: [{ type: "sire", clans: ["ventrue"] }],
          effects: [
            { type: "ambition", ambition: "sanningen" },
            { type: "nature", nature: "Director" },
            { type: "ability", ability: "etiquette" },
          ],
        },
      ],
    },
    // ---------------------------------------------------------------- Förvandlingen
    forvandlingen: {
      id: "forvandlingen",
      act: "forvandlingen",
      title: "Förvandlingen",
      text: "Det händer.",
      variants: [
        {
          when: [{ type: "sire", clans: ["brujah"] }],
          text: "Det sker på taket till det gamla varvskontoret, med hela hamnen under er. Edvin säger att furstinnan aldrig skulle ha gett honom lov, och att han har slutat fråga henne om saker. Sedan är hans mun mot din hals och himlen blir mycket stor och mycket mörk. Det sista du hör är honom som säger förlåt, inte till dig.",
        },
        {
          when: [{ type: "sire", clans: ["nosferatu"] }],
          text: "Hon tar dig ner genom gallret. Det luktar regn och betong och något sött. I mörkret ser du henne för första gången, och hon låter dig titta tills du slutar vända bort blicken. ”Ingen frågade mig heller”, säger hon. Sedan tar hon det som är kvar av ditt liv, långsamt, som om hon vill att du ska minnas varje sekund.",
        },
        {
          when: [{ type: "sire", clans: ["toreador"] }],
          text: "Det är i mörkrummet, i det röda ljuset. Rafael säger att han har väntat ett år på rätt ögonblick, och att det är nu, medan du fortfarande ser ut så här. Han tar en sista bild innan. Du hör slutaren. Sedan hör du ingenting annat än ditt eget hjärta, och sedan inte det heller.",
        },
        {
          when: [{ type: "sire", clans: ["malkavian"] }],
          text: "Det sker mellan hyllorna i magasinet under Stadsbiblioteket, där böckerna står som ingen har lånat på hundra år. Signe säger att hon har läst slutet på din historia och att det inte var bra, så hon tänker skriva ett annat. Hennes hand är kall mot din kind. Det sista du hör är henne som räknar, lågt, som för att inte tappa bort sig.",
        },
        {
          when: [{ type: "sire", clans: ["tremere"] }],
          text: "Arvid gör det på laboratoriebänken, med en noggrannhet som är värre än våld. Han säger vad han gör medan han gör det, som en föreläsning, och han antecknar tiden. ”Ingen i Wien har gett mig lov”, säger han, ”så det här är mitt eget arbete.” Det sista du ser är lampan ovanför bänken som slocknar, eller dina ögon.",
        },
        {
          when: [{ type: "sire", clans: ["gangrel"] }],
          text: "Det sker ute på isen, under en himmel så full av stjärnor att den inte ser verklig ut. Jon säger att furstar och hov är något stadsfolk har hittat på. Sedan är han över dig, och det är inte en människas tänder, och isen sjunger under er hela vägen till stranden.",
        },
        {
          when: [{ type: "sire", clans: ["ventrue"] }],
          text: "Hon gör det i biblioteket i huset vid vattnet, efter att ha läst upp ett dokument som du inte får se. ”Furstinnan har inte gett sitt tillstånd”, säger hon, ”och det kommer hon inte att få veta på ett tag. Det är ditt första ansvar.” Hon håller dig som man håller något dyrbart som man redan äger.",
        },
      ],
      next: "forsta-hungern",
      choices: [
        {
          id: "kampa",
          label: "Slåss emot, med allt du har, till det sista.",
          intent: "Ingen tar dig utan att det kostar.",
          effects: [
            { type: "virtue", virtue: "courage" },
            { type: "conviction", key: "ingen-ager-mig" },
            {
              type: "memory",
              key: "s0.forvandlingen",
              title: "Du slogs emot",
              text: "{skapare} tog dig ändå. Men du slogs, och det minns ni båda.",
            },
          ],
        },
        {
          id: "be",
          label: "Säg {band}s namn, om och om igen.",
          intent: "Det sista du tänker på ska vara hen.",
          effects: [
            { type: "virtue", virtue: "conscience" },
            {
              type: "memory",
              key: "s0.forvandlingen",
              title: "{band}s namn",
              text: "Det sista du sa som människa var namnet på {band}. {skapare} har aldrig frågat vem det var.",
            },
          ],
        },
        {
          id: "ta-emot",
          label: "Blunda och låt det ske.",
          intent: "Det här kommer att hända. Du väljer hur du möter det.",
          effects: [
            { type: "virtue", virtue: "self_control" },
            {
              type: "memory",
              key: "s0.forvandlingen",
              title: "Du lät det ske",
              text: "Du blundade. Det var det enda du kunde bestämma över, och du bestämde det.",
            },
          ],
        },
        {
          id: "varfor",
          label: "Fråga varför det blev du.",
          intent: "Om det här ska hända vill du veta varför.",
          effects: [
            { type: "flag", key: "fragade" },
            {
              type: "memory",
              key: "s0.forvandlingen",
              title: "Frågan",
              text: "Du frågade {skapare} varför det blev du. Svaret kom aldrig, eller så hörde du det inte.",
            },
          ],
        },
      ],
    },
    // ---------------------------------------------------------------- Den första tiden
    "forsta-hungern": {
      id: "forsta-hungern",
      act: "forsta-tiden",
      title: "Den första hungern",
      text: "Du vaknar. Det är det första som är fel: att du vaknar, när du minns att du dog. Det andra är hungern. Den är inte som att vara hungrig. Den är som att vara ett hål.",
      variants: [
        {
          when: [{ type: "sire", clans: ["brujah"] }],
          text: "Du vaknar på en madrass i en verkstad på det nedlagda varvet. Det luktar svetslåga och kall olja. Edvin Mård sitter på en pall vid dörren och säger: ”Det är hungern. Den går inte över. Man lär sig att vara arg på rätt saker i stället.” Sedan väntar han på vad du ska göra.",
        },
        {
          when: [{ type: "sire", clans: ["nosferatu"] }],
          text: "Du vaknar i mörker som luktar fukt och gammalt tegel. Någonstans över dig går en spårvagn. Ylva Bäck säger, från ett hörn du inte ser: ”Rör inte ditt ansikte än. Ät först.” Hungern är så stor att du inte frågar varför.",
        },
        {
          when: [{ type: "sire", clans: ["toreador"] }],
          text: "Du vaknar i ett mörkrum. Röda lampan lyser, och på linorna hänger fotografier av dig, tagna de senaste veckorna, utan att du har märkt det. Rafael Sand framkallar ett till. ”Det här är den sista bilden av dig som människa”, säger han. Hungern gör att du inte kan se på den.",
        },
        {
          when: [{ type: "sire", clans: ["ventrue"] }],
          text: "Du vaknar i en säng som är bäddad med strukna lakan, i ett rum med utsikt över Stortorget. Cecilia Hjortsköld har lämnat ett kort på nattduksbordet: ”Ät med omdöme. Allt annat lär vi oss sedan.” Hungern har inget omdöme.",
        },
        {
          when: [{ type: "sire", clans: ["malkavian"] }],
          text: "Du vaknar mellan två bokhyllor i Stadsbibliotekets magasin. Signe Wall läser högt ur en bok du inte ser titeln på, och det hon läser är vad du tänker, i samma ögonblick som du tänker det. ”Hungern talar också”, säger hon och slår igen boken. ”Lyssna inte på allt den säger.”",
        },
        {
          when: [{ type: "sire", clans: ["tremere"] }],
          text: "Du vaknar på en brits i ett laboratorium i gamla Tekniska skolan. Arvid Ekelund antecknar din puls, som inte finns, och skriver något i marginalen. ”Hungern är det första symptomet”, säger han. ”Notera hur den känns. Du kommer att vilja minnas det.”",
        },
        {
          when: [{ type: "sire", clans: ["gangrel"] }],
          text: "Du vaknar under ett lager av jord och granris på Fyrskäret, och det är kallt på ett sätt som inte gör ont längre. Jon Tallqvist står i fyrens dörr och ser ut över isen. ”Hungern är djuret”, säger han. ”Det är inte din fiende. Det är bara ärligare än du.”",
        },
      ],
      next: "det-du-lamnade",
      choices: [
        {
          id: "pasen",
          label:
            "Drick ur påsen som {skapare} har lagt på bordet, och låt bli att tänka på var den kommer ifrån.",
          intent: "Klara natten utan att röra någon.",
          effects: [
            { type: "virtue", virtue: "self_control" },
            {
              type: "memory",
              key: "s0.forsta-blodet",
              title: "Påsen",
              text: "Ditt första blod kom i en påse med en etikett du inte läste. Du vet inte vems det var.",
            },
          ],
        },
        {
          id: "framlingen",
          label: "Gå ut och ta den första människa du ser ensam i en port.",
          intent: "Hungern bestämmer i natt.",
          effects: [
            { type: "humanity", amount: -1 },
            { type: "background", background: "herd" },
            {
              type: "memory",
              key: "s0.forsta-blodet",
              title: "Porten",
              text: "Ditt första blod tog du av en främling i en port i Söderport. Du vet inte hur det gick för hen. Du har inte tagit reda på det.",
            },
          ],
        },
        {
          id: "djuret",
          label: "Gå ner till kajen och ta en av råttorna under lastbryggan.",
          intent: "Allt utom en människa.",
          effects: [
            { type: "flag", key: "djuret" },
            {
              type: "memory",
              key: "s0.forsta-blodet",
              title: "Kajen",
              text: "Ditt första blod var en råtta under lastbryggan vid kaj 4. Du skrattade efteråt, och sedan grät du.",
            },
          ],
        },
        {
          id: "nastan",
          label: "Gå hem till {band}. Du vet inte varför förrän du står utanför dörren.",
          intent: "Du ville se hen en gång till.",
          effects: [
            { type: "tie_state", state: "oroligt" },
            { type: "conviction", key: "aldrig-mot-bandet" },
            {
              type: "memory",
              key: "s0.dorren",
              title: "Dörren",
              text: "Din första natt stod du utanför dörren hos {band} och lyssnade på hens hjärta genom väggen. Du gick därifrån. Det är det svåraste du har gjort.",
            },
          ],
        },
      ],
    },
    "det-du-lamnade": {
      id: "det-du-lamnade",
      act: "forsta-tiden",
      title: "Det du lämnade",
      text: "{band} har ringt elva gånger. Det sista meddelandet är bara andning och sedan: ”Snälla.” Du ser på telefonen tills skärmen slocknar.",
      next: "skaparens-lektion",
      choices: [
        {
          id: "ljuga",
          label: "Ring tillbaka och säg att du har fått ett jobb på natten och inte kan ses på ett tag.",
          intent: "Hålla hen kvar, och borta.",
          effects: [
            { type: "tie_state", state: "tryggt" },
            { type: "ability", ability: "subterfuge" },
            {
              type: "memory",
              key: "s0.logn",
              title: "Den första lögnen",
              text: "Du ljög för {band} om varför ni inte kan ses. Det var lätt, och det är det värsta med det.",
            },
          ],
        },
        {
          id: "forsvinna",
          label: "Låt telefonen ligga. Det är bättre att hen tror att du är död.",
          intent: "Skydda hen genom att inte finnas.",
          effects: [
            { type: "tie_state", state: "forlorat" },
            { type: "humanity", amount: -1 },
            {
              type: "memory",
              key: "s0.tystnaden",
              title: "Tystnaden",
              text: "Du svarade aldrig {band}. Hen sörjer någon som fortfarande går omkring i samma stad.",
            },
          ],
        },
        {
          id: "vaka",
          label: "Svara inte, men gå dit varje natt och se att ljuset tänds.",
          intent: "Finnas nära utan att synas.",
          effects: [
            { type: "tie_state", state: "oroligt" },
            { type: "ability", ability: "stealth" },
            {
              type: "memory",
              key: "s0.fonstret",
              title: "Fönstret",
              text: "Du har stått under fönstret hos {band} varje natt i ett år. Hen vet inte att du ser när ljuset släcks.",
            },
          ],
        },
        {
          id: "sanning",
          label:
            "Träffa hen en kväll och säg så mycket av sanningen som du vågar: att du är sjuk, att det inte går över.",
          intent: "Inte ljuga mer än du måste.",
          effects: [
            { type: "tie_state", state: "oroligt" },
            { type: "virtue", virtue: "conscience" },
            {
              type: "memory",
              key: "s0.sjuk",
              title: "Sjuk",
              text: "Du sa till {band} att du är sjuk och att det inte går över. Hen frågade inte vad det var. Hen tog din hand, och den var kall.",
            },
          ],
        },
      ],
    },
    // ---------------------------------------------------------------- Det du lärde dig
    "skaparens-lektion": {
      id: "skaparens-lektion",
      act: "neonat",
      title: "Skaparens lektion",
      text: "Månaderna går. {skapare} lär dig det du behöver för att överleva. Det mesta är hur man inte syns. Det du lärde dig bäst var något annat.",
      next: "det-du-byggde",
      choices: [
        {
          id: "potence",
          label: "Hur man bryter upp en dörr med handen.",
          when: [{ type: "sire", clans: ["brujah", "nosferatu"] }],
          effects: [{ type: "discipline", discipline: "potence" }],
        },
        {
          id: "celerity",
          label: "Hur man är på andra sidan rummet innan någon har hunnit blinka.",
          when: [{ type: "sire", clans: ["brujah", "toreador"] }],
          effects: [{ type: "discipline", discipline: "celerity" }],
        },
        {
          id: "presence",
          label: "Hur man får ett rum att tystna när man kommer in.",
          when: [{ type: "sire", clans: ["brujah", "toreador", "ventrue"] }],
          effects: [{ type: "discipline", discipline: "presence" }],
        },
        {
          id: "obfuscate",
          label: "Hur man står mitt i en folkmassa och inte finns.",
          when: [{ type: "sire", clans: ["nosferatu", "malkavian"] }],
          effects: [{ type: "discipline", discipline: "obfuscate" }],
        },
        {
          id: "animalism",
          label: "Hur man talar med det som lever i mörkret under staden.",
          when: [{ type: "sire", clans: ["nosferatu", "gangrel"] }],
          effects: [{ type: "discipline", discipline: "animalism" }],
        },
        {
          id: "auspex",
          label: "Hur man ser det människor försöker dölja.",
          when: [{ type: "sire", clans: ["toreador", "malkavian", "tremere"] }],
          effects: [{ type: "discipline", discipline: "auspex" }],
        },
        {
          id: "dominate",
          label: "Hur man säger något så att det blir gjort.",
          when: [{ type: "sire", clans: ["ventrue", "tremere"] }],
          effects: [{ type: "discipline", discipline: "dominate" }],
        },
        {
          id: "fortitude",
          label: "Hur man tar emot ett slag och står kvar.",
          when: [{ type: "sire", clans: ["ventrue", "gangrel"] }],
          effects: [{ type: "discipline", discipline: "fortitude" }],
        },
        {
          id: "dementation",
          label: "Hur man säger något som får en annan att höra det man själv hör.",
          when: [{ type: "sire", clans: ["malkavian"] }],
          effects: [{ type: "discipline", discipline: "dementation" }],
        },
        {
          id: "thaumaturgy",
          label: "Hur blodet går att läsa, och skriva i.",
          when: [{ type: "sire", clans: ["tremere"] }],
          effects: [{ type: "discipline", discipline: "thaumaturgy" }],
        },
        {
          id: "protean",
          label: "Hur man ser i mörker, och vad händerna kan bli.",
          when: [{ type: "sire", clans: ["gangrel"] }],
          effects: [{ type: "discipline", discipline: "protean" }],
        },
      ],
    },
    "det-du-byggde": {
      id: "det-du-byggde",
      act: "neonat",
      title: "Det du byggde",
      text: "Ett år i staden som vampyr, utan att furstinnan vet om dig. Du har klarat dig. Det är inte {skapare}s förtjänst. Vad är det som har burit dig?",
      variants: [
        {
          when: [{ type: "sire", clans: ["malkavian"] }],
          text: "Ett år i staden som vampyr, utan att furstinnan vet om dig. Signe Wall har lärt dig att läsa staden: affischerna som någon river ner, ljuset som tänds i fel fönster, det folk säger två gånger. Det är inte hennes förtjänst att du har klarat dig. Vad är det som har burit dig?",
        },
        {
          when: [{ type: "sire", clans: ["tremere"] }],
          text: "Ett år i staden som vampyr, utan att furstinnan vet om dig och utan att Arvid Ekelunds överordnade vet om dig heller. Han säger att det är det farligaste av de två. Du har klarat dig. Vad är det som har burit dig?",
        },
        {
          when: [{ type: "sire", clans: ["gangrel"] }],
          text: "Ett år i staden som vampyr, utan att furstinnan vet om dig. Jon Tallqvist gick ut på isen i mars och har inte kommit tillbaka. Du har klarat dig ändå. Vad är det som har burit dig?",
        },
      ],
      next: "varfor-nu",
      choices: [
        {
          id: "flocken",
          label: "Några människor som inte vet vad du är, men som du kan gå till när hungern kommer.",
          intent: "Blod utan att jaga.",
          effects: [
            { type: "background", background: "herd" },
            { type: "ability", ability: "streetwise" },
          ],
        },
        {
          id: "kontakterna",
          label: "Folk som berättar saker för dig: en vakt, en taxichaufför, en kvinna på pantbanken.",
          intent: "Veta före andra.",
          effects: [
            { type: "background", background: "contacts" },
            { type: "ability", ability: "alertness" },
          ],
        },
        {
          id: "pengarna",
          label: "Pengar som du flyttade innan du dog, så att ingen kunde fråga var de tog vägen.",
          intent: "Ha råd med det andra måste be om.",
          effects: [
            { type: "background", background: "resources" },
            { type: "ability", ability: "finance" },
          ],
        },
        {
          id: "magasinet",
          label:
            "Stadsbibliotekets magasin, där Signe Wall lät dig läsa det ingen annan har lånat på hundra år.",
          intent: "Veta det staden har glömt.",
          when: [{ type: "sire", clans: ["malkavian"] }],
          effects: [
            { type: "background", background: "mentor" },
            { type: "ability", ability: "occult" },
          ],
        },
        {
          id: "laboratoriet",
          label: "Arvid Ekelunds laboratorium, och hans anteckningar om vad blodet gör när man värmer det.",
          intent: "Förstå vad du har blivit, på papper.",
          when: [{ type: "sire", clans: ["tremere"] }],
          effects: [
            { type: "background", background: "mentor" },
            { type: "ability", ability: "academics" },
          ],
        },
        {
          id: "skaret",
          label: "Fyrskäret, och vägen över isen dit ingen följer efter.",
          intent: "Ha ett ställe utanför staden när staden blir för trång.",
          when: [{ type: "sire", clans: ["gangrel"] }],
          effects: [
            { type: "background", background: "domain" },
            { type: "ability", ability: "survival" },
          ],
        },
        {
          id: "namnet",
          label: "Ett annat namn, med papper, en lägenhet och en historia som håller.",
          intent: "Finnas utan att vara den som dog.",
          effects: [
            { type: "background", background: "alternate_identity" },
            { type: "ability", ability: "subterfuge" },
          ],
        },
      ],
    },
    // ---------------------------------------------------------------- Till hovet
    "varfor-nu": {
      id: "varfor-nu",
      act: "vinterhamn",
      title: "Varför nu",
      text: "Det har gått ett år. Snön har kommit till Vinterhamn igen. Furstinnan Agnes Wrede vet fortfarande inte att du finns, och det kan inte fortsätta så.",
      next: "END",
      choices: [
        {
          id: "forsvunnen",
          label: "{skapare} kom inte tillbaka en natt. Du går till hovet för att ingen annan står för dig.",
          intent: "Få veta vad som hände med {skapare}.",
          effects: [{ type: "reason", key: "forsvunnen" }],
        },
        {
          id: "skickad",
          label: "{skapare} säger att det är dags, och att du inte får säga vem som gjorde dig.",
          intent: "Göra din skapares vilja, eller få veta varför.",
          effects: [{ type: "reason", key: "skickad" }],
        },
        {
          id: "lamnade",
          label: "Du har lämnat {skapare}. Du har bara dig själv och det du har byggt.",
          intent: "Bli något eget, utan någon som äger dig.",
          effects: [{ type: "reason", key: "lamnade" }],
        },
        {
          id: "jagad",
          label: "Sheriffen frågar efter en okänd vampyr. Det är bättre att komma själv än att bli hämtad.",
          intent: "Komma till hovet innan hovet kommer till dig.",
          effects: [{ type: "reason", key: "jagad" }],
        },
      ],
    },
  },
};
