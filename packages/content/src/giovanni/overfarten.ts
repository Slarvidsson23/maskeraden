/**
 * Giovannikrönikan, del II, akt III: Gnistan, första delen (G9). Överfarten 29 augusti 1666: skeppet Havsmånen,
 * kapten Burr och den lärde Lester Vance, dimman över Kanalen och den holländska galeonen Fiskgjusen. Sedan Dover,
 * vagnarna genom dagen och mordet på arkonten, och ledtrådarna vid vägen när natten kommer.
 *
 * Texten är skriven på nytt nära boken. Det är en akt med fart, och få val är lätta.
 */
import type { Story } from "../../../rules-engine/src/index.ts";

export const OVERFARTEN: Story = {
  id: "overfarten",
  version: 1,
  era: "1666",
  locked: true,
  title: "Överfarten",
  teaser: "Calais, dimma över Kanalen och en vagn som inte kommer fram.",
  type: "personal",
  register: "private",
  area: "london",
  themes: ["violence"],
  hours: 0,
  cooldown: "once",
  requires: [
    { type: "flag", key: "europa.akt2-slut" },
    { type: "flag", key: "europa.akt3-london", value: false },
  ],
  entry: "calais",
  nodes: {
    calais: {
      id: "calais",
      present: ["Kapten Burr", "Lester Vance"],
      text: "I Calais väntar Havsmånen: en snabb, stadig karavell med tolv kanoner, tre blå trekantiga segel med vita kors och en galionsfigur i valben, en kvinna som sitter på en månskära. Kapten Burr är en jovialisk ghoul med grå ögon och ett skägg som börjar gråna, i mörkblå rock med silverkant. Han har din beskrivning innan du kommer, och order att ta dig över så fort och tyst det går. Nere i lastrummet finns tolv flaskor blod, och i nödfall får du dricka av honom. Du är inte den enda av ditt slag ombord. En mager ung man med jordgubbsblont hår, bleka fräknar och glasögon presenterar sig som Lester Vance, en lärd på väg till London i personliga ärenden. Han har alltid en bok i handen och klär sig bara i havets färger.",
      choices: [
        {
          id: "flaskorna",
          label: "Be Burr om en av flaskorna i lastrummet först.",
          intent: "Inte gå ut på havet hungrig.",
          outcomes: {
            auto: {
              next: "dimman",
              text: "Han hämtar två, och han frågar inte varifrån de kommer. Vance läser medan du dricker, och ser inte upp.",
              effects: [{ type: "blood", amount: 4 }],
            },
          },
        },
        {
          id: "tala",
          label: "Tala med Vance om poesi och filosofi.",
          intent: "Få veta vem han är.",
          outcomes: {
            auto: {
              next: "dimman",
              text: "Han blir livlig. Han är engelsman och ungefär samtida med dig, och blir mycket vänligare när han förstår att ni är av samma sekel. Han verkar vara en Toreador av den konstnärliga sorten, men när du pressar honom erkänner han, nästan generad, att han är Tremere. Han frågar ingenting om dina hemligheter.",
              effects: [{ type: "legacy", key: "giovanni-2:vann-vance" }],
            },
          },
        },
        {
          id: "fanchon",
          label: "Fråga Vance vem som skapade honom.",
          intent: "Förstå om han är skickad att se efter dig.",
          requires: [{ type: "legacy", key: "giovanni-2:fick-uppdraget" }],
          outcomes: {
            auto: {
              next: "dimman",
              text: "Han tvekar, och säger det sedan: Mästarinnan Fanchon. Han ser ut som om han hoppas att det inte betyder något för dig. Det gör det.",
              effects: [{ type: "legacy", key: "giovanni-2:vance-ar-fanchons" }],
            },
          },
        },
      ],
    },
    dimman: {
      id: "dimman",
      text: "Dimman ligger tung över Kanalen. Man ser inte från för till akter. Lyktorna dränker däcket i orange ljus, och vilda blå skuggor hoppar i kanten av skenet. Burr svär en färgstark och fantasifull litania mot ”helvetesdimman”. En timme ut ryter kanoner. Ur dimman, med eld från alla portar, kommer en holländsk galeon. De två första skotten går vid sidan. Det tredje tar förmasten. Den faller med all sin duk över däcket, och två sjömän dör på stället. Havsmånen är hopplöst underlägsen. Men galeonens kapten, en rödhårig jätte vid namn Norge, är en hetsporre: i stället för att ligga kvar och skjuta henne i sank ger han order om äntring.",
      choices: [
        {
          id: "leda",
          label: "Gå främst när de äntrar.",
          intent: "Vända striden innan skeppet sjunker.",
          roll: { pool: ["attributes.strength", "abilities.melee"], difficulty: 6 },
          outcomes: {
            success: {
              next: "segern",
              text: "Vance kastar av sig sin lärda min och samlar besättningen. En vattenpelare klättrar uppför galeonens sida och sköljer fiender överbord. Du går främst, och de som äntrade blir de som flyr. Det är kort och brutalt och märkligt drömlikt i dimman, med skriken dämpade som under vatten.",
              effects: [{ type: "legacy", key: "giovanni-2:ledde-striden-pa-kanalen" }],
            },
            failure: {
              next: "segern",
              text: "Det är kort och brutalt och märkligt drömlikt i dimman. Du tar ett hugg du inte såg komma. Men Vance samlar besättningen och en vattenpelare klättrar uppför galeonens sida, och till slut är det de som äntrade som flyr.",
              effects: [{ type: "blood", amount: -2 }],
            },
          },
        },
        {
          id: "dimman",
          label: "Försök skingra dimman.",
          intent: "Se vad ni har emot er.",
          requires: [{ type: "trait", ref: "disciplines.thaumaturgy", min: 1 }],
          roll: { pool: ["attributes.manipulation", "abilities.survival"], difficulty: 8 },
          outcomes: {
            success: {
              next: "segern",
              text: "Dimman gör motstånd, som om någon annan håller i den. Men den ger sig till slut, och i det plötsliga ljuset ser du ett tredje skepp långt bort som inte rör sig. Någon har styrt vädret åt Fiskgjusen. Sedan är striden över, och den vanns av Vance och besättningen.",
              effects: [{ type: "legacy", key: "giovanni-2:sag-vaderhaxans-skepp" }],
            },
            failure: {
              next: "segern",
              text: "Dimman gör motstånd, som om någon annan håller i den. Det är en varning, men striden väntar inte. Vance och besättningen vinner den till slut.",
            },
          },
        },
        {
          id: "pistolen",
          label: "Ta en av Burrs flintlåspistoler och skjut mot dem som äntrar.",
          intent: "Fälla äntrarna innan de når däcket.",
          requires: [{ type: "trait", ref: "abilities.firearms", min: 1 }],
          roll: { pool: ["attributes.dexterity", "abilities.firearms"], difficulty: 6 },
          outcomes: {
            success: {
              next: "segern",
              text: "Ett skott, och mannen på relingen faller baklänges i vattnet. Du byter pistol medan Burr laddar om åt dig, och skjuter igen. Vance samlar besättningen och en vattenpelare klättrar uppför galeonens sida. Äntrarna blir de som flyr.",
              effects: [{ type: "legacy", key: "giovanni-2:skot-pa-kanalen" }],
            },
            failure: {
              next: "segern",
              text: "Dimman tar skottet, och sedan finns ingen tid att ladda om. Du slåss med kolven i stället. Vance och besättningen vinner striden till slut.",
              effects: [{ type: "blood", amount: -1 }],
            },
          },
        },
        {
          id: "besattningen",
          label: "Säkra besättningens väg undan äntringen.",
          intent: "Rädda dem som står närmast relingen, även om segern blir mindre.",
          roll: { pool: ["attributes.wits", "abilities.leadership"], difficulty: 7 },
          outcomes: {
            success: {
              next: "segern",
              text: "Du drar dem bakåt från relingen och in under den fallna duken, och de första äntrarna hugger i tomma luften. En av dem du drog undan, en ung matros som heter Dick, låg vid galeonens sida när den kom upp ur dimman. Han hörde vad deras kapten ropade. Vance och besättningen vinner striden, men det tar längre tid utan dem som gömde sig.",
              effects: [
                { type: "flag", key: "europa.matrosen", value: true },
                { type: "legacy", key: "giovanni-2:raddade-matrosen" },
                {
                  type: "affected",
                  person: "Matrosen Dick",
                  key: "europa.matrosen",
                  kind: "hjalp",
                  place: "strand",
                  note: "Dick drogs undan från relingen när Fiskgjusen äntrade Havsmånen, och levde.",
                },
              ],
            },
            failure: {
              next: "segern",
              text: "Du får undan två av dem, och sedan tar ett hugg dig över armen. Den ene, en ung matros, hann höra ett ord från galeonen innan han föll: ett namn, eller en del av ett, som slutade på -ino.",
              effects: [
                { type: "blood", amount: -1 },
                { type: "legacy", key: "giovanni-2:horde-ino" },
              ],
            },
          },
        },
        {
          id: "vance",
          label: "Skydda Vance och hans låda först. Låt Burr ta sin egen strid.",
          intent: "Se till att Vance och hans papper kommer fram, även om du missar fångarna.",
          roll: { pool: ["attributes.stamina", "virtues.courage"], difficulty: 6 },
          outcomes: {
            success: {
              next: "segern",
              text: "Du ställer dig mellan Vance och relingen och tar emot dem som söker honom. De söker honom, det märks: två av äntrarna går förbi Burr för att komma till lådan. Vance och lådan klarar sig. När striden är över har Norge redan dragit sig tillbaka till sitt eget däck.",
              effects: [
                { type: "flag", key: "europa.skyddade-vance", value: true },
                { type: "legacy", key: "giovanni-2:skyddade-vances-lada" },
              ],
            },
            failure: {
              next: "segern",
              text: "Lådan klarar sig, men du tar emot mer än du ville. Två av äntrarna gick förbi Burr för att komma åt den. Någon visste vad Vance bar.",
              effects: [
                { type: "flag", key: "europa.skyddade-vance", value: true },
                { type: "blood", amount: -2 },
              ],
            },
          },
        },
        {
          id: "fly",
          label: "Säg åt Burr att vända och fly.",
          intent: "Inte riskera skeppet för en strid ni inte valt.",
          outcomes: {
            auto: {
              next: "segern",
              text: "Burr lyder, men galeonen är redan för nära. Det blir strid ändå, och den vinns av Vance, som spolar fiender överbord med en vattenpelare, och av en besättning som slåss för sina liv.",
            },
          },
        },
        {
          id: "celerity",
          label: "Var på däck före kulan.",
          intent: "Hinna emellan när galeonen skjuter, med en snabbhet du inte borde ha.",
          requires: [{ type: "trait", ref: "disciplines.celerity", min: 1 }],
          roll: { pool: ["attributes.dexterity", "disciplines.celerity"], difficulty: 7 },
          outcomes: {
            success: {
              next: "segern",
              text: "Världen saktar in. Du ser kulan komma ur dimman som en svart frukt och hinner dra en matros ur vägen innan den slår ner i relingen där han stod. När tiden kommer tillbaka står du på andra sidan däcket och han vet inte hur han kom dit.",
              effects: [
                { type: "blood", amount: -1 },
                { type: "legacy", key: "giovanni-kraft:overfarten-dimman-celerity" },
              ],
            },
            failure: {
              next: "segern",
              text: "Världen saktar in, men inte nog. Kulan tar relingen bredvid dig och splitter skär upp din arm. Blodet du förlorar är mer än det du använde.",
              effects: [
                { type: "blood", amount: -1 },
                { type: "blood", amount: -2 },
              ],
            },
          },
        },
      ],
    },
    segern: {
      id: "segern",
      present: ["Kapten Burr", "Lester Vance"],
      text: "Fiskgjusens besättning ber om nåd. De lydde order, och det är sant. Kapten Norge vägrar säga något. Burr vill lämna en besättning ombord på galeonen så att hans herre kan få tillbaka något av förlusterna, och Vance håller med honom. Han lovar att en del av vinsten kommer att nå dig, men säger inte vem hans herre är. Det här är den enda lätta segern du kommer att få i England.",
      notices: [
        {
          when: [{ type: "flag", key: "europa.matrosen" }],
          text: "Dick, matrosen du drog undan, kommer fram till dig medan de binder fångarna. Deras kapten ropade ett namn när de gick till äntring, säger han, ett italienskt namn: Ambrogino. Han vet inte vad det betyder, men han vet att han hörde det.",
        },
        {
          when: [{ type: "flag", key: "europa.skyddade-vance" }],
          text: "Vance håller lådan i famnen och ser på dig. De ville ha den, säger han. Inte skeppet. Han tackar dig, och han menar det. Men Norge sitter redan bunden på sitt eget däck, och Burr har gett honom en örfil som han inte svarar på.",
        },
      ],
      choices: [
        {
          id: "nad",
          label: "Låt besättningen leva.",
          intent: "Inte straffa dem som bara lydde order.",
          outcomes: {
            auto: {
              next: "dover",
              effects: [{ type: "legacy", key: "giovanni-2:skonade-fiskgjusen" }],
            },
          },
        },
        {
          id: "norge",
          label: "Pressa Norge på vem som skickade honom.",
          intent: "Få veta vem som vill dig illa.",
          roll: { pool: ["attributes.manipulation", "abilities.intimidation"], difficulty: 8 },
          outcomes: {
            success: {
              next: "dover",
              text: "Till slut kommer en beskrivning: en ung man, mörk, i rika kläder, som betalade i guld och talade italienska. Mer vet Norge inte. Det räcker.",
              effects: [{ type: "legacy", key: "giovanni-2:norge-beskrev-ambrogino" }],
            },
            failure: {
              next: "dover",
              text: "Han spottar och säger ingenting. Han vet förmodligen inte mycket ändå.",
            },
          },
        },
        {
          id: "ansprak",
          label: "Gör anspråk på kapten Norge som din fånge, innan Burr tar honom.",
          intent: "Ha kontroll över fången och det han vet, och stå i skuld till Burr för det.",
          audience: "public",
          roll: { pool: ["attributes.manipulation", "abilities.intimidation"], difficulty: 7 },
          outcomes: {
            success: {
              next: "dover",
              text: "Burr ser på dig, sedan på besättningen som såg vem som stod främst, och ger efter. Norge är din. Men Burr säger det inför alla: det kostar dig hans andel av vinsten, och den andelen ska du betala tillbaka i London.",
              effects: [
                { type: "legacy", key: "giovanni-2:tog-norge-som-fange" },
                { type: "legacy", key: "giovanni-2:skuld-till-burr" },
              ],
            },
            failure: {
              next: "dover",
              text: "Burr skrattar. Fångar är kaptenens sak, säger han, inte passagerarens. Besättningen hörde dig fråga, och de hörde honom svara.",
            },
          },
        },
      ],
    },
    dover: {
      id: "dover",
      present: ["Lester Vance"],
      text: "Resten av överfarten är lugn. Havsmånen når Dover två timmar före gryningen. De vita kritklipporna lyser i mörkret, och borgen ovanför hamnen tillhör en mäktig Ventrue. När ni går iland drar en gammal ghoul Vance avsides och talar tyst med honom. Två stora svarta vagnar väntar, av den ljustäta sorten som vårt slag reser i om dagen. Vance måste till London genast, säger han, även om det betyder att resa genom dagen. Han säger inte varför, men han är upprörd. Han erbjuder dig plats. Burr önskar dig lycka till.",
      choices: [
        {
          id: "folja",
          label: "Åk med Vance.",
          intent: "Komma fram fort, och inte lämna honom ensam.",
          outcomes: { auto: { next: "vagnen" } },
        },
        {
          id: "stanna",
          label: "Stanna i Dover över dagen och res nästa natt.",
          intent: "Inte resa i dagsljus för någon annans brådska.",
          outcomes: {
            auto: {
              next: "vagkanten",
              text: "Du sover i en källare under hamnen. Nästa natt rider du mot London, och någonstans på vägen hittar du det som är kvar av vagnarna.",
              effects: [{ type: "legacy", key: "giovanni-2:stannade-i-dover" }],
            },
          },
        },
      ],
    },
    vagnen: {
      id: "vagnen",
      present: ["Lester Vance"],
      text: "Vances ghouler, Iago och Gretchen, gör det bekvämt åt er båda. Han är ett trevligt resesällskap och erbjuder sig att visa dig London när hans ärende är klart; han nämner värdshuset Rosewood vid Piazza. Strax före gryningen drar han för luckorna. Vance somnar först, sedan du. Du vaknar av middagssolen som silar in genom luckorna och sveder huden. Dörren står öppen. Starka händer drar ut Vance i ljuset, och han tar eld.",
      choices: [
        {
          id: "hjalpa",
          label: "Försök hålla kvar honom.",
          intent: "Inte låta dem ta honom.",
          roll: { pool: ["attributes.strength", "virtues.courage"], difficulty: 8 },
          outcomes: {
            success: {
              next: "vagkanten",
              text: "Du får tag i hans arm och drar, och ljuset bränner dig, och åtta maskerade män skjuter hål i vagnen tills solen fyller den. Han ser vad det gör med dig. Han river sig loss och kastar sig ut själv, för att skona dig. Du hör honom skrika två gånger, sedan sprakande eld och hovslag som försvinner. Du somnar igen, mot din vilja.",
              effects: [
                { type: "blood", amount: -3 },
                { type: "legacy", key: "giovanni-2:forsokte-radda-vance" },
              ],
            },
            failure: {
              next: "vagkanten",
              text: "Solen tar dig innan du hinner röra dig. Du hör Vance skrika två gånger, sedan sprakande eld och hovslag. Du somnar igen, mot din vilja.",
              effects: [
                { type: "blood", amount: -2 },
                { type: "legacy", key: "giovanni-2:forsokte-radda-vance" },
              ],
            },
          },
        },
        {
          id: "skydda",
          label: "Kryp ihop under filtarna och ligg stilla.",
          intent: "Överleva dagen.",
          outcomes: {
            auto: {
              next: "vagkanten",
              text: "Ljuset bränner genom tyget ändå. Du hör Vance skrika två gånger, sedan sprakande eld och hovslag. Du somnar igen, mot din vilja.",
              effects: [
                { type: "blood", amount: -1 },
                { type: "legacy", key: "giovanni-2:lat-vance-ga" },
              ],
            },
          },
        },
      ],
    },
    vagkanten: {
      id: "vagkanten",
      text: "När natten kommer ligger vagnarna i ett dike. Fyra hästar betar lugnt en bit bort; två ligger krossade under en vagn, två är borta. Båda vagnarnas axlar är avbrutna utan synlig orsak. Vances ghouler och kuskarna ligger bredvid, skjutna och halshuggna, och de ruttnar som om de legat i veckor; flugorna surrar. Det som är kvar av arkonten ligger förkolnat. Bröstet är prydligt uppskuret, som av en kirurg, och hjärtat är borta. I handen håller han en svedd medaljong med en målning av en vacker spansk kvinna. På golvet i vagnen ligger en bok med handskriven dikt, andlig och om naturen, av högsta klass.",
      choices: [
        {
          id: "axlarna",
          label: "Undersök brottet på axlarna.",
          intent: "Förstå hur de stoppade vagnarna.",
          roll: { pool: ["attributes.perception", "abilities.investigation"], difficulty: 7 },
          outcomes: {
            success: {
              next: "londonvagen",
              text: "Vid brottet sitter ett trögt, stickande vitt slem som håller på att lösas upp. Du får en del av det i en mörk, tät flaska innan det försvinner helt. Det finns ingen anledning för en axel att gå av så, och ändå gick båda.",
              effects: [{ type: "legacy", key: "giovanni-2:sparade-slemmet" }],
            },
            failure: {
              next: "londonvagen",
              text: "Något vitt och kladdigt vid brottet, som försvinner medan du ser på. Axlarna borde inte ha gått av.",
            },
          },
        },
        {
          id: "medaljongen",
          label: "Ta medaljongen och diktboken.",
          intent: "Lämna dem till någon som saknar honom.",
          outcomes: {
            auto: {
              next: "londonvagen",
              text: "Kvinnan i medaljongen har något bekant över sig. Det är först i London du förstår vad: hon liknar galionsfiguren på Havsmånen.",
              effects: [
                { type: "legacy", key: "giovanni-2:tog-vances-medaljong" },
                {
                  type: "item",
                  key: "vances-medaljong",
                  name: "Vances medaljong",
                  description: "Svedd, med en målning av en vacker spansk kvinna.",
                  state: "worn",
                },
              ],
            },
          },
        },
        {
          id: "dorren",
          label: "Lägg handen på vagnsdörren och se vem som rörde den.",
          intent: "Se det som de levande inte ser.",
          requires: [{ type: "trait", ref: "disciplines.auspex", min: 2 }],
          outcomes: {
            auto: {
              next: "londonvagen",
              text: "Män av egyptisk härkomst, med auror i frenesi genom hela anfallet, trots att det de gjorde var kliniskt och exakt. Mannen med den svarta läkarväskan skar ut hjärtat med kirurgisk precision. Han var förvirrad. Och det finns något annat runt dem, magiskt, som du inte känner igen.",
              effects: [{ type: "legacy", key: "giovanni-2:sag-mordarna" }],
            },
          },
        },
      ],
    },
    londonvagen: {
      id: "londonvagen",
      text: "Det är många mil kvar till London. Du tar en av hästarna som betar vid diket, rider barbacka genom natten och når staden tre timmar före gryningen. Vance nämnde ett värdshus. Det är det enda namn du har.",
      choices: [
        {
          id: "rosewood",
          label: "Rid till värdshuset Rosewood vid Piazza.",
          intent: "Börja där han skulle ha börjat.",
          outcomes: {
            auto: {
              next: "END",
              text: "Rosewood ligger vid Piazza, rent och osmyckat. Dörren står öppen, fast det är mitt i natten.",
              effects: [
                { type: "flag", key: "europa.akt3-london", value: true },
                {
                  type: "move",
                  place: "rosewood",
                  reason: "travel",
                  note: "Du kom till London tre timmar före gryningen den trettionde augusti, med en död arkonts sista ord i huvudet: värdshuset Rosewood.",
                },
                { type: "release" },
              ],
            },
          },
        },
      ],
    },
  },
};
