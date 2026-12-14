/**
 * Giovannikrönikan, del II, akt III: Gnistan, andra delen (G9). London 30 och 31 augusti 1666. Värdshuset Rosewood
 * och Joseph Gaiman, prins Mithras och Justitiarien Violetta, häxjägargeneralen och servitrisen Rose, och sedan
 * staden: Elysium på Kungens teater, Giovannis kvarter på Lombard Street, krogen Röda björnen där Hittebarnen
 * håller till, Andre Mallottes hus på Strand med en bur i källaren, en natt på vakt utanför hans hus, och Valerius
 * utbrända fristad där någon som kallar sig Ambrogino väntar.
 *
 * Texten är skriven på nytt nära boken. Mordet på Gangrelbarnet skildras med skändningen. Catherine är en ung
 * kvinna och den döda i Roses bur är en vuxen fånge: inga barn som offer.
 */
import type { Condition, Story } from "../../../rules-engine/src/index.ts";

const ej = (key: string): Condition => ({ type: "flag", key: `europa.l-${key}`, value: false });
const gjort = (key: string) => ({ type: "flag" as const, key: `europa.l-${key}`, value: true });
const tillbaka = "staden";

export const LONDON: Story = {
  id: "london-1666",
  version: 1,
  era: "1666",
  locked: true,
  title: "London",
  teaser: "En död arkont, en prins som vill ha svar och en lärd som kan läsa kaldeiska.",
  type: "personal",
  register: "private",
  area: "london",
  themes: ["violence", "harassment"],
  hours: 0,
  cooldown: "once",
  requires: [
    { type: "flag", key: "europa.akt3-london" },
    { type: "flag", key: "europa.akt3-finalen", value: false },
  ],
  entry: "rosewood",
  nodes: {
    rosewood: {
      id: "rosewood",
      present: ["Charles Robin", "Joseph Gaiman"],
      text: "Värdshusets dörr står öppen. Värden, en sömnig man som heter Charles Robin, kommer ut från sitt bakrum när du knackar på disken. Rosewood är rent, osmyckat, för köpmän. Han ser på dina kläder och bestämmer sig för att du är en köpman som de andra. I krogen sitter bara en gäst, en ung Ventrue som heter Joseph Gaiman, och han har väntat på Lester Vance. Han känner igen dig. Han frågar var Vance är.",
      notices: [
        {
          when: [{ type: "legacy", key: "giovanni-2:kaldeiska-bladet" }],
          text: "Bladet från Trastevere ligger i din innerficka. Kvinnan med vingar i marginalen ser på dig varje gång du tar fram det.",
        },
        {
          when: [{ type: "count", prefix: "europa.rykte.", min: 2 }],
          text: "Det har talats om dig på vägen hit, i Rom och i passet. Värden på Rosewood vet ditt namn innan du har sagt det.",
        },
        {
          when: [{ type: "legacy", key: "giovanni-2:roderigo-lever" }],
          text: "Roderigo kör din vagn genom Londons gator, gammal men med stadiga händer, och han svär på spanska åt varenda kusk som inte viker undan.",
        },
        {
          when: [{ type: "flag", key: "europa.vaulderie-skuld" }],
          text: "Det ligger ett brev åt dig hos värden, utan sigill. Julian Sanders är i London och behöver ett tak över huvudet en natt, och han påminner dig om skålen i klostret. Hjälp när en av oss kallar, skriver han. Nu kallar jag.",
        },
      ],
      variants: [
        {
          when: [{ type: "estate", estates: ["adel"] }],
          text: "Värdshusets dörr står öppen. Värden, en sömnig man som heter Charles Robin, kommer ut från sitt bakrum när du knackar på disken. Han ser dina kläder och bugar sig djupare än han behöver. Rosewood är rent och osmyckat, för köpmän, och han ber om ursäkt för enkelheten. Han tänker bygga ut, berättar han, och han söker delägare. I krogen sitter bara en gäst, en ung Ventrue som heter Joseph Gaiman, och han har väntat på Lester Vance. Han känner igen dig. Han frågar var Vance är.",
        },
      ],
      choices: [
        {
          id: "sanning",
          label: "Berätta vad som hände på vägen.",
          intent: "Säga sanningen till den som väntade på honom.",
          outcomes: {
            auto: {
              next: "prinsen",
              text: "Han ser skakad ut och säger att du måste träffa prinsen, genast. Prinsen förklarar allt, säger han, och mer säger han inte.",
              effects: [{ type: "legacy", key: "giovanni-2:berattade-om-vance" }],
            },
          },
        },
        {
          id: "neka",
          label: "Säg att du inte vet vem Vance är.",
          intent: "Inte bli indragen i något du inte förstår.",
          outcomes: {
            auto: {
              next: "prinsen",
              text: "Han släpper ämnet. En halvtimme senare står prinsens män i dörren, ledda av en rödhårig Ventrue med en smal värja och en jättelik man med blodfläckar på skjortan. De ”eskorterar” dig.",
              effects: [{ type: "legacy", key: "giovanni-2:nekade-till-vance" }],
            },
          },
        },
        {
          id: "julian",
          label: "Ge Julian Sanders tak över huvudet i natt, som skålen i klostret kräver.",
          intent: "Hålla ett löfte du gav med blod, och ta det som följer med.",
          requires: [{ type: "legacy", key: "giovanni-2:delade-vaulderien" }],
          outcomes: {
            auto: {
              next: "prinsen",
              text: "Han kommer strax efter midnatt med blod på manschetten som inte är hans eget, och han kysser din hand som om ni vore på bal. Han säger inte vad han har gjort. Han sover i din garderob med dörren stängd och är borta före gryningen. På morgonen hittar Charles Robin en död vaktkarl två gator bort. Mithras folk kommer att fråga runt, och några av dem kommer att fråga om dig.",
              effects: [{ type: "legacy", key: "giovanni-2:gav-julian-tak" }],
            },
          },
        },
        {
          id: "julian-nej",
          label: "Låt brevet ligga, och låt Julian Sanders klara sig själv.",
          intent: "Inte binda dig vid Sabbat i en stad där prinsen redan ser på dig.",
          requires: [{ type: "legacy", key: "giovanni-2:delade-vaulderien" }],
          outcomes: {
            auto: {
              next: "prinsen",
              text: "Du bränner brevet i Charles Robins kamin. Två nätter senare ser du Julian på andra sidan en gata, med ett nytt sår i ansiktet. Han lyfter på hatten, långsamt, och han ler inte.",
              effects: [{ type: "legacy", key: "giovanni-2:nekade-julian" }],
            },
          },
        },
      ],
    },
    prinsen: {
      id: "prinsen",
      present: ["Prins Mithras", "Valerius", "Geoffrey Leigh", "Violetta"],
      text: "Mithras herresäte ligger på Strand ned mot Themsen, praktfullt utan att vara slösande, med jakttroféer från många länder och vapen på väggarna. Prinsen står mitt i rummet och ser på dig utan att blinka. Han är medellång, med en krigares kropp, ovanligt mörk för en vampyr, med axellångt mörkt hår och leriga stövlar till sin jaktuniform. Runt honom finns tre. Valerius, rödhårig med kortklippt skägg. Geoffrey Leigh, lång och muskulös som ett kattdjur redo att hoppa, i slitna reskläder med blod på skjortan. Och en kvinna i en lila klänning efter senaste Parismodet, spansk, en av de vackraste du någonsin sett, med violetta ögon och ett varmt leende. Gaiman viskar i prinsens öra. Prinsen frågar ut dig om Vance, hårt.",
      variants: [
        {
          when: [{ type: "legacy", key: "giovanni-2:tog-vances-medaljong" }],
          text: "Mithras herresäte ligger på Strand ned mot Themsen, med jakttroféer och vapen på väggarna. Prinsen står mitt i rummet och ser på dig utan att blinka: medellång, en krigares kropp, mörk, leriga stövlar. Runt honom finns Valerius, Geoffrey Leigh, och en kvinna i lila efter Parismodet, spansk, med violetta ögon. Du har sett hennes ansikte förut. Det sitter i medaljongen i din ficka, och det satt i valben på Havsmånens för. Gaiman viskar i prinsens öra. Prinsen frågar ut dig om Vance, hårt.",
        },
      ],
      choices: [
        {
          id: "lyda",
          label: "Svara på allt, sant och undergivet.",
          intent: "Få prinsen att lita på dig.",
          outcomes: { auto: { next: "violetta" } },
        },
        {
          id: "trotsa",
          label: "Säg att du inte är skyldig honom några svar.",
          intent: "Inte låta en främmande prins behandla dig som en tjänare.",
          outcomes: {
            auto: {
              next: "violetta",
              text: "Han exploderar. Han hotar med allt från solen till kedjor, och det är tydligt att han menar varje ord. Det slutar med att du svarar ändå. Han kommer inte att glömma tonen.",
              effects: [{ type: "legacy", key: "giovanni-2:trotsade-mithras" }],
            },
          },
        },
      ],
    },
    violetta: {
      id: "violetta",
      present: ["Violetta", "Prins Mithras"],
      text: "Kvinnan i lila ställer egna frågor, nådigt, med en röst som finaste sammet med järn under. Hon frågar var du kommer ifrån, och några frågor kommer obehagligt nära en vår i Karpaterna för länge sedan, fast hon nämner inga namn. Du förstår att hon läser dina tankar medan du talar. Prinsen frågar om din lojalitet mot Camarillan. En fiende till Camarillan är i London, säger han, men varken han eller hon vet vem. Om du nämner Ambrogino lyssnar han, men säger att det inte är den fienden han menar.",
      variants: [
        {
          when: [{ type: "legacy", key: "giovanni-1:sag-marianna" }],
          text: "Kvinnan i lila ställer egna frågor, nådigt, med en röst som finaste sammet med järn under. Några frågor kommer obehagligt nära en vår i Karpaterna. När du börjar berätta mer än du tänkt avbryter hon dig mjukt: ”Tyst, mina små hönor. Nu är inte tiden att tala om sådant.” Orden och tonfallet är någon annans. Du har hört dem förut, i en borg, från en gammal kvinna med ett ägg. Durga Syn. Prinsen märker ingenting. Han frågar om din lojalitet mot Camarillan. En fiende till Camarillan är i London, säger han, och det är inte Ambrogino.",
        },
      ],
      choices: [
        {
          id: "lojal",
          label: "Svara att du är lojal mot Camarillan.",
          intent: "Få prinsens hjälp, och hans tålamod.",
          outcomes: {
            auto: {
              next: "hopkins",
              text: "Han blir lite mjukare, och en tjänare bär in en bägare åt dig. Han värvar dig att leta efter fienden, med morötter och piskor i lika delar. Violetta lovar dig en fristad nästa natt. Om du frågar efter Mallotte ger prinsens tjänare dig hans adress, och prinsen varnar: Mallotte är medlem av Camarillan med god ställning och får inte trakasseras. Du är tillbaka på Rosewood en kvart före gryningen, i ett rum utan fönster.",
              effects: [
                { type: "blood", amount: 3 },
                { type: "legacy", key: "giovanni-2:lovade-mithras-lojalitet" },
              ],
            },
          },
        },
        {
          id: "egen",
          label: "Säg att du tjänar dig själv.",
          intent: "Vara ärlig, även här.",
          outcomes: {
            auto: {
              next: "hopkins",
              text: "Han hotar med döden om du inte tar på dig att leta efter fienden. Du tar på dig det. Violetta ler som om hon tyckte om svaret. Mallottes adress får du ändå, med samma varning. Du är tillbaka på Rosewood en kvart före gryningen.",
              effects: [{ type: "legacy", key: "giovanni-2:tjanar-sig-sjalv" }],
            },
          },
        },
      ],
    },
    hopkins: {
      id: "hopkins",
      present: ["Rose", "Dr Hopkins", "Joseph Gaiman"],
      text: "Nästa kväll är krogen full av köpmän som sjunger för högt och tar för sig av servitriserna, en hand på en höft här, ett grepp om en handled där, och ingen säger något för att ingen någonsin har sagt något. Rose bär brickor mellan borden med blicken i golvet och axlarna uppdragna. När en kryddhandlare drar henne ner i knät tar hon sig loss utan ett ljud. Sedan slås dörrarna upp. Doktor Hopkins, häxjägargeneralen, kommer in med lera på stövlarna och sot på manschetterna. Han har haft en lång dag: två kvinnor i snaran, två på bålet och en som erkände allt han ville när han hade hållit hennes fötter över glöden. Han vill ha öl. I stället får han hett kaffe i ansiktet. Rose skriker att han hängde hennes far, och hon går på honom med naglarna. ”Känner jag er, unga dam?” frågar han med kaffe droppande från hakan och ett tunt leende. Hans följe har redan börjat viska ordet häxa.",
      choices: [
        {
          id: "halla",
          label: "Håll fast Rose innan hon gör det värre.",
          intent: "Rädda henne från pöbeln, även mot hennes vilja.",
          outcomes: {
            auto: {
              next: tillbaka,
              text: "Gaiman kommer in i samma ögonblick, ber Hopkins om ursäkt med en röst som gör folk benägna att hålla med, avskedar Rose och leder ut henne. Allmänt skratt. Hopkins är blidkad. Efteråt berättar Gaiman: hennes far var kyrkoherde i Ludgate och hängdes under pesten. Gaiman var skyldig honom en tjänst. Han avskedade henne för att rädda henne från pöbeln. Hopkins får inte röras, på prinsens order: varför skapa martyrer?",
              effects: [{ type: "legacy", key: "giovanni-2:holl-fast-rose" }],
            },
          },
        },
        {
          id: "skramma",
          label: "Ställ dig mellan Rose och Hopkins och låt honom se vad du är.",
          intent: "Skydda henne, och få honom att gå.",
          roll: { pool: ["attributes.manipulation", "abilities.intimidation"], difficulty: 6 },
          outcomes: {
            success: {
              next: tillbaka,
              text: "Han är bara en människa. Han backar, och sedan går han, och krogen skrattar nervöst bakom honom. Rose ser på dig som om hon inte vet vad du är. Gaiman ser på dig som om han vet precis. ”Han kommer att bli värre av det här”, säger han. Han har rätt.",
              effects: [
                { type: "legacy", key: "giovanni-2:skramde-hopkins" },
                {
                  type: "affected",
                  person: "Rose",
                  key: "europa.rose-hopkins",
                  kind: "hjalp",
                  place: "rosewood",
                  note: "Rose stod kvar i krogen när häxjägaren gick, och ingen hann säga ordet häxa högt.",
                },
              ],
            },
            failure: {
              next: tillbaka,
              text: "Han ser på dig och ler, och hans män ser också på dig. Gaiman ingriper och ber om ursäkt för er båda. Rose avskedas och leds ut. Hopkins följe tittar efter dig när du går.",
              effects: [{ type: "legacy", key: "giovanni-2:hopkins-sag-mig" }],
            },
          },
        },
        {
          id: "se",
          label: "Se på från ditt bord.",
          intent: "Inte bli inblandad i något som inte rör dig.",
          outcomes: {
            auto: {
              next: tillbaka,
              text: "Gaiman kommer in, ber om ursäkt med en röst som gör folk benägna att hålla med, avskedar Rose och leder ut henne. Skratt i krogen. Det är först senare du får höra varför: hennes far, kyrkoherden i Ludgate, hängdes under pesten.",
            },
          },
        },
        {
          id: "presence",
          label: "Låt hela värdshuset vända sig mot häxjägaren.",
          intent: "Göra honom till den som rummet fruktar, i stället för Rose.",
          requires: [{ type: "trait", ref: "disciplines.presence", min: 1 }],
          roll: { pool: ["attributes.charisma", "disciplines.presence"], difficulty: 7 },
          outcomes: {
            success: {
              next: "staden",
              text: "Du säger ingenting. Du låter bara rummet känna det du känner för honom. Folk drar sig undan Hopkins som från en spetälsk, och han ställer ner sin öl och går. Rose ser på dig som om hon inte vet om hon ska tacka dig eller vara rädd.",
              effects: [
                { type: "blood", amount: -1 },
                { type: "legacy", key: "giovanni-kraft:london-hopkins-presence" },
              ],
            },
            failure: {
              next: "staden",
              text: "Rummet vänder sig, men åt fel håll. Det är dig de ser på nu, med den sortens rädsla som Hopkins lever av. Han ler. Han har hittat någon som är värd att fråga ut.",
              effects: [{ type: "blood", amount: -1 }],
            },
          },
        },
      ],
    },

    staden: {
      id: "staden",
      text: "London har förlorat var sjätte människa till pesten det senaste året. Staden är fortfarande mest trähus med halmtak innanför den gamla muren, trånga gränder och råttor. Men kaffe har kommit hit, salonger öppnar på Strand och vid Piazza, och adeln har återvänt. Häxjägaren rider med sin pöbel. Någonstans i staden finns en fiende som prinsen inte kan namnge och en Giovanni som ingen har sett. Klockan är tio på kvällen.",
      // Klockan går medan rollen letar (redaktionella genomgången: samma navtext med klockan tio efter midnatt).
      variants: [
        {
          when: [{ type: "count", prefix: "europa.l-", min: 4 }],
          text: "Det är efter midnatt nu. Krogarna stänger, och de som är ute på gatorna har skäl att vara det. Häxjägarens pöbel har gått hem, men ljusen brinner fortfarande hos Mallotte på Strand. Det är inte många timmar kvar till gryningen, och du hinner inte allt.",
        },
        {
          when: [{ type: "count", prefix: "europa.l-", min: 2 }],
          text: "Klockan är närmare midnatt. London tunnas ut: kaffehusen stänger, och lyktbärarna går hem. Häxjägaren rider fortfarande med sin pöbel någonstans bortåt Ludgate. Någonstans i staden finns en fiende som prinsen inte kan namnge, och natten räcker inte till att leta överallt.",
        },
      ],
      choices: [
        {
          id: "elysium",
          label: "Gå till Kungens teater på Drury Lane, dit Justitiarien har bett dig komma.",
          intent: "Höra vad Violetta vet, och vad hon vill.",
          requires: [ej("elysium")],
          outcomes: { auto: { next: "elysium", effects: [gjort("elysium")] } },
        },
        {
          id: "lombard",
          label: "Gå till de venetianska bankhusen på Lombard Street.",
          intent: "Leta efter Ambrogino där Giovanni gör affärer.",
          requires: [ej("lombard")],
          outcomes: { auto: { next: "gillespi", effects: [gjort("lombard")] } },
        },
        {
          id: "bjornen",
          label: "Gå till krogen Röda björnen.",
          intent: "Höra vad stadens lägre kretsar vet.",
          requires: [ej("bjornen")],
          outcomes: { auto: { next: "bjornen", effects: [gjort("bjornen")] } },
        },
        {
          id: "mallotte",
          label: "Gå till Andre Mallottes hus på Strand.",
          intent: "Hitta den som kan läsa det som stals.",
          requires: [ej("mallotte")],
          outcomes: { auto: { next: "mallotte", effects: [gjort("mallotte")] } },
        },
        {
          id: "vakta",
          label: "Håll vakt utanför Mallottes hus resten av natten.",
          intent: "Se vem mer som söker upp honom.",
          requires: [{ type: "flag", key: "europa.l-mallotte" }, ej("vakt")],
          outcomes: { auto: { next: "vakten", effects: [gjort("vakt")] } },
        },
        {
          id: "rose",
          label: "Leta upp Rose.",
          intent: "Se var hon har tagit vägen, och vad hon behöver.",
          requires: [
            {
              type: "any",
              of: [
                { type: "flag", key: "europa.rose" },
                { type: "flag", key: "europa.rose-ensam" },
              ],
            },
            ej("sang"),
          ],
          outcomes: { auto: { next: "sangen", effects: [gjort("sang")] } },
        },
        {
          id: "fragmentet",
          label: "Försök knäcka chiffret i Mallottes papper.",
          intent: "Läsa det Ambrogino har jagat över halva Europa.",
          requires: [{ type: "flag", key: "europa.lilith" }, ej("chiffer")],
          outcomes: { auto: { next: "chiffret", effects: [gjort("chiffer")] } },
        },
        {
          id: "valerius",
          label: "Svara på prinsens bud: Valerius är försvunnen.",
          intent: "Göra det prinsen ber om.",
          requires: [ej("valerius")],
          outcomes: { auto: { next: "valerius", effects: [gjort("valerius")] } },
        },
        {
          id: "vidare",
          label: "Gå till Justitiarien med det du vet.",
          intent: "Låta dem som har makten här ta det härifrån.",
          outcomes: {
            auto: {
              next: "END",
              text: "Skådespelaren med nyckeln släpper in dig genom scendörren. Violetta ser upp från ett brev, och hennes leende kommer en sekund för sent.",
              effects: [{ type: "flag", key: "europa.akt3-finalen", value: true }, { type: "release" }],
            },
          },
        },
      ],
    },

    elysium: {
      id: "elysium",
      present: ["Violetta", "Geoffrey Leigh"],
      text: "Kungens teater på Drury Lane byggdes efter Cromwells död. Adeln ser en ny pjäs av Molière, som är en av Violettas favoriter. En skådespelare släpper in dig genom scendörren med en utsmyckad nyckel, till ett orangeri bakom scenen fullt av växter och tavlor, där fyra musiker spelar och bärnstensfärgade lampor lyser. Justitiarien tar emot dig varmt och frågar om du behöver något. Geoffrey Leigh står tyst bredvid och ser ointresserad ut. Sedan ställer hon samma frågor som i går, och ber dig bara säga sanningen.",
      choices: [
        {
          id: "sanning",
          label: "Berätta allt: Grundarna, Rom, klostret, Ambrogino.",
          intent: "Få en mäktig bundsförvant med sanningen.",
          outcomes: {
            auto: {
              next: tillbaka,
              text: "Hon lyssnar med intresse och ställer skarpa följdfrågor. Fienden prinsen talar om känner hon inte, säger hon, men Ambrogino och Giovanni är en stor del av det här, och mordet på Vance kan ha beställts av den andra fienden. Hon kan inte bli direkt inblandad, men du kan nå henne genom skådespelaren. Hon varnar för Mallotte: han är farligare än han verkar, men får ändå inte röras. Börja leta efter Ambrogino vid bankhusen på Lombard Street. När du går visar Leigh ut dig och berättar att han äger Havsmånen.",
              effects: [{ type: "legacy", key: "giovanni-2:violettas-bundsforvant" }],
            },
          },
        },
        {
          id: "ljuga",
          label: "Säg så lite som möjligt.",
          intent: "Inte lägga allt i händerna på någon du inte känner.",
          outcomes: {
            auto: {
              next: tillbaka,
              text: "Hon suckar och berättar själv, melodramatiskt, vad du gjorde i Karpaterna och efteråt, med några hål här och där. Hon berömmer din flit och försäkrar att inga fler lögner behövs. Hon är bundsförvant till Durga Syn, säger hon, och tror som Durga Syn att du har en roll att spela i något som pågår. Var Durga Syn är nu vet hon inte. Hon ger dig samma varning om Mallotte och samma tips om Lombard Street.",
              effects: [{ type: "legacy", key: "giovanni-2:violetta-kande-till-del-i" }],
            },
          },
        },
        {
          id: "medaljongen",
          label: "Ge henne Vances medaljong och diktbok.",
          intent: "Lämna det han bar till den han bar det för.",
          requires: [{ type: "item", key: "vances-medaljong" }],
          outcomes: {
            auto: {
              next: tillbaka,
              text: "Hon blir stilla, och vemodig. Hon tackar dig, och det låter som om hon menar det mer än något annat hon sagt. Sedan berättar hon det du behöver: Ambrogino och Giovanni är en stor del av det här, Mallotte är farligare än han verkar, och du bör börja vid bankhusen på Lombard Street. Du har en mäktig bundsförvant nu, om än en nyckfull.",
              effects: [
                { type: "item", key: "vances-medaljong", drop: true },
                { type: "legacy", key: "giovanni-2:gav-violetta-medaljongen" },
                { type: "legacy", key: "giovanni-2:violettas-bundsforvant" },
              ],
            },
          },
        },
      ],
    },

    gillespi: {
      id: "gillespi",
      present: ["Gillespi"],
      notices: [
        {
          when: [{ type: "flag", key: "europa.mario-besked" }],
          text: "Han vet att du kommer från Basel. Han säger det inte, men han nämner Mario, som om han ville se om du rodnar. Någon har läst dina tre rader.",
        },
        {
          when: [{ type: "flag", key: "europa.mario-falsk" }],
          text: "Han har väntat dig en vecka senare. Det syns på honom, och det ger dig en stund.",
        },
        {
          when: [{ type: "flag", key: "europa.mario-avbojt" }],
          text: "Han har hört att du sa nej till hans kusin i Rom. Det gör honom inte vänligare, men det gör honom försiktigare.",
        },
      ],
      text: "Lombard Street är det italienska köpmanskvarteret: ett bankhus, ett handelshus med lager vid Themsen, ett kontor och krogen Röda björnen, allt Giovannis, och allt här på prinsens nåd. Den som leder affärerna heter Gillespi. När du frågat tillräckligt länge möter han dig i lagret med hela sitt följe och fem tungt beväpnade ghouler. Det är kallt där inne på ett sätt som inte har med vädret att göra. Han är en stilig ung man, svarthårig och slätrakad, klädd som en framgångsrik köpman, med en intensiv min. Du har inget här att göra, säger han, artigt och bestämt. Han känner till en Ambrogino, men han är inte i staden.",
      choices: [
        {
          id: "ga",
          label: "Gå, och låt honom tro att du trodde honom.",
          intent: "Inte starta ett slagsmål som väcker halva staden.",
          outcomes: {
            auto: {
              next: tillbaka,
              text: "”Vi behöver inte ta till våld”, säger han när du går. ”Vi kan lösa våra olikheter som civiliserade män.” Han ser lättad ut. Han ljög, och ni vet det båda.",
              effects: [{ type: "legacy", key: "giovanni-2:motte-gillespi" }],
            },
          },
        },
        {
          id: "pressa",
          label: "Pressa honom, med våld om det behövs.",
          intent: "Få sanningen ur honom.",
          roll: { pool: ["attributes.strength", "abilities.brawl"], difficulty: 7 },
          outcomes: {
            success: {
              next: tillbaka,
              text: "Det blir högljutt och människor tittar ut genom fönstren längs gatan. Gillespi flyr genom en hemlig gång i väggen, och ghoulerna du får tag i vet bara en sak: Ambrogino är i staden. Ingen av dem har sett honom.",
              effects: [
                { type: "exposure", amount: 1 },
                { type: "legacy", key: "giovanni-2:slogs-i-giovannis-lager" },
              ],
            },
            failure: {
              next: tillbaka,
              text: "Fem ghouler är fler än du trodde. Du tar dig ut med blod i munnen och halva gatan vaken.",
              effects: [
                { type: "blood", amount: -2 },
                { type: "exposure", amount: 1 },
                { type: "legacy", key: "giovanni-2:slogs-i-giovannis-lager" },
              ],
            },
          },
        },
      ],
    },

    bjornen: {
      id: "bjornen",
      present: ["Catherine", "Tobias Leveler", "Snee"],
      text: "Röda björnen är en högljudd herrklubb, full till två på natten. Inte alla gäster är herrar; Londons slödder kommer hit för att festa. Huvudattraktionen är björnhetsen: en björn kedjad vid en påle i en grop, och en flock hundar som släpps lös. Det hetsas råttor också, och tuppar fäktas. Publiken står på läktare och skriker efter blod. Ägaren är en av Gillespis torpeder. Tre av gästerna är av ditt slag: en stor, långsam man med ovårdat skägg och daglönarkläder; en liten ung kvinna i spetsar som ser mycket yngre ut än hon är; och en flintskallig, mörk man med pipskägg som grimaserar, eller ler. De känner igen dig och väntar på att du ska ta första steget.",
      choices: [
        {
          id: "tala",
          label: "Bjud dem på något och prata.",
          intent: "Höra hur London ser ut nerifrån.",
          outcomes: {
            auto: {
              next: tillbaka,
              text: "De kallar sig Hittebarnen, övergivna av sina skapare, provisoriska medlemmar av Camarillan och illa behandlade av den. Snee är en engelsk patriot som berättar långa historier om sina hjältedåd för kronan; han hade en målning av sig själv med drottning Elizabeth, säger han, men han tappade den. Tobias minns Levellers och de stora nätterna då soldaterna krävde räkenskap av en tyrann. Catherine är hjärnan. Hon vill följa med dig, om hon får. Om Giovanni säger de ingenting, och du förstår att det är för att de inte får.",
              effects: [{ type: "legacy", key: "giovanni-2:motte-hittebarnen" }],
            },
          },
        },
        {
          id: "se",
          label: "Se på dem med andra ögon.",
          intent: "Förstå vad de döljer.",
          requires: [{ type: "trait", ref: "disciplines.auspex", min: 1 }],
          roll: { pool: ["attributes.perception", "abilities.empathy"], difficulty: 7 },
          outcomes: {
            success: {
              next: tillbaka,
              text: "Alla tre är rädda, och inte för dig. Den stora mannen bär på en sorg som ruttnat till mardrömmar. Kvinnan i spetsar hatar nästan allt, utom de två andra. Och alla tre bär samma skuld, mörk och färsk: något de gjort tillsammans, som någon annan vet om.",
              effects: [{ type: "legacy", key: "giovanni-2:sag-hittebarnens-skuld" }],
            },
            failure: {
              next: tillbaka,
              text: "De är vänliga och tomma, och du får inte grepp om dem. Catherine ler mot dig hela kvällen.",
            },
          },
        },
      ],
    },

    mallotte: {
      id: "mallotte",
      present: ["Andre Mallotte", "Freia", "Frigga"],
      text: "En tjänare släpper in dig. Mallotte sitter i sitt arbetsrum, inrett med smak på kontinentalt vis, över en latinsk översättning av Thukydides. Han är kort och osund att se på, med en hy som något under en sten i en mosse, näbbnäsa, gula ruttna huggtänder, långt svart hår med vita strån och flint på hjässan; han bär en lärds långa dräkt, pincené och en käpp med ett galthuvud. Hos honom finns två vackra blonda tvillingar som porslinsdockor, Freia och Frigga, som låtsas inte förstå engelska. Han är artig. Han har aldrig hört talas om någon Ambrogino, och han säger det övertygande. Kaldeiska kan han, stolt. Han bjuder blod som han kallar ”pikant och oskuldsfullt”, pratar antik historia, och frågar om du tycker om att jaga.",
      choices: [
        {
          id: "jakt",
          label: "Svara att du gärna jagar, och se vart han vill komma.",
          intent: "Få honom att visa vad han döljer.",
          outcomes: {
            auto: {
              next: "mallotte-lukten",
              text: "Han lyser upp och talar försiktigt om ett sällskap, Karmosinbacchanalen, för uttråkade aristokrater som jagar för nöjes skull. Bytet tillhandahålls. Han nämner inte vad bytet är, men du förstår ändå. Det är vårt slag: unga klanlösa, anarker. Hertigparet Amber är veckans gäster, och de vill ha större byten.",
              effects: [{ type: "legacy", key: "giovanni-2:hord-om-bacchanalen" }],
            },
          },
        },
        {
          id: "nej",
          label: "Säg att du inte jagar för nöjes skull.",
          intent: "Inte ge honom något att arbeta med.",
          outcomes: { auto: { next: "mallotte-lukten" } },
        },
        {
          id: "auspex",
          label: "Se på tvillingarna, inte på honom.",
          intent: "Läsa det Mallotte har gömt i dem han äger.",
          requires: [{ type: "trait", ref: "disciplines.auspex", min: 1 }],
          roll: { pool: ["attributes.perception", "disciplines.auspex"], difficulty: 8 },
          outcomes: {
            success: {
              next: "mallotte-lukten",
              text: "Freia och Frigga ler likadant, men bara den ena har ett ljus kring sig som rör sig. Den andra är tom som ett glas. Mallotte har tagit något ur henne, och det han tog brinner i honom nu.",
              effects: [
                { type: "blood", amount: -1 },
                { type: "legacy", key: "giovanni-kraft:london-mallotte-auspex" },
              ],
            },
            failure: {
              next: "mallotte-lukten",
              text: "Du ser in i tvillingarna och de ser tillbaka, båda, med samma ögon. Det gör ont bakom pannan. Mallotte frågar vänligt om du mår bra.",
              effects: [
                { type: "blood", amount: -1 },
                { type: "willpower", amount: -1 },
              ],
            },
          },
        },
      ],
    },
    "mallotte-lukten": {
      id: "mallotte-lukten",
      present: ["Andre Mallotte", "Freia", "Frigga"],
      text: "Han verkar illa till mods under artigheten. Och nerifrån huset kommer en bitter, frän lukt som inte går att placera. När du nämner den säger Mallotte lätt att det måste vara kött som blivit dåligt i skafferiet; han tar ibland emot mänskliga gäster.",
      choices: [
        {
          id: "smyga",
          label: "Ursäkta dig och smyg ner i källaren.",
          intent: "Se vad som luktar så.",
          roll: { pool: ["attributes.dexterity", "abilities.stealth"], difficulty: 7 },
          outcomes: {
            success: { next: "buren" },
            failure: {
              next: "buren",
              text: "Tvillingarna står i trappan innan du kommit halvvägs. De följer efter dig ner utan ett ord.",
            },
          },
        },
        {
          id: "skrivbordet",
          label: "Håll honom kvar i samtal och se på papperen på skrivbordet.",
          intent: "Hitta översättningen han inte vill visa.",
          roll: { pool: ["attributes.perception", "abilities.investigation"], difficulty: 7 },
          outcomes: {
            success: {
              next: tillbaka,
              text: "Det mesta är klassiker på grekiska, latin och franska. Men ett papper är skrivet i chiffer, med ord här och där som du känner igen: Lilitu, Gabriel. Du får det i ärmen. Mallotte märker ingenting, eller låtsas inte märka.",
              effects: [
                { type: "flag", key: "europa.lilith", value: true },
                { type: "legacy", key: "giovanni-2:stal-lilithfragmentet" },
              ],
            },
            failure: {
              next: tillbaka,
              text: "Han ser vart du tittar, och papperen hamnar i en hög. Han ber dig, mycket artigt, att gå.",
            },
          },
        },
        {
          id: "ga",
          label: "Tacka för blodet och gå.",
          intent: "Inte bryta prinsens order om att lämna honom ifred.",
          outcomes: { auto: { next: tillbaka } },
        },
      ],
    },
    buren: {
      id: "buren",
      present: ["Rose", "Andre Mallotte"],
      text: "Bakom en panel i källaren finns ett mörkt rum med burar. Stanken av urin och avföring. Tre burar är tomma. I den fjärde sitter Rose, servitrisen från Rosewood, mot gallret. I samma bur ligger en död man, en av Mallottes fångar, med strupen utriven. Hon har genomgått förvandlingen, och hungern tog det första den fick. ”Se efter i trappan innan ni öppnar”, säger hon. ”Den ena systern kommer tillbaka efter nyckeln snart.” Hennes hals rör sig när du säger hennes namn; hon försöker svälja fast det inte finns något kvar i munnen. ”Jag klarar att stå. Jag vet inte om jag klarar att gå förbi henne.” Uppe i huset pinglar en liten klocka. Nyckeln hänger på en spik vid trappan.",
      // Rose vill ut (redaktionella genomgången 13 december): Rose har en egen vilja, och vägen fram till henne
      // spelar roll i branden och i 1848.
      choices: [
        {
          id: "krav",
          label: "Vänta på Mallotte, och kräv att han lämnar henne till dig.",
          intent: "Få henne fri med hans namn under, inför Camarillans ordning.",
          risk: "Du står i skuld till prinsens lag efteråt, och Mallotte glömmer inte.",
          roll: { pool: ["attributes.charisma", "abilities.intimidation"], difficulty: 6 },
          outcomes: {
            success: {
              next: tillbaka,
              text: "Han kommer ner med en oljelykta och tvillingarna efter sig. Han säger att hon är hans barn och hans sak, att han älskar henne, att han har prinsens lov att skapa. Det sista är sant. Men du nämner fångarna i burarna, och prinsens skydd som han har missbrukat, och han förstår att Rose är mer besvär än hon är värd. Han skriver av henne. Du har en ny vampyr att ta hand om, och en skuld till den ordning som lät dig.",
              effects: [
                { type: "flag", key: "europa.rose", value: true },
                { type: "legacy", key: "giovanni-2:raddade-rose" },
                {
                  type: "progeny",
                  name: "Rose Chandler",
                  fate: "alive",
                  note: "Fosterbarn, utlöst ur Mallottes bur.",
                },
                {
                  type: "affected",
                  person: "Rose",
                  key: "europa.rose",
                  kind: "hjalp",
                  place: "strand",
                  note: "Rose fördes ut ur buren under Mallottes hus, vampyr sedan en timme.",
                },
              ],
            },
            failure: {
              next: tillbaka,
              text: "Han vägrar, och tvillingarna står beredda. Du får gå. Rose ser efter dig genom gallret, och sedan på nyckeln på spiken. Du ser henne bestämma sig. Hon tänker inte vänta på en uppgörelse till.",
              effects: [
                { type: "flag", key: "europa.rose-ensam", value: true },
                { type: "legacy", key: "giovanni-2:lamnade-rose" },
              ],
            },
          },
        },
        {
          id: "nyckeln",
          label: "Ge Rose nyckeln, och säg var hon kan hitta dig.",
          intent: "Låta henne välja stunden själv.",
          roll: { pool: ["attributes.dexterity", "abilities.stealth"], difficulty: 6 },
          outcomes: {
            success: {
              next: tillbaka,
              text: "Du lägger nyckeln i hennes hand och säger: Rosewood, före gryningen. Du är uppe i trappan innan klockan har slutat pingla. Två timmar senare knackar det på bakdörren till Rosewood. Rose står där, med lera på klänningen och en annan av Mallottes fångar vid armen, en pojke som hon bar ut. ”Jag tog med honom”, säger hon. ”Det var mitt val.”",
              effects: [
                { type: "flag", key: "europa.rose", value: true },
                { type: "legacy", key: "giovanni-2:gav-rose-nyckeln" },
                {
                  type: "affected",
                  person: "Rose",
                  key: "europa.rose",
                  kind: "hjalp",
                  place: "rosewood",
                  note: "Rose fick nyckeln och gick ut själv när hon valde, och tog med sig en pojke ur en annan bur.",
                },
              ],
            },
            failure: {
              next: tillbaka,
              text: "Du ger henne nyckeln, men tvillingen kommer tillbaka efter den innan du är uppe. Rose kommer ut ändå. Hon slår sig förbi henne, och det blir blod och skrik i huset. Hon hittar dig på Rosewood före gryningen, med tvillingarnas märken på armarna. Mallotte vet vem som gav henne nyckeln.",
              effects: [
                { type: "flag", key: "europa.rose", value: true },
                { type: "legacy", key: "giovanni-2:gav-rose-nyckeln" },
                { type: "legacy", key: "giovanni-2:mallotte-vet-om-nyckeln" },
                {
                  type: "affected",
                  person: "Rose",
                  key: "europa.rose",
                  kind: "hjalp",
                  place: "rosewood",
                  note: "Rose slog sig ut ur Mallottes hus med nyckeln hon hade fått, förbi tvillingarna.",
                },
              ],
            },
          },
        },
        {
          id: "blod",
          label: "Erbjud henne ditt blod, så att hon orkar gå förbi tvillingen.",
          intent: "Ge henne styrka att ta sig ut själv.",
          risk: "Vampyrblod binder. En klunk är början på ett band till dig.",
          outcomes: {
            auto: {
              next: tillbaka,
              text: "Hon ser på din handled och sedan på dig. ”Vad väntar du dig av mig, efteråt?” frågar hon. Du svarar. Hon tänker efter länge nog för att klockan uppe i huset ska sluta pingla. Sedan dricker hon, en klunk, och slutar. Hon går förbi tvillingen i trappan som om hon inte fanns, och väntar på dig på gatan. Något i henne sträcker sig mot dig nu. Hon vet det.",
              effects: [
                { type: "flag", key: "europa.rose", value: true },
                { type: "flag", key: "europa.rose-drack", value: true },
                { type: "legacy", key: "giovanni-2:rose-drack-ditt-blod" },
                { type: "blood", amount: -2 },
                {
                  type: "affected",
                  person: "Rose",
                  key: "europa.rose",
                  kind: "hjalp",
                  place: "strand",
                  note: "Rose drack en klunk av sin räddares blod och gick själv ut ur Mallottes hus. Det är början på ett band.",
                },
              ],
            },
          },
        },
        {
          id: "lamna",
          label: "Lämna källaren med det du har sett.",
          intent: "Nå Violetta med sanningen om Mallotte i behåll.",
          outcomes: {
            auto: {
              next: tillbaka,
              text: "Du går uppför trappan innan Mallotte kommer. Rose ser efter dig genom gallret, och du kommer att minnas hur hon såg ut. Hon kommer att minnas att du gick.",
              effects: [
                { type: "flag", key: "europa.rose-ensam", value: true },
                { type: "legacy", key: "giovanni-2:lamnade-rose" },
              ],
            },
          },
        },
      ],
    },

    sangen: {
      id: "sangen",
      present: ["Rose"],
      text: "Rose har hittat ett rum ovanför en sadelmakare nära Ludgate, där det går att låsa inifrån. Hon har skjutit in sängen framför den öppna spisen. ”Om jag blir kvar här”, säger hon, ”kommer jag antingen att behöva någon att äta av eller någon som säger åt mig att vänta. Säg vilken av dem ni tänker vara.”",
      variants: [
        {
          when: [{ type: "flag", key: "europa.rose-ensam" }],
          text: "Det tar två timmar att hitta henne, och det är hon som hittar dig: hon står i dörren till ett rum ovanför en sadelmakare nära Ludgate, där det går att låsa inifrån. Hon kom ut ur Mallottes hus på egen hand, och hon har inte glömt vem som gick. Hon har skjutit in sängen framför den öppna spisen. ”Om jag blir kvar här”, säger hon, ”kommer jag antingen att behöva någon att äta av eller någon som säger åt mig att vänta. Säg vilken av dem du tänker vara, nu när du äntligen kom.”",
        },
      ],
      // En säng åt Rose (redaktionella genomgången 13 december): en tredje väg genom branden.
      choices: [
        {
          id: "grannarna",
          label: "Be grannarna ordna plats åt henne, och ge henne nyckeln själv.",
          intent: "Låta henne ha kontroll över sin egen dörr.",
          roll: { pool: ["attributes.charisma", "abilities.empathy"], difficulty: 6 },
          outcomes: {
            success: {
              next: tillbaka,
              text: "Sadelmakarens hustru säger ja innan du har bett färdigt. Hon har sett flickan förut, säger hon, på Rosewood. Rose får nyckeln i handen och vänder den länge. Det är hon som bestämmer vem som kommer in nu.",
              effects: [
                { type: "flag", key: "europa.rose-nyckel", value: true },
                { type: "legacy", key: "giovanni-2:gav-rose-en-dorr" },
              ],
            },
            failure: {
              next: tillbaka,
              text: "Grannarna är rädda för flickan med de konstiga ögonen. De ger henne rummet en natt, inte mer. Du får själv stå i trappan nästa natt.",
              effects: [{ type: "legacy", key: "giovanni-2:grannarna-ar-radda-for-rose" }],
            },
          },
        },
        {
          id: "fristad",
          label: "Gå till Violetta och begär fristad åt henne, med ett villkor alla kan se.",
          intent: "Låta Camarillan skydda henne, och bestämma priset öppet.",
          roll: { pool: ["attributes.manipulation", "abilities.etiquette"], difficulty: 7 },
          outcomes: {
            success: {
              next: tillbaka,
              text: "Violetta lyssnar på vad du såg i Mallottes källare och ger Rose fristad i prinsens namn. Villkoret är att Rose tjänar Justitiarien ett år, och att du står som borgen. Rose säger ja. Hon säger det som den som har valt det minst dåliga.",
              effects: [
                { type: "legacy", key: "giovanni-2:rose-fick-fristad" },
                {
                  type: "affected",
                  person: "Rose",
                  key: "europa.rose-fristad",
                  kind: "lofte",
                  place: "strand",
                  note: "Rose fick fristad i prinsens namn mot ett års tjänst hos Justitiarien, med en äldste som borgen.",
                },
              ],
            },
            failure: {
              next: tillbaka,
              text: "Violetta säger att Mallotte har prinsens lov att skapa, och att ett fosterbarn är hans sak. Hon säger det vänligt. Rose väntar i rummet ovanför sadelmakaren, och hon vet vad svaret blev innan du har sagt det.",
            },
          },
        },
        {
          id: "lofte",
          label: "Lova att skugga Hopkins åt henne, om hon först hjälper en av dem han har märkt.",
          intent: "Ge vreden ett arbete innan den får ett mål.",
          binding: {
            confirm: "Lova",
            witnesses: "Rose hör löftet, och hon kommer att hålla dig vid det.",
          },
          outcomes: {
            auto: {
              next: tillbaka,
              text: "Hon tänker efter. Sedan säger hon ja, och ett namn: en barnmorska på Fleet Street som pöbeln har pekat ut. Hon går dit samma natt. Du har lovat henne Hopkins, och hon har lovat dig en levande.",
              effects: [
                { type: "flag", key: "europa.rose-lofte", value: true },
                { type: "legacy", key: "giovanni-2:lovade-rose-hopkins" },
                {
                  type: "affected",
                  person: "Rose",
                  key: "europa.rose-lofte",
                  kind: "lofte",
                  place: "strand",
                  note: "Rose fick löftet att häxjägaren skulle skuggas, om hon först hjälpte någon han hade märkt.",
                },
              ],
            },
          },
        },
      ],
    },
    vakten: {
      id: "vakten",
      present: ["Andre Mallotte"],
      text: "Du väntar i skuggorna på Strand. Mallotte skickar hem tvillingarna och hertigparet: ingen jakt i natt. När han tror att han är ensam tar han på sig en sidenmorgonrock och nattmössa och dricker långsamt och njutningsfullt av en border collie som heter Strider. Det är i den ställningen hans tredje gäst hittar honom. En ung kvinna med rött hår går in utan att knacka.",
      choices: [
        {
          id: "hjalpa",
          label: "Gå in efter henne.",
          intent: "Hjälpa henne, och höra vad han säger.",
          outcomes: {
            auto: {
              next: "jocalo",
              text: "Det är Marianna. Mallotte försöker bränna henne med något han mumlar, men hon tar överhanden och slår honom tills han talar. Han berättar om sina två första besökare och erkänner att han har gjort kopior av manuskriptet mot Ambroginos uttryckliga order. Hon får honom att lova att hålla henne underrättad och lämnar honom liggande i sitt eget blod. Ur hans byrå tar hon en bunt papper i chiffer, kopiorna, och på väg ut trycker hon ett av dem i din hand. ”Du har längre natt kvar än jag”, säger hon. ”Bind dig inte för hårt vid någon.” Sedan är hon borta.",
              effects: [
                { type: "legacy", key: "giovanni-2:hjalpte-marianna-hos-mallotte" },
                { type: "flag", key: "europa.lilith", value: true },
              ],
            },
          },
        },
        {
          id: "vanta",
          label: "Stanna ute och se vad som händer.",
          intent: "Inte visa att du vaktar.",
          outcomes: {
            auto: {
              next: "jocalo",
              text: "Genom fönstret ser du Mallotte försöka bränna henne och misslyckas. Hon slår honom tills han talar. Det du hör genom glaset är lite: kopior, Ambrogino, ett löfte. Hon går. Mallotte blir liggande i sitt blod.",
            },
          },
        },
      ],
    },
    jocalo: {
      id: "jocalo",
      present: ["Greve Jocalo"],
      text: "En timme senare kommer den fjärde besökaren. Han glider ner genom skorstenen utan ett korn sot på sig. Han är ensam, ser det ut som. Han skrattar åt Mallottes eländiga belägenhet och lovar sedan vänskap och hjälp, om lärde mannen bara vill ta emot det. Han tröstar och skrämmer om vartannat i en kvart. Sedan sväljer Mallotte en liten gyllene skarabé. Besökaren bär en lång svart kappa med vinröda fransar och en slät mask av elfenben med två smala ögonslitsar. Ögonen bakom den är en orms.",
      choices: [
        {
          id: "stoppa",
          label: "Ställ dig i vägen när han går.",
          intent: "Inte låta honom komma undan.",
          outcomes: {
            auto: {
              next: tillbaka,
              text: "Han kallar dig vid namn, hånfullt, med en röst som honung. Sedan är hans följe där, fler än du såg, och du vaknar i en gränd strax före gryningen med alla ben hela och en känsla av att ha blivit skonad med flit.",
              effects: [
                { type: "blood", amount: -3 },
                { type: "legacy", key: "giovanni-2:mott-jocalo" },
              ],
            },
          },
        },
        {
          id: "lata",
          label: "Låt honom gå, och kom ihåg hur han såg ut.",
          intent: "Överleva natten, och veta mer i morgon.",
          outcomes: {
            auto: {
              next: tillbaka,
              text: "Han går ut genom dörren som en gentleman. Innan han försvinner vänder han maskens ögonslitsar mot din skugga och nickar. Han visste hela tiden att du var där.",
              effects: [{ type: "legacy", key: "giovanni-2:sag-jocalo" }],
            },
          },
        },
      ],
    },

    chiffret: {
      id: "chiffret",
      text: "Chiffret är svårt men inte omöjligt.",
      choices: [
        {
          id: "lasa",
          label: "Sitt uppe och knäck det.",
          intent: "Förstå vad det är alla jagar.",
          roll: { pool: ["attributes.intelligence", "abilities.academics"], difficulty: 6 },
          outcomes: {
            success: {
              next: tillbaka,
              text: "Det är en gammal berättelse, kanske påhittad, av en vampyr som rest mycket. Lilith lämnar Nods land öster om Eden och går in i de solbelysta länderna, med sina döttrar. Seths barn kommer till hennes tempel i berget och ber henne lära dem, så att de inte ska vara slavar mer, och hon lär dem små hemligheter men inga vägar. Sedan kommer hon till Jerusalem på pilarnas dag, när Nebukadnessars soldater har ödelagt staden. Ett fikonträd brinner, och i lågorna är ängeln Gabriels ansikte. Ett tåg av gudar går förbi trädet, gamla och nya, döda och ännu ofödda, och Kain bland dem, och under ängelns blick förvrids de och faller till stoft. Lilith själv blir en gravvandrare. ”Illa skapade varelse och monstrens moder”: Seths barn är Guds egna, inte Kains, och allt hennes avkomma ska förminskas. Hon svär att det inte ska bli så, och planterar fyra plantor, en pil, en ek, en murgröna och en av akaciaträ, och vattnar dem tre gånger med sitt blod. Det handlar om att myterna krymper, att blodet blir tunnare. Det är inte en formel. Men det är en del av något större.",
              effects: [{ type: "legacy", key: "giovanni-2:laste-lilithfragmentet" }],
            },
            failure: {
              next: tillbaka,
              text: "Du får fram några ord: Lilitu, Gabriel, ett brinnande träd. Resten flyter ihop före gryningen.",
            },
          },
        },
      ],
    },

    valerius: {
      id: "valerius",
      text: "Valerius, prinsens högra hand, skulle ha mött Geoffrey Leigh i går natt. Han kom aldrig, och hans fristad har brunnit ner. Prinsen vill ha sitt eget folk på det, säger budet, och det betyder dig. Godset ligger i stadens norra utkant. Det är ett utbränt skal som ännu står. Fullmånen står högt, dimman ligger över kärret och en kall vind blåser från öster. I ruinerna glimmar något i månljuset: en medaljong, lik Vances, men tom. Sedan en romersk ring med juveler, och en bysantinsk triptyk som elden inte rört. Någon har lyft ut den ur elden och lagt tillbaka den efteråt. En kultiverad röst med svag italiensk brytning: ”Ah, jag älskar sådan fin konst och kunde inte se den förstöras. Låt mig presentera mig. Jag är Ambrogino.”",
      choices: [
        {
          id: "lyssna",
          label: "Låt honom tala.",
          intent: "Höra vad fienden vill.",
          outcomes: {
            auto: {
              next: "tralen",
              text: "Han har styrt allt från början, säger han, och nu har stunden kommit. Han har valt dig för ett mycket särskilt öde. Han lovar dig nästan gudalik makt och herravälde över Giovanni, en kraftkälla som får gudarna att darra. Allt kring honom osar makt. En liten pöl blod växer vid hans fötter, fast han ser oskadd ut. Hans villkor är ”utomordentligt rimliga”: drick hans blod, bara en gång. Döda en besvärlig Brujah. Ge honom prinsens hjärta. Och sedan börjar kraven bli konstiga, och grövre, och han slutar inte.",
            },
          },
        },
        {
          id: "anfalla",
          label: "Anfall honom.",
          intent: "Inte lyssna på någon som står i en mördad mans ruiner.",
          outcomes: { auto: { next: "tralen" } },
        },
      ],
    },
    tralen: {
      id: "tralen",
      present: ["Snee"],
      text: "Han anfaller med vansinnig kraft men utan skicklighet, som en rabiat varg. När du kommer nära ser du att Ambrogino är en förklädnad vävd av illusion. Under den är det Snee, Hittebarnet, i ett tillstånd av panik inför eld och sol. Han är stark men sårad och har nästan inget blod kvar.",
      choices: [
        {
          id: "halla",
          label: "Brotta ner honom och håll honom.",
          intent: "Få veta vem som gjorde det här med honom.",
          roll: { pool: ["attributes.strength", "abilities.brawl"], difficulty: 6 },
          outcomes: {
            success: {
              next: "skarabeen",
              text: "Han babblar osammanhängande om Englands fall, om ormens ögon, om Gangrelflickan han älskade och som Hittebarnen mördade: de hittade hennes kropp i Themsen utan huvud, och när huvudet flöt upp en vecka senare var håret rakat och ögonen utstuckna. Han får kramper. Blod och vitt skum rinner ur munnen.",
            },
            failure: {
              next: "skarabeen",
              text: "Han river dig med klor innan du får ner honom. Sedan ligger han stilla och babblar om Englands fall, om ormens ögon, om Gangrelflickan han älskade. Han får kramper.",
              effects: [{ type: "blood", amount: -2 }],
            },
          },
        },
      ],
    },
    skarabeen: {
      id: "skarabeen",
      text: "Med ett vått, poppande ljud spricker hans ögon ut ur skallen. Han fortsätter att krampa, långsammare. Sedan säger han, med en röst som slitits ur en slakthinka: ”Ni förstod väl att det skulle finnas andra intresserade?” Skallen exploderar. I det som är kvar ligger en liten gyllene skarabé, sex tum lång, med vingar av lapislazuli och fin silverinläggning, egyptiskt arbete. Den breder ut vingarna och lyfter.",
      choices: [
        {
          id: "fanga",
          label: "Fånga den.",
          intent: "Ha något att visa prinsen.",
          roll: { pool: ["attributes.dexterity", "abilities.brawl"], difficulty: 9 },
          outcomes: {
            success: {
              next: tillbaka,
              text: "Du har den i handen, och den löses upp till samma vita slem som satt på vagnsaxlarna. Klockan är midnatt.",
              effects: [
                { type: "flag", key: "europa.skarabe", value: true },
                { type: "legacy", key: "giovanni-2:fangade-skarabeen" },
              ],
            },
            failure: {
              next: tillbaka,
              text: "Den flyger snabbare än en fladdermus och är borta i natten. Klockan är midnatt. Vägen tillbaka till stan är en mardröm.",
              effects: [
                { type: "flag", key: "europa.skarabe", value: true },
                { type: "legacy", key: "giovanni-2:sag-skarabeen" },
              ],
            },
          },
        },
      ],
    },
  },
};
