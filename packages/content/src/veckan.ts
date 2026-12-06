/**
 * Bifigurernas vecka: vad Ruth, Viktor och Annika vill åstadkomma medan kaj 4 pågår, var deras gräns går, hur de
 * sätter press på ett sätt som är deras eget, och vad de gör om ingen söker upp dem.
 *
 * Dragen ligger som agendor i startdatan (supabase/seed.sql) med samma nyckel, och ett test ser till att de finns
 * där. Ett drag förhindras om någon spelare har mött bifiguren under de sista nätterna före det. Draget syns i
 * världen först: en notis i tidningen, ett rykte, en ingång för den som känner hen. Det blir aldrig en uppgift
 * med en lista att bocka av.
 */

export interface WeekMove {
  /** Nyckeln i scenario_agenda.move_key. */
  key: string;
  /** Nätter efter att scenariot startade. */
  afterNights: number;
  /** Ett möte med bifiguren under så här många nätter före draget förhindrar det. */
  quietNights: number;
  /** Vad som syns i staden, med spelets ord. */
  sign: string;
}

export interface NpcWeek {
  npc: string;
  name: string;
  /** Vad hen vill åstadkomma den här veckan. */
  goal: string;
  /** Vad hen aldrig gör. */
  limit: string;
  /** Hur hen sätter press, på sitt eget sätt. */
  pressure: string;
  moves: readonly WeekMove[];
}

export const NPC_WEEKS: readonly NpcWeek[] = [
  {
    npc: "ruth",
    name: "Ruth",
    goal: "Få filmen i sitt eget förvar innan seneschalen får tag i den.",
    limit: "Hon ljuger aldrig för fursten. Hon kan tiga, men hon ljuger inte.",
    pressure: "Hon erbjuder en tjänst inför vittnen, så att ett nej blir ett nej som alla har hört.",
    moves: [
      {
        key: "ruth.tjansten",
        afterNights: 2,
        quietNights: 2,
        sign: "En civilklädd kvinna frågar efter nattskiftet på kaj 4, och på Sista Skiftet ber Ruth högt om en tjänst.",
      },
    ],
  },
  {
    npc: "viktor",
    name: "Viktor Ed",
    goal: "Komma bort från staden utan att någon han bryr sig om blir skadad.",
    limit: "Han vittnar aldrig mot Annika, vad det än kostar honom.",
    pressure: "När han blir rädd ändrar han sin berättelse, och han gör det för fort.",
    moves: [
      {
        key: "viktor.andrar-sig",
        afterNights: 3,
        quietNights: 2,
        sign: "Vittnet från kaj 4 säger nu att han inte såg något alls. Tidningen har en kort notis om saken.",
      },
    ],
  },
  {
    npc: "annika-salo",
    name: "Annika Salo",
    goal: "Få veta var Viktor är.",
    limit: "Hon går inte till polisen. Det har hon lovat honom.",
    pressure: "Hon ställer samma enkla fråga igen och väntar, tills man hör sin egen motsägelse.",
    moves: [
      {
        key: "annika.samma-fraga",
        afterNights: 2,
        quietNights: 1,
        sign: "Hamninspektören uteblir från sitt pass, och under dörren hos den som känner henne ligger en lapp.",
      },
    ],
  },
];
