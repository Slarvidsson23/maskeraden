/**
 * Följder för den som drabbas, för synder som skrevs innan effekten `affected` fanns (manusinventeringen,
 * korrigeringsplanen 12 december). Läggs på valet vid sammanställningen, som avsikterna, i varje utfall där synden
 * faktiskt blev en gärning. Nya berättelser skriver följden direkt i valet; följdmallen i CI stoppar en ny synd
 * utan följd.
 */
import type { Effect, Story } from "../../rules-engine/src/index.ts";

type Folj = Extract<Effect, { type: "affected" }>;
const f = (person: string, key: string, kind: Folj["kind"], place: string, note: string): Folj => ({
  type: "affected",
  person,
  key,
  kind,
  place,
  note,
});

export const FOLJDER: Readonly<Record<string, Folj>> = {
  "fe-farjan/band/ord": f(
    "{band}",
    "band.farjan-ordet",
    "mote",
    "hemma",
    "Hen fick ditt ord om något du visste var farligt.",
  ),
  "kap-gra-rocken-koper/start/salj": f(
    "Viktor",
    "viktor.salt",
    "skada",
    "kaj-4",
    "Det han såg på kaj 4 ligger nu hos mannen i grå rock. Han vet inte om det än.",
  ),
  "kap-gra-rocken-koper/start/pressa": f(
    "Viktor",
    "viktor.pressat",
    "mote",
    "kaj-4",
    "Mannen i grå rock vet nu att någon frågar. Han kommer att fråga vem som har sett honom.",
  ),
  "svara-innan/samtalet/ljug": f(
    "{band}",
    "band.ljog-hemma",
    "skada",
    "hemma",
    "Hen ringde dig hemma, och du ljög om var du var.",
  ),
  "avskedet/start/behall": f("{band}", "band.behallen", "skada", "hemma", "Hen ville gå. Du lät hen inte."),
  "kiosken/start/dricka": f(
    "Elin Strand",
    "elin.rokpausen",
    "skada",
    "vantsalen",
    "Hon kom tillbaka från rökpausen och mindes inte de tio minuterna. Hon tar inte rökpaus ensam längre.",
  ),
  "svaret/start/mer": f(
    "{band}",
    "band.mer-lognar",
    "skada",
    "hemma",
    "Hen fick fler lögner att hålla reda på.",
  ),
  "fodelsedagen/dinner/feed": f(
    "Servitrisen på Stjärnan",
    "fodelsedagen.servitrisen",
    "skada",
    "hemma",
    "Hon minns inget av kylrummet. Hon fick gå hem tidigt med yrsel.",
  ),
  "hungern-pa-nattbussen/start/sip": f(
    "Mannen på nattbussen",
    "nattbussen.sov",
    "skada",
    "sodra-torget",
    "Han vaknade vid ändhållplatsen, blek och yr, och missade sitt pass.",
  ),
  "hungern-pa-nattbussen/woke/silence": f(
    "Mannen på nattbussen",
    "nattbussen.tystad",
    "skada",
    "sodra-torget",
    "Han kämpade emot och du höll för hans mun. Han tar inte nattbussen längre.",
  ),
  "hungern-pa-nattbussen/after/go": f(
    "Mannen på nattbussen",
    "nattbussen.lamnad",
    "skada",
    "sodra-torget",
    "Föraren hittade honom vid ändhållplatsen och ringde ambulans.",
  ),
  "den-som-minns/start/erase": f(
    "Mikael",
    "mikael.raderad",
    "skada",
    "vantsalen",
    "Han minns inte att han kände dig. Servetten med numret ligger kvar i hans ficka, och han vet inte varför.",
  ),
  "den-som-minns/start/follow": f(
    "Mikael",
    "mikael.foljd",
    "skada",
    "vantsalen",
    "Han kände att någon följde efter honom på perrongen. Han tar en senare tåg nu.",
  ),
  "den-som-minns/insists/smash": f(
    "Mikael",
    "mikael.telefonen",
    "skada",
    "vantsalen",
    "Telefonen med bilderna på dottern gick sönder mot golvet.",
  ),
  "signes-forsta-gryning/start/ruth": f(
    "Signe",
    "signe.ruth",
    "skada",
    "farjeterminalen",
    "Ruth hämtade henne innan gryningen. Ingen vet vad hovet bestämde.",
  ),
  "artikeln/start/radera": f(
    "Lea Nordin",
    "lea.raderad",
    "skada",
    "sista-skiftet",
    "Artikeln hon arbetat på i tre veckor är borta. Hon tror att hon själv raderade den.",
  ),
  "nattjobbet/start/pasarna": f(
    "Lisen",
    "lisen.pasarna",
    "skada",
    "varvet",
    "Påsarna du tog var hennes. Hon får gå ett pass till för att de ska stämma.",
  ),
};

/** Följderna på valen, i varje utfall där synden blev en gärning. */
export function withFollowups(s: Story): Story {
  const nodes = Object.fromEntries(
    Object.entries(s.nodes).map(([id, n]) => [
      id,
      {
        ...n,
        choices: n.choices.map((c) => {
          const folj = FOLJDER[`${s.id}/${id}/${c.id}`];
          if (!folj) return c;
          const outcomes = Object.fromEntries(
            Object.entries(c.outcomes).map(([k, o]) =>
              !o || o.sin === null ? [k, o] : [k, { ...o, effects: [...(o.effects ?? []), folj] }],
            ),
          );
          return { ...c, outcomes };
        }),
      },
    ]),
  );
  return { ...s, nodes };
}
