/**
 * Nattboken i alla bredder (N6, och granskningens R5 och NG3): en ny spelare med en färdig rollperson öppnar varje
 * del i 320, 390, 768, 1024 och 1440 px och vid 200 % zoom. Ingen sida får rulla i sidled (WCAG 1.4.10), delarna ska
 * gå att nå, och axe ska inte hitta något i Natten och i Människorna.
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

test("Nattboken i fem bredder och vid 200 % zoom", async ({ browser }) => {
  const a = await account(`bredder-${crypto.randomUUID().slice(0, 8)}@example.com`);
  await fn(a, "account/onboarding", {
    signum: `Bredd${crypto.randomUUID().slice(0, 4)}`,
    adult: true,
    conduct: true,
  });
  await fn(a, "characters", { premade: "brujah", gender: "kvinna" });
  const page = await openAs(browser, a);
  await expect(page.getByText("Sanna Brink").first()).toBeVisible();
  const issues: A11yIssue[] = [];
  for (const w of WIDTHS) {
    await test.step(w.name, async () => {
      await page.setViewportSize({ width: w.width, height: w.height });
      for (const p of PAGES) {
        await go(page, p);
        await noSideways(page, `${p} i ${w.name}`);
      }
      await go(page, "I natt");
      await a11y(page, `Natten i ${w.name}`, issues);
      await go(page, "Kontaktbok");
      await a11y(page, `Människorna i ${w.name}`, issues);
    });
  }
  for (const i of issues)
    console.log(`${i.where}: ${i.id} (${i.impact}) ${i.help} → ${i.targets.join(" | ")}`);
  expect(issues, "brister enligt axe").toEqual([]);
});
