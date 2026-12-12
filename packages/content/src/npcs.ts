/**
 * Bifigurer som stories och öppningar kan referera till med nyckel. Samma nycklar finns i databasens
 * npc-tabell (supabase/seed.sql); ett test håller dem i takt.
 */
export interface NpcInfo {
  slug: string;
  name: string;
  kind: "human" | "vampire" | "ghoul";
}

export const NPCS: readonly NpcInfo[] = [
  { slug: "agnes-wrede", name: "Agnes Wrede", kind: "vampire" },
  { slug: "carl-holm", name: "Carl Holm", kind: "vampire" },
  { slug: "ruth", name: "Ruth", kind: "vampire" },
  { slug: "nadja", name: "Nadja Ryd", kind: "vampire" },
  { slug: "viktor", name: "Viktor Ed", kind: "human" },
  { slug: "disa", name: "Disa West", kind: "human" },
  { slug: "marit-berg", name: "Marit Berg", kind: "human" },
  { slug: "annika-salo", name: "Annika Salo", kind: "human" },
  { slug: "lea-nordin", name: "Lea Nordin", kind: "human" },
  { slug: "bo-vik", name: "Bo Vik", kind: "human" },
  { slug: "inez-sand", name: "Inez Sand", kind: "ghoul" },
  { slug: "elin-strand", name: "Elin Strand", kind: "human" },
  { slug: "alva-hed", name: "Alva Hed", kind: "vampire" },
  { slug: "tove-svarte", name: "Tove Svarte", kind: "vampire" },
  // Harpyorna (Björn, 12 december): två Toreador, en ung Ventrue och en Malkavian som säger sig vara Toreador.
  { slug: "henrietta-lowe", name: "Henrietta Löwe", kind: "vampire" },
  { slug: "felix-ahlgren", name: "Felix Ahlgren", kind: "vampire" },
  { slug: "oscar-rehn", name: "Oscar Rehn", kind: "vampire" },
  { slug: "margit-sjoo", name: "Margit Sjöö", kind: "vampire" },
];
