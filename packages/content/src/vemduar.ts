/**
 * Vem du är (14 december). En kort beskrivning av rollen, byggd av hennes egna val: hur ofta hon prövade lyckan,
 * om hon höll emot när det kostade, om odjuret fick plats och vad hon gav av sin Mänsklighet. Spelaren läser den
 * på Du-sidan och i mellanspelen; spelledningen använder samma nycklar som grupper i utvärderingen.
 *
 * Nyckeln räknas i databasen (profile_key), så att spelare och spelledning ser samma sak. Här finns bara orden.
 */
export type ProfileKey = "oskriven" | "fallen" | "hungrig" | "trogen" | "djarv" | "varsam" | "avvaktande";

export interface Profile {
  name: string;
  /** Till spelaren, i andra person. */
  text: string;
  /** Till spelledningen: vad som gav beskrivningen. */
  rule: string;
}

export const PROFILES: Record<ProfileKey, Profile> = {
  oskriven: {
    name: "Ännu oskriven",
    text: "Natten har inte hunnit forma dig. Några val till, så syns det vem du är.",
    rule: "Färre än fem val.",
  },
  fallen: {
    name: "Den som har fallit",
    text: "Du har betalat för dina val med det som gjorde dig mänsklig. Det du gav bort kommer inte tillbaka av sig självt.",
    rule: "Förlorade två eller fler i Mänsklighet.",
  },
  hungrig: {
    name: "Den hungriga",
    text: "Blodet styr dina nätter mer än du vill medge. Du har gett odjuret plats, och det minns var dörren står.",
    rule: "Odjuret tog över minst en gång, eller sex eller fler i blod förbrukat.",
  },
  trogen: {
    name: "Den som håller fast",
    text: "När det kostade höll du emot. Ditt samvete är ett ljus du skyddar med handen.",
    rule: "Höll emot i ett samvetsslag och förlorade ingen Mänsklighet.",
  },
  djarv: {
    name: "Den djärva",
    text: "Du låter tärningarna avgöra hellre än att vänta. Det har gett dig segrar, och ärr.",
    rule: "Minst hälften av valen var slag.",
  },
  varsam: {
    name: "Den varsamma",
    text: "Du väljer vägar där ingenting behöver prövas. Det håller dig hel, men en natt räcker det inte.",
    rule: "Färre än vart femte val var ett slag.",
  },
  avvaktande: {
    name: "Den avvaktande",
    text: "Du väger varje steg och prövar lyckan bara när du måste. Andra har svårt att läsa dig.",
    rule: "Ingen av de andra.",
  },
};

export const PROFILE_KEYS = Object.keys(PROFILES) as ProfileKey[];

export const profileOf = (key: string | null | undefined): Profile =>
  PROFILES[(key ?? "oskriven") as ProfileKey] ?? PROFILES.oskriven;
