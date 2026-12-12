import { describe, expect, it } from "vitest";
import {
  applyOwnerAct,
  chapterReaction,
  extractionChapter,
  fearFrom,
  ownerLine,
  stanceOf,
  staffLeaves,
  staffLine,
  STAFF_LINE,
  type PersonState,
} from "../src/index.ts";

const base: PersonState = {
  kind: "forestandare",
  temperament: "plikttrogen",
  loyalty: 3,
  fear: 1,
  trust: 1,
  knows: "vet-inte",
};

describe("människorna i tillgångarna (12 dec)", () => {
  it("sju lägen av lojalitet och rädsla", () => {
    expect(stanceOf({ ...base, loyalty: 5, fear: 0 })).toBe("hangiven");
    expect(stanceOf(base)).toBe("lojal");
    expect(stanceOf({ ...base, loyalty: 2, fear: 1 })).toBe("plikttrogen");
    expect(stanceOf({ ...base, loyalty: 3, fear: 4 })).toBe("radd");
    expect(stanceOf({ ...base, loyalty: 1, fear: 0 })).toBe("bitter");
    expect(stanceOf({ ...base, loyalty: 0, fear: 0 })).toBe("pa-vag");
    expect(stanceOf({ ...base, loyalty: 1, fear: 5 })).toBe("fara");
  });

  it("hårt uttag gör rädd och mindre lojal; varsamt tvärtom", () => {
    expect(fearFrom("utsugning")).toBe(5);
    const p = extractionChapter(extractionChapter({ ...base, fear: fearFrom("hart") }, "hart"), "hart");
    expect(p.loyalty).toBe(1);
    expect(stanceOf(p)).toBe("fara");
    expect(extractionChapter(base, "varsamt").loyalty).toBe(4);
  });

  it("två besök får hen att ana, att ge sig till känna gör att hen vet", () => {
    const once = applyOwnerAct(base, "tala").person;
    expect(once.knows).toBe("anar");
    expect(applyOwnerAct(base, "ge-sig-till-kanna").person.knows).toBe("vet");
  });

  it("den bittra säger nej till en tjänst, och hot gör en fara av den som redan är rädd", () => {
    expect(applyOwnerAct({ ...base, loyalty: 1, fear: 0, trust: 3 }, "be-om-tjanst").refused).toBeTruthy();
    const threatened = applyOwnerAct({ ...base, loyalty: 2, fear: 3 }, "hota").person;
    expect(stanceOf(threatened)).toBe("fara");
    expect(chapterReaction(threatened)).toEqual({ kind: "anmaler", deed: "anmald" });
  });

  it("en ghoul utan blod blir rädd och säger det ägaren vill höra", () => {
    const g: PersonState = { ...base, kind: "ghoul", loyalty: 3, fear: 1, unfed: 6 };
    expect(stanceOf(g)).toBe("radd");
    expect(ownerLine("Sara Holt", { ...g, unfed: 5 })).toContain("Händerna säger något annat");
  });

  it("raden säger vad hen vet om ägaren", () => {
    expect(ownerLine("Marja Lind", { ...base, loyalty: 1, fear: 0 })).toContain("vem det nu är");
    expect(ownerLine("Marja Lind", { ...base, loyalty: 1, fear: 0, knows: "vet" })).toContain(
      "Hen menar dig",
    );
  });
});

describe("personalen under föreståndaren", () => {
  it("varje läge har en rad, och raden nämner både den anställda och föreståndaren", () => {
    for (const line of Object.values(STAFF_LINE)) {
      expect(line).toContain("{n}");
      expect(line).toContain("{k}");
    }
  });
  it("personalen ser ägaren genom föreståndaren, och ett hårt uttag märks i lönen", () => {
    const bitter = staffLine("Lollo", "Nadja", { ...base, loyalty: 1, fear: 1 }, "normalt");
    expect(bitter).toContain("Lollo");
    expect(bitter).toContain("Nadja");
    expect(staffLine("Lollo", "Nadja", base, "hart")).toContain("Lönen");
    expect(staffLine("Lollo", "Nadja", base, "varsamt")).not.toContain("Lönen");
  });
});

describe("personalen slutar", () => {
  it("går med föreståndaren", () => {
    expect(staffLeaves(base, "varsamt", true)).toBe(true);
  });
  it("går när uttaget är hårt och föreståndaren är bitter, men inte under en lojal", () => {
    expect(staffLeaves({ ...base, loyalty: 1, fear: 1 }, "hart", false)).toBe(true);
    expect(staffLeaves(base, "hart", false)).toBe(false);
    expect(staffLeaves({ ...base, loyalty: 1, fear: 1 }, "normalt", false)).toBe(false);
  });
});
