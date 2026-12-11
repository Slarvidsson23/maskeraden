/**
 * Nattboken i alla bredder (N6, och granskningens R5 och NG3): en ny spelare med var och en av de fyra färdiga
 * rollpersonerna öppnar varje del i 320, 390, 768, 1024 och 1440 px och vid 200 % zoom, i Chromium och Firefox.
 * Ingen sida får rulla i sidled (WCAG 1.4.10), delarna ska gå att nå, och axe ska inte hitta något i Natten och i
 * Människorna. Byggets ID står i varje resultat.
 */
import { expect, test, type Page } from "@playwright/test";
import { a11y, account, fn, go, openAs, type A11yIssue } from "./support.ts";

const WIDTHS: { name: string; width: number; height: number }[] = [
  { name: "320 px", width: 320, height: 720 },
  { name: "390 px", width: 390, height: 844 },
  { name: "768 px", width: 768, height: 1024 },
  { name: "1024 px", width: 1024, height: 768 },
  { name: "1440 px", width: 1440, height: 900 },
  // 200 % zoom i en webbläsare som är 1280 px bred: sidan läggs ut för 640 px.
  { name: "200 % zoom", width: 640, height: 400 },
];

const PAGES = [
  "I natt",
  "Kontaktbok",
  "Telefonen",
  "Inkorg",
  "Karta",
  "Scener",
  "Hov",
  "Rollformulär",
  "Tillhåll",
];

async function noSideways(page: Page, where: string) {
  const over = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  if (over > 1) {
    // Det som sticker ut, så att felet går att hitta utan att köra om provet.
    const wide = await page.evaluate(() => {
      const w = document.documentElement.clientWidth;
      return [...document.querySelectorAll("body *")]
        .filter((e) => e.getBoundingClientRect().right > w + 1)
        .slice(-8)
        .map((e) => {
          const r = e.getBoundingClientRect();
          return `${e.tagName.toLowerCase()}.${String(e.className).replace(/ /g, ".")} [${Math.round(r.left)}–${Math.round(r.right)}]`;
        });
    });
    console.log(`SIDLED ${where}: ${wide.join(" | ")}`);
  }
  expect(over, `${where} rullar i sidled`).toBeLessThanOrEqual(1);
}

/** De fyra färdiga rollpersonerna, en per klan, och den egna början som ska stå bredvid Nadja (omtestets R5). */
const ROLES = [
  { clan: "brujah", gender: "kvinna", name: "Sanna Brink", start: "Skiftet som inte fick lön" },
  { clan: "ventrue", gender: "man", name: "Wilhelm Lilliehöök", start: "Rederiets papper" },
  { clan: "toreador", gender: "man", name: "Elias Lind", start: "Bladet i magasinet" },
  { clan: "nosferatu", gender: "kvinna", name: "Ingrid Saar", start: "Rösten genom gallret" },
] as const;

for (const role of ROLES)
  test(`Nattboken i fem bredder och vid 200 % zoom: ${role.name}`, async ({ browser }, info) => {
    const a = await account(`bredder-${role.clan}-${crypto.randomUUID().slice(0, 8)}@example.com`);
    await fn(a, "account/onboarding", {
      signum: `Bredd${crypto.randomUUID().slice(0, 4)}`,
      adult: true,
      conduct: true,
    });
    await fn(a, "characters", { premade: role.clan, gender: role.gender });
    const page = await openAs(browser, a);
    await expect(page.getByText(role.name).first()).toBeVisible();
    // Byggets ID i varje resultat, så att ett fel går att knyta till rätt version.
    const build = (await page.locator("[data-bygg]").first().getAttribute("data-bygg")) ?? "okänt";
    info.annotations.push({ type: "bygg", description: build });
    console.log(`BYGG ${build} · ${info.project.name} · ${role.name}`);
    // Klanens egen början står bredvid Nadja, och hovets steg syns på hovets sida.
    await go(page, "I natt");
    await expect(
      page
        .locator("section")
        .filter({ has: page.getByRole("heading", { name: "Väntar på dig" }) })
        .last(),
    ).toContainText(role.start);
    await go(page, "Hov");
    await expect(page.getByRole("list", { name: "Vägen in i hovet" })).toContainText(
      "Presentation inte begärd",
    );
    const issues: A11yIssue[] = [];
    for (const w of WIDTHS) {
      await test.step(w.name, async () => {
        await page.setViewportSize({ width: w.width, height: w.height });
        for (const p of PAGES) {
          await go(page, p);
          await noSideways(page, `${p} i ${w.name} (${role.name}, ${info.project.name}, bygg ${build})`);
        }
        await go(page, "I natt");
        await a11y(page, `Natten i ${w.name} ${role.clan} ${info.project.name}`, issues);
        await go(page, "Kontaktbok");
        await a11y(page, `Människorna i ${w.name} ${role.clan} ${info.project.name}`, issues);
      });
    }
    for (const i of issues)
      console.log(`bygg ${build}: ${i.where}: ${i.id} (${i.impact}) ${i.help} → ${i.targets.join(" | ")}`);
    expect(issues, `brister enligt axe (bygg ${build})`).toEqual([]);
  });
