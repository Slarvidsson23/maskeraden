/**
 * Kvällen vid färjan, från två håll och vid olika tider. Hedda håller färjan, får med sig Viktors kopia och ber
 * Jon förvara den. Jon loggar in senare: Sedan sist säger att någon vill något av honom, och på Färjeläget ligger
 * färjan kvar utan att han får veta vem som höll den. Han skriver ett motkrav, blir avbruten och har kvar sitt utkast.
 * Hedda ser motkravet under Sedan sist och godtar det. Kopian är hos Jon.
 *
 * Servicerollen sätter bara upp läget före kvällen (tråden, scenariot och färdigheter som gör slagen säkra) och
 * återställer scenariot efteråt, så att provet inte påverkar Vittnet från kaj 4.
 */
import { expect, test, type Browser, type Page } from "@playwright/test";
import {
  a11y,
  account,
  admin,
  card,
  go,
  openAs,
  readyPlayer,
  reloadTo,
  sectionWith,
  type A11yIssue,
  multiplayer,
} from "./support.ts";

const KAJ4 = "vittnet-fran-kaj-4";

test("Kvällen vid färjan: en förändring, ett erbjudande och Sedan sist", async ({ browser }) => {
  await multiplayer();
  const scenario = await admin.from("scenario").select("id, status").eq("slug", KAJ4).single();
  const pages: [string, Page][] = [];
  try {
    await admin.from("scenario").update({ status: "active" }).eq("id", scenario.data!.id);
    // Kopian finns en gång i staden. Provet körs flera gånger, så den läggs tillbaka i skåpet först.
    await admin.from("evidence").delete().eq("story_key", "kaj4.viktors-kopia");
    await admin
      .from("scenario_clock")
      .update({ value: 0 })
      .eq("scenario_id", scenario.data!.id)
      .eq("key", "farjan");
    await play(browser, pages);
  } catch (e) {
    for (const [name, p] of pages) {
      const snap = await p
        .locator("body")
        .ariaSnapshot()
        .catch(() => "(ingen bild)");
      console.log(`\n===== ${name} =====\n${snap}`);
    }
    throw e;
  } finally {
    await admin.from("scenario").update({ status: scenario.data!.status }).eq("id", scenario.data!.id);
    await admin
      .from("scenario_clock")
      .update({ value: 0 })
      .eq("scenario_id", scenario.data!.id)
      .eq("key", "farjan");
  }
});

async function play(browser: Browser, pages: [string, Page][]) {
  const run = crypto.randomUUID().slice(0, 6);
  const hedda = await account(`hedda-${run}@example.com`);
  const jon = await account(`jon-${run}@example.com`);
  const heddaId = await readyPlayer(hedda, `hedda_${run}`, "Hedda Lind", "en kvinna i grå rock", "brujah");
  const jonId = await readyPlayer(jon, `jon_${run}`, "Jon Ahl", "en man med cykelhjälm", "nosferatu");
  const issues: A11yIssue[] = [];

  // Hedda har kommit till andra steget i tråden. Slagen ska inte avgöra provet.
  await admin.from("character_flag").insert([
    { character_id: heddaId, key: "fe.1", value: true },
    { character_id: heddaId, key: "fn.viktor-reser", value: true },
  ]);
  const sheet = await admin
    .from("character_sheet")
    .select("attributes, abilities")
    .eq("character_id", heddaId)
    .single();
  await admin
    .from("character_sheet")
    .update({
      attributes: { ...(sheet.data!.attributes as object), manipulation: 5, dexterity: 5 },
      abilities: { ...(sheet.data!.abilities as object), subterfuge: 5, athletics: 5 },
    })
    .eq("character_id", heddaId);
  // Hedda vet vad Jon heter. Jon vet inte vad Hedda heter.
  const jonPersona = await admin
    .from("persona")
    .select("id")
    .eq("character_id", jonId)
    .eq("is_primary", true)
    .single();
  await admin.from("recognition").insert({
    observer_character_id: heddaId,
    persona_id: jonPersona.data!.id,
    level: 2,
    face_known: true,
    name_known: true,
  });

  const pHedda = await openAs(browser, hedda);
  pages.push(["Hedda", pHedda]);

  await test.step("Hedda håller färjan och tar kopian", async () => {
    await go(pHedda, "Karta");
    const stories = sectionWith(pHedda, "I staden i natt");
    await card(pHedda, ".mk-card", "Kvällen vid färjan")
      .getByRole("button", { name: "Gå dit", exact: true })
      .click();
    await expect(stories).toContainText("gate 3");
    await stories.getByRole("button", { name: "Be vakten hålla grinden en kvart.", exact: true }).click();
    // Slaget kan gå åt båda hållen (ettor tar ut lyckade tärningar). Provet följer det som händer.
    const both = stories.getByRole("listitem").filter({ hasText: "Få Viktor genom grinden" });
    await expect(both).toBeVisible();
    const held = (await stories.getByText("vakten tittar på klockan").count()) > 0;
    if (!held) {
      // Färjan ska ligga kvar för Jon ändå, som om Hedda hade lyckats.
      const sc = await admin.from("scenario").select("id").eq("slug", KAJ4).single();
      await admin
        .from("scenario_clock")
        .update({ value: 1 })
        .eq("scenario_id", sc.data!.id)
        .eq("key", "farjan");
    }
    // Förutsättningarna visas först när spelaren ber om dem.
    await both.getByText("Visa förutsättningar").click();
    await expect(both).toContainText(held ? "mot 5" : "mot 8");
    await both
      .getByRole("button", { name: "Få Viktor genom grinden och spring sedan till skåpet.", exact: true })
      .click();
    // Lyckas det tar hon båda. Annars väljer hon vad som skyddas först: kopian.
    const take = stories.getByRole("button", { name: "Ta kopian.", exact: true });
    const run = stories.getByRole("button", { name: "Spring till skåpet.", exact: true });
    await expect(take.or(run)).toBeVisible();
    if (await run.isVisible()) {
      await expect(stories).toContainText("Du har ett par sekunder");
      await run.click();
      await stories
        .getByRole("button", { name: "Ta kopian och gå tillbaka till gaten.", exact: true })
        .click();
      await stories.getByRole("button", { name: "Gå därifrån med kopian.", exact: true }).click();
      await expect(stories.getByRole("status")).toContainText("plastpåse");
    } else {
      await take.click();
      await expect(stories.getByRole("status")).toContainText("plastpåsen");
    }
  });

  await test.step("Hedda ber Jon förvara kopian, och läser igenom innan hon skickar", async () => {
    await go(pHedda, "Kontaktbok");
    const evidence = card(pHedda, ".mk-card", "Viktors kopia av filmen");
    await evidence.getByText("Be någon förvara det").click();
    await evidence.getByRole("combobox", { name: "Vem", exact: true }).selectOption({ label: "Jon Ahl" });
    await evidence
      .getByRole("textbox", { name: "Vad du lovar i gengäld" })
      .fill("Jag står för skulden om hovet frågar.");
    await evidence.getByRole("button", { name: "Läs igenom innan du skickar" }).click();
    await expect(evidence).toContainText("Bara Jon Ahl ser det här");
    await evidence.getByRole("button", { name: "Skicka erbjudandet till Jon Ahl" }).click();
    await expect(pHedda.getByRole("status").filter({ hasText: "Erbjudandet är skickat" })).toBeVisible();
    await a11y(pHedda, "Kontakter med erbjudande", issues);
  });

  // Jon loggar in senare, när Hedda redan har gått.
  const pJon = await openAs(browser, jon);
  pages.push(["Jon", pJon]);

  await test.step("Jon ser i Sedan sist att någon vill något av honom", async () => {
    await go(pJon, "I natt");
    const since = sectionWith(pJon, "Sedan sist");
    await expect(since).toContainText("ber dig förvara något");
    await expect(since).not.toContainText("Hedda");
    await expect(sectionWith(pJon, "Kräver svar")).toContainText("ber dig förvara något");
    await a11y(pJon, "I natt med Sedan sist", issues);
  });

  await test.step("Färjan ligger kvar för Jon, men han får inte veta vem som höll den", async () => {
    await go(pJon, "Karta");
    const stories = sectionWith(pJon, "I staden i natt");
    await card(pJon, ".mk-card", "Färjan ligger kvar")
      .getByRole("button", { name: "Gå dit", exact: true })
      .click();
    await expect(stories).toContainText("ligger kvar med motorn igång");
    await expect(stories).not.toContainText("Hedda");
    await stories.getByRole("button", { name: "Kliv ombord innan den går.", exact: true }).click();
    await expect(stories.getByRole("status")).toContainText("sportbag");
  });

  await test.step("Jon skriver ett motkrav, blir avbruten och har kvar utkastet", async () => {
    await go(pJon, "Kontaktbok");
    const offers = sectionWith(pJon, "Erbjudanden");
    await expect(offers).toContainText("Jag står för skulden om hovet frågar.");
    await offers
      .getByRole("textbox", { name: "Eller ställ ett motkrav" })
      .fill("Om du inte nämner mig för Ruth.");
    await reloadTo(pJon, "Kontaktbok");
    const again = sectionWith(pJon, "Erbjudanden");
    await expect(again.getByRole("textbox", { name: "Eller ställ ett motkrav" })).toHaveValue(
      "Om du inte nämner mig för Ruth.",
    );
    await again.getByRole("button", { name: "Skicka motkravet" }).click();
    await expect(again).toContainText("Motkrav");
  });

  await test.step("Hedda ser motkravet under Sedan sist och godtar det", async () => {
    await reloadTo(pHedda, "I natt");
    const since = sectionWith(pHedda, "Sedan sist");
    await expect(since).toContainText("med ett motkrav");
    await since.getByRole("button", { name: "Öppna i Kontaktboken" }).first().click();
    const offers = sectionWith(pHedda, "Erbjudanden");
    await expect(offers).toContainText("Om du inte nämner mig för Ruth.");
    await offers.getByRole("button", { name: "Godta motkravet och lämna över det" }).click();
    await expect(offers).toContainText("Godtaget");
  });

  await test.step("Kopian är hos Jon, och båda ser vad som lovades", async () => {
    await reloadTo(pJon, "Kontaktbok");
    const offers = sectionWith(pJon, "Erbjudanden");
    await expect(offers).toContainText("Hos dig.");
    await expect(offers).toContainText("Jag står för skulden om hovet frågar.");
    await expect(sectionWith(pJon, "Bevis du har")).toContainText("Viktors kopia av filmen");
    await a11y(pJon, "Kontakter efter överlämningen", issues);
  });

  expect(issues, issues.map((i) => `${i.where}: ${i.id}`).join("\n")).toEqual([]);
}
