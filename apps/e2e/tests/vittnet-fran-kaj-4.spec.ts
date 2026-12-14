/**
 * Pilotens godkännandeprov: Vittnet från kaj 4, från en spelares första drag till ett beslut vid hovet.
 *
 * Fem spelare i var sin webbläsare:
 *   Ada   ny spelare. Gör onboarding och skapar sin rollperson i gränssnittet, får scenariots krok, jagar
 *         (och svaret tappas), viskar om filmen, skriver ett brev, blir skyldig en tjänst och kallas till förhör.
 *   Bo    får brevet, åberopar tjänsten, lämnar ett tips, presenterar sig vid hovet och söker en domän.
 *   Siv   tillsätts som sheriff, läser tipset, kallar Ada och förlorar sitt mandat när scenariot avgörs.
 *   Cleo  åskådare utan insyn: står bredvid hela tiden och får inte se något hon inte uppfattat.
 *   Tor   spelledning: startar scenariot, tillsätter sheriffen, erkänner Bo och hans domän och avgör scenariot.
 *
 * Allt som spelarna gör sker i gränssnittet. Servicerollen används bara till uppsättning, till att hoppa fram
 * i tiden när ett brev är på väg och till att kontrollera källdata som ingen spelare kan se.
 */
import { expect, test, type Browser, type Page } from "@playwright/test";
import {
  a11y,
  account,
  admin,
  flakyRealtime,
  fn,
  type A11yIssue,
  answerNextDialog,
  card,
  go,
  nav,
  openAs,
  readyPlayer,
  reloadTo,
  sectionWith,
  tab,
  multiplayer,
} from "./support.ts";

test("Vittnet från kaj 4: en intrig genom hela piloten", async ({ browser }) => {
  await multiplayer();
  const pages: [string, Page][] = [];
  try {
    await play(browser, pages);
  } catch (e) {
    // Vid fel: visa vad varje spelare hade framför sig.
    for (const [name, p] of pages) {
      const snap = await p
        .locator("body")
        .ariaSnapshot()
        .catch(() => "(ingen bild)");
      console.log(`\n===== ${name} =====\n${snap}`);
    }
    throw e;
  }
});

async function play(browser: Browser, pages: [string, Page][]) {
  const run = crypto.randomUUID().slice(0, 6);
  // Människorna på platserna prövas i röktestet. Här skulle de stå i varje scen och svara.
  await admin.from("npc_presence").delete().gte("from_hour", 0);

  // ---------- Uppsättning ----------
  const ada = await account(`ada-${run}@example.com`);
  const bo = await account(`bo-${run}@example.com`);
  const siv = await account(`siv-${run}@example.com`);
  const cleo = await account(`cleo-${run}@example.com`);
  const tor = await account(`tor-${run}@example.com`);
  await readyPlayer(bo, `bo_${run}`, "Bo Ek", "en man i sliten skinnjacka", "brujah");
  const sivId = await readyPlayer(
    siv,
    `siv_${run}`,
    "Siv Berg",
    "en kvinna med kortklippt grått hår",
    "ventrue",
  );
  await readyPlayer(cleo, `cleo_${run}`, "Cleo Ström", "en ung kvinna med kamera", "toreador");
  await readyPlayer(tor, `tor_${run}`, "Tor Vinge", "en äldre man i kamelhårsrock", "ventrue");
  await admin.from("platform_role").insert({ account_id: tor.accountId, role: "storyteller" });

  const pAda = await openAs(browser, ada);
  const pBo = await openAs(browser, bo);
  const pSiv = await openAs(browser, siv);
  const cleoNet = flakyRealtime();
  const pCleo = await openAs(browser, cleo, cleoNet.install);
  const issues: A11yIssue[] = [];
  const pTor = await openAs(browser, tor);
  pages.push(["Ada", pAda], ["Bo", pBo], ["Siv", pSiv], ["Cleo", pCleo], ["Tor", pTor]);

  await test.step("Ada går med och skapar sin rollperson", async () => {
    await expect(pAda.getByRole("heading", { name: "Välkommen till Vinterhamn", exact: true })).toBeVisible();
    await a11y(pAda, "Onboarding", issues);
    await pAda.getByRole("textbox", { name: /^Signum/ }).fill(`ada_${run}`);
    await pAda.getByLabel("Jag är 18 år eller äldre.", { exact: true }).check();
    await pAda.getByLabel(/Jag följer uppförandekoden/).check();
    await pAda.getByRole("button", { name: "Fortsätt", exact: true }).click();

    // Startsidan: Ada väljer Vinterhamn och en ny rollperson där.
    await expect(pAda.getByRole("heading", { name: "Vad vill du spela?" })).toBeVisible();
    await pAda.getByRole("button", { name: "Ny rollperson i Vinterhamn" }).click();
    await expect(pAda.getByText("Rollskaparen")).toBeVisible();
    await a11y(pAda, "Rollskaparen", issues);
    await pAda
      .getByRole("button", { name: /Nosferatu/ })
      .first()
      .click();
    await pAda.getByRole("button", { name: "5. Persona", exact: true }).click();
    await pAda.getByRole("textbox", { name: "Namn", exact: true }).fill("Ada Lund");
    await pAda.getByPlaceholder("en kvinna i grå kappa").fill("en kvinna i för stor regnrock");
    await pAda.getByRole("button", { name: "6. Granskning", exact: true }).click();
    await expect(pAda.getByText("Allt stämmer.")).toBeVisible();
    await pAda.getByRole("button", { name: "Skapa rollperson", exact: true }).click();
    // Efter skapandet öppnas I natt, med nästa drag överst.
    await expect(nav(pAda, "I natt")).toHaveAttribute("aria-current", "page");
    await expect(pAda.getByText("Ada Lund").first()).toBeVisible();
    await expect(sectionWith(pAda, "Väntar på dig")).toContainText("Nadja på Sista Skiftet");
    await a11y(pAda, "I natt för en ny rollperson", issues);

    // Lotsen visar vägen: rundturen byter vy och pekar ut det den talar om.
    await pAda.getByRole("button", { name: "Visa mig runt", exact: true }).click();
    const lots = pAda.getByRole("dialog", { name: "Det här är du" });
    await expect(lots).toBeVisible();
    await pAda.waitForTimeout(600);
    await a11y(pAda, "Lotsen", issues);
    for (let i = 0; i < 3; i++) await pAda.getByRole("button", { name: "Nästa", exact: true }).click();
    await expect(nav(pAda, "Karta")).toHaveAttribute("aria-current", "page");
    await expect(pAda.getByRole("dialog", { name: "Staden" })).toBeVisible();
    await pAda.waitForTimeout(600);
    await a11y(pAda, "Lotsen på kartan", issues);
    await pAda.getByRole("button", { name: "Stäng lotsen", exact: true }).click();
    await expect(pAda.getByRole("button", { name: "Visa mig runt", exact: true })).toHaveCount(0);
    await go(pAda, "I natt");
    await go(pAda, "Karta");
    await a11y(pAda, "Karta och jakt", issues);
  });

  await test.step("Spelledningen startar scenariot, och kroken når Ada i inkorgen", async () => {
    await go(pTor, "Personal");
    await tab(pTor, "Scenarier").click();
    await card(pTor, "tr", "Vittnet från kaj 4").getByRole("button", { name: "Öppna", exact: true }).click();
    await pTor.getByRole("button", { name: "Starta (krokarna skickas)", exact: true }).click();
    await expect(pTor.getByRole("heading", { name: /Vittnet från kaj 4 · Aktivt/ })).toBeVisible();

    await reloadTo(pAda, "Inkorg");
    await expect(tab(pAda, "Meddelanden")).toHaveAttribute("aria-selected", "true");
    await expect(pAda.getByText(/Ett USB-minne i ett kuvert utan frimärke/)).toBeVisible();
    // Nytt syns på raden. Att den har setts ändrar inget svarskrav.
    await expect(card(pAda, "article", /Ett USB-minne/)).toContainText("Nytt");
    await a11y(pAda, "Inkorg", issues);
  });

  await test.step("Ada jagar, svaret tappas, och jakten räknas ändå bara en gång", async () => {
    await go(pAda, "Karta");
    const hunt = sectionWith(pAda, "Jaktmarker");
    await hunt.getByRole("button", { name: /Söderport/ }).click();

    // Servern hinner spara jakten, men svaret når aldrig webbläsaren.
    let dropped = false;
    await pAda.route("**/functions/v1/actions/hunt", async (route) => {
      if (route.request().method() !== "POST" || dropped) return route.continue();
      dropped = true;
      await route.fetch();
      await route.abort("connectionreset");
    });
    await hunt.getByRole("button", { name: "Jaga", exact: true }).click();
    await expect(hunt.getByRole("alert")).toHaveText(/Ingen kontakt med servern/);
    await pAda.unroute("**/functions/v1/actions/hunt");

    // Ada försöker igen. Samma nyckel ger samma jakt.
    await hunt.getByRole("button", { name: "Jaga", exact: true }).click();
    await expect(hunt.getByRole("status")).toBeVisible();
    await expect(pAda.getByText("5 timmar kvar i natt")).toBeVisible();

    const { data: adaChar } = await admin
      .from("persona")
      .select("character_id")
      .eq("display_name", "Ada Lund")
      .single();
    const { count } = await admin
      .from("action")
      .select("id", { count: "exact", head: true })
      .eq("actor_character_id", adaChar!.character_id)
      .like("card_id", "hunt.%");
    expect(count, "en jakt, inte två").toBe(1);
  });

  await test.step("Alla möts vid kaj 4 och presenterar sig, utom Cleo", async () => {
    for (const p of [pAda, pBo, pSiv, pCleo]) {
      await go(p, "Karta");
      await card(p, ".mk-card.place", "Kaj 4")
        .getByRole("button", { name: "Gå in på Kaj 4", exact: true })
        .click();
      await expect(nav(p, "Scener")).toHaveAttribute("aria-current", "page");
    }
    for (const p of [pAda, pBo, pSiv]) {
      await p.getByRole("button", { name: "Presentera dig", exact: true }).click();
    }
    await expect(pAda.getByLabel("Scenen", { exact: true })).toContainText("Bo Ek");
    await expect(pAda.getByLabel("Scenen", { exact: true })).toContainText("Siv Berg");
    await expect(pCleo.getByLabel("Scenen", { exact: true })).toContainText("Ada Lund");
    await a11y(pCleo, "Scenen", issues);
  });

  const secret = "Jag har filmen från kaj 4. Säg inget.";
  await test.step("Ada viskar till Bo. Cleo ser att någon viskar, men inte vad", async () => {
    await pAda.getByRole("tab", { name: "Viska", exact: true }).click();
    await pAda.locator("form.scene-input select").selectOption({ label: "Bo Ek" });
    await pAda.getByLabel("Viska", { exact: true }).fill(secret);
    await pAda.getByRole("button", { name: "Skicka", exact: true }).click();
    await expect(pBo.getByLabel("Scenen", { exact: true })).toContainText(secret);

    // Något alla hör, så att vi vet att Cleos flöde har hunnit ikapp.
    await pAda.getByRole("tab", { name: "Säg", exact: true }).click();
    await pAda.getByLabel("Säg", { exact: true }).fill("Kallt vid vattnet i natt.");
    await pAda.getByRole("button", { name: "Skicka", exact: true }).click();
    await expect(pCleo.getByLabel("Scenen", { exact: true })).toContainText("Kallt vid vattnet i natt.");
    await expect(pCleo.getByLabel("Scenen", { exact: true })).toContainText(/viskar något till/);
    await expect(pCleo.getByLabel("Scenen", { exact: true })).not.toContainText(secret);
    await expect(pSiv.getByLabel("Scenen", { exact: true })).not.toContainText(secret);
  });

  await test.step("Cleos anslutning faller medan Siv talar. När hon är tillbaka kommer hon ikapp", async () => {
    cleoNet.drop = true;
    await pSiv.getByRole("tab", { name: "Säg", exact: true }).click();
    await pSiv.getByLabel("Säg", { exact: true }).fill("Någon har tappat en kamera här.");
    await pSiv.getByRole("button", { name: "Skicka", exact: true }).click();
    await expect(pBo.getByLabel("Scenen", { exact: true })).toContainText("Någon har tappat en kamera här.");
    await pCleo.waitForTimeout(1500);
    await expect(pCleo.getByLabel("Scenen", { exact: true })).not.toContainText(
      "Någon har tappat en kamera här.",
    );
    // Nätet är tillbaka.
    cleoNet.drop = false;
    await pCleo.evaluate(() => window.dispatchEvent(new Event("online")));
    await expect(pCleo.getByLabel("Scenen", { exact: true })).toContainText(
      "Någon har tappat en kamera här.",
    );
  });

  await test.step("I en lång scen ser den som kommer tillbaka det senaste först och kan läsa bakåt", async () => {
    const { data: where } = await siv.client.rpc("my_scene", { p_character: sivId });
    const sceneId = (where as { scene_id: string }).scene_id;
    for (let i = 1; i <= 105; i++)
      await fn(siv, "scenes/post", { sceneId, mode: "say", body: `Rad ${i} i en lång natt.` }, sivId);

    await reloadTo(pCleo, "Scener");
    const log = pCleo.getByLabel("Scenen", { exact: true });
    await expect(log).toContainText("Rad 105 i en lång natt.");
    await expect(log).not.toContainText("Kallt vid vattnet i natt.");
    await log.getByRole("button", { name: "Läs det som hände tidigare", exact: true }).click();
    await expect(log).toContainText("Kallt vid vattnet i natt.");
    await expect(log).toContainText("Rad 105 i en lång natt.");
  });

  const letter = "Kopian ligger i museets arkiv. Fråga efter bandet från kamera fyra.";
  await test.step("Ada skriver ett brev till Bo. Det når bara honom", async () => {
    await go(pAda, "Inkorg");
    await tab(pAda, "Brev").click();
    await pAda.getByLabel("Mottagare", { exact: true }).selectOption({ label: "Bo Ek" });
    await pAda.getByLabel("Brevet", { exact: true }).fill(letter);
    await pAda.getByRole("button", { name: "Skicka med bud", exact: true }).click();
    await expect(pAda.getByText("Brevet är på väg.")).toBeVisible();

    // Ett bud tar en kvart. Provet hoppar fram i tiden.
    await admin
      .from("letter")
      .update({ deliver_at: new Date(Date.now() - 60_000).toISOString() })
      .eq("body", letter);
    const delivered = await admin.rpc("deliver_letters");
    expect(delivered.error).toBeNull();

    await reloadTo(pBo, "Inkorg");
    await tab(pBo, "Brev").click();
    await expect(pBo.getByText(letter)).toBeVisible();
    await expect(pBo.getByText(/Från Ada Lund/)).toBeVisible();

    await reloadTo(pCleo, "Inkorg");
    await tab(pCleo, "Brev").click();
    await expect(pCleo.getByText("Inga brev än.")).toBeVisible();
    await expect(pCleo.getByText(letter)).toHaveCount(0);
  });

  await test.step("Ada följer kaj 4 på egen hand: kvittot i garderoben och nattköket", async () => {
    await go(pAda, "Karta");
    const stories = sectionWith(pAda, "I staden i natt");
    await card(pAda, ".mk-card", "Garderobskvittot")
      .getByRole("button", { name: /^Starta\b/ })
      .click();
    await stories.getByRole("button", { name: "Ta kvittot.", exact: true }).click();
    await stories.getByRole("button", { name: "Ring och fråga hur han mår.", exact: true }).click();
    await expect(stories.getByRole("status")).toContainText("Viktor svarar");
    await card(pAda, ".mk-card", "Två koppar kvar")
      .getByRole("button", { name: /^Starta\b/ })
      .click();
    await stories.getByRole("button", { name: "Erbjud hjälp i eget namn.", exact: true }).click();
    await expect(stories.getByRole("status")).toContainText("Tre skift");
  });

  await test.step("Cleo börjar sin första natt i staden. Nadja väntar på henne i I natt", async () => {
    await reloadTo(pCleo, "I natt");
    const waiting = sectionWith(pCleo, "Väntar på dig");
    await expect(waiting).toContainText("Nadja på Sista Skiftet");
    // Tredje omtestet: Toreadoren har en egen början bredvid Nadja.
    await expect(waiting).toContainText("Bladet i magasinet");
    await waiting.getByRole("button", { name: "Starta Nadja på Sista Skiftet" }).click();
    const story = sectionWith(pCleo, "I staden i natt");
    await expect(story).toContainText("1 timme betald när du började");
    await expect(story.getByRole("list", { name: "Dina val" })).toContainText("Inget slag");
    await expect(pCleo.getByRole("heading", { name: "Nadja på Sista Skiftet", exact: true })).toBeFocused();
    await story
      .getByRole("button", { name: "Sätt dig och säg som det är: du är ny och vet ingenting.", exact: true })
      .click();
    await expect(story.getByRole("list", { name: "Det här ändrades" })).toContainText(
      "Nadja Ryd kommer ihåg det här.",
    );
    await story
      .getByRole("button", { name: "Fråga om det finns något du kan göra för stället.", exact: true })
      .click();
    await story.getByRole("button", { name: "Ta väskan.", exact: true }).click();
    await expect(story.getByRole("status")).toContainText("Väskan är lätt nu");
    await expect(sectionWith(pCleo, "Dagbok")).toContainText("Nadja på Sista Skiftet");
    await a11y(pCleo, "Karta med dagbok", issues);

    await reloadTo(pCleo, "I natt");
    await expect(sectionWith(pCleo, "Väntar på dig")).toContainText("Nattkliniken");
    await a11y(pCleo, "I natt med det som väntar", issues);
    await go(pCleo, "Kontaktbok");
    await expect(sectionWith(pCleo, "Människor du har mött")).toContainText("Nadja Ryd");
  });

  await test.step("Bo svarar Disa. Ada får veta att någon svarade, men inte vem", async () => {
    await reloadTo(pBo, "I natt");
    const need = card(pBo, "article", "Mat till ett inställt skift");
    await expect(need).toContainText("Disa i nattköket");
    answerNextDialog(pBo, "Jag ordnar soppa till skiftet.");
    await need.getByRole("button", { name: "Svara", exact: true }).click();
    await expect(pBo.getByText("Ditt svar är skickat.")).toBeVisible();

    await reloadTo(pAda, "I natt");
    await expect(pAda.getByText(/Någon har svarat Disa/)).toBeVisible();
    await expect(pAda.getByText(/Bo Ek.*Disa|Disa.*Bo Ek/)).toHaveCount(0);

    await go(pBo, "Kontaktbok");
    const met = sectionWith(pBo, "Människor du har mött");
    await expect(met).toContainText("Disa West");
    await expect(met).toContainText("tycker om dig");
    await a11y(pBo, "Kontakter med bifigurer", issues);
  });

  await test.step("Ada blir skyldig Bo en tjänst, och Bo åberopar den", async () => {
    await go(pAda, "Hov");
    await tab(pAda, "Tjänster").click();
    await pAda.getByLabel("Med vem", { exact: true }).selectOption({ label: "Bo Ek" });
    await pAda.getByLabel("Vem är skyldig", { exact: true }).selectOption("debtor");
    await pAda.getByPlaceholder("Vad tjänsten gäller").fill("Att Bo håller tyst om filmen.");
    await pAda.getByRole("button", { name: "Föreslå", exact: true }).click();
    await expect(card(pAda, "article", "Att Bo håller tyst om filmen.")).toContainText("föreslagen");

    const { data: saved } = await admin
      .from("boon")
      .select(
        "status, creditor_persona:creditor_persona_id (display_name), debtor_persona:debtor_persona_id (display_name)",
      )
      .eq("terms", "Att Bo håller tyst om filmen.");
    expect(saved).toHaveLength(1);

    await reloadTo(pBo, "Hov");
    await tab(pBo, "Tjänster").click();
    const boon = card(pBo, "article", "Att Bo håller tyst om filmen.");
    await boon.getByRole("button", { name: "Bekräfta", exact: true }).click();
    await boon.getByRole("button", { name: "Åberopa", exact: true }).click();
    const krav = pBo.getByRole("dialog", { name: "Kräv in tjänsten" });
    await krav.getByLabel("Vad begär du?").fill("Gå till sheriffen och berätta vad du såg.");
    await krav.getByRole("button", { name: "Kräv in", exact: true }).click();
    await expect(boon).toContainText("åberopad");

    await reloadTo(pAda, "Hov");
    await tab(pAda, "Tjänster").click();
    const mine = card(pAda, "article", "Att Bo håller tyst om filmen.");
    await expect(mine).toContainText("Gå till sheriffen och berätta vad du såg.");
    await mine.getByRole("button", { name: "Infria", exact: true }).click();
    const svar = pAda.getByRole("dialog", { name: "Svara" });
    await svar.getByLabel("Ditt svar").fill("Jag går till sheriffen i morgon natt.");
    await svar.getByRole("button", { name: "Skicka", exact: true }).click();

    await reloadTo(pBo, "Hov");
    await tab(pBo, "Tjänster").click();
    await card(pBo, "article", "Att Bo håller tyst om filmen.")
      .getByRole("button", { name: "Skulden är betald", exact: true })
      .click();
    await expect(card(pBo, "article", "Att Bo håller tyst om filmen.")).toContainText("betald");
  });

  await test.step("Spelledningen tillsätter Siv som sheriff", async () => {
    await go(pTor, "Personal");
    await tab(pTor, "Ämbeten").click();
    answerNextDialog(pTor, "Ruth har inte visat sig sedan kaj 4.");
    await card(pTor, "tr", "Sheriff").getByRole("combobox").selectOption({ label: "Siv Berg" });
    await expect(card(pTor, "tr", "Sheriff")).toContainText("Siv Berg");
    await reloadTo(pSiv, "Hov");
    await expect(tab(pSiv, "Sheriff")).toBeVisible();
    await a11y(pTor, "Personal: ämbeten", issues);
  });

  const tipText = "Någon har lånat bandet från kamera fyra i museets arkiv.";
  await test.step("Bo lämnar ett tips utan avsändare, och sheriffen kallar Ada till förhör", async () => {
    await go(pBo, "Hov");
    await tab(pBo, "Hovet").click();
    const tipBox = card(pBo, ".mk-card", "Ett tips till sheriffen");
    await tipBox.locator("textarea").fill(tipText);
    await expect(tipBox.getByLabel("Utan avsändare", { exact: true })).toBeChecked();
    await tipBox.getByRole("button", { name: "Skicka", exact: true }).click();
    await expect(pBo.getByText("Tipset har nått sheriffen.")).toBeVisible();

    await reloadTo(pSiv, "Hov");
    await tab(pSiv, "Sheriff").click();
    const desk = sectionWith(pSiv, "Tips och kallelser");
    await expect(desk).toContainText(tipText);
    await expect(desk).toContainText("utan avsändare");
    await expect(desk).not.toContainText("Bo Ek");
    await a11y(pSiv, "Sheriffen", issues);

    await pSiv.getByLabel("Vem", { exact: true }).selectOption({ label: "Ada Lund" });
    answerNextDialog(pSiv, "Filmen från kaj 4.");
    await pSiv.getByRole("button", { name: "Kalla till förhör", exact: true }).click();
    await expect(desk).toContainText("Ada Lund: Filmen från kaj 4.");

    // Kallelsen står överst i I natt och leder till hovet. Bakåtknappen tar Ada tillbaka.
    await reloadTo(pAda, "I natt");
    const needs = sectionWith(pAda, "Kräver svar");
    await expect(needs).toContainText("Kallelse till förhör");
    await expect(needs).toContainText("Svara senast");
    await a11y(pAda, "I natt med kallelse", issues);
    await needs.getByRole("button", { name: "Öppna kallelsen", exact: true }).click();
    await expect(nav(pAda, "Hov")).toHaveAttribute("aria-current", "page");
    await pAda.goBack();
    await expect(nav(pAda, "I natt")).toHaveAttribute("aria-current", "page");
    await needs.getByRole("button", { name: "Öppna kallelsen", exact: true }).click();
    const summons = card(pAda, ".mk-card", /Kallelse från/);
    await expect(summons).toContainText("Filmen från kaj 4.");
    answerNextDialog(pAda, "Jag var på kajen, men jag sköt ingen.");
    await summons.getByRole("button", { name: "Inställ dig", exact: true }).click();
    await expect(pAda.getByText("Ditt svar är lämnat.")).toBeVisible();
    await a11y(pAda, "Hovet", issues);
    await reloadTo(pAda, "I natt");
    await expect(pAda.getByText("Kallelse till förhör")).toHaveCount(0);

    await reloadTo(pSiv, "Hov");
    await tab(pSiv, "Sheriff").click();
    await expect(sectionWith(pSiv, "Tips och kallelser")).toContainText(
      "Jag var på kajen, men jag sköt ingen.",
    );

    // Cleo står utanför allt detta.
    await reloadTo(pCleo, "Hov");
    await expect(pCleo.getByText(/Kallelse från/)).toHaveCount(0);
    await expect(tab(pCleo, "Sheriff")).toHaveCount(0);
    await expect(pCleo.getByText(tipText)).toHaveCount(0);
    await reloadTo(pCleo, "Inkorg");
    await expect(pCleo.getByText(/Ett USB-minne/)).toBeVisible();
    await expect(pCleo.getByText(/Filmen från kaj 4\./)).toHaveCount(0);
  });

  await test.step("Ada lämnar kvittot till sheriffen, som lägger fram det vid hovet", async () => {
    await reloadTo(pAda, "Kontaktbok");
    const ev = sectionWith(pAda, "Bevis du har").locator("article", { hasText: "Garderobskvittot" });
    await ev.getByLabel("Lämna beviset: till vem", { exact: true }).selectOption({ label: "Siv Berg" });
    await expect(ev).toContainText("Du lämnar originalet till Siv Berg. Det försvinner ur dina bevis.");
    await ev.getByRole("button", { name: "Lämna beviset", exact: true }).click();
    await expect(pAda.getByText("Beviset är lämnat.")).toBeVisible();

    await reloadTo(pSiv, "Hov");
    await tab(pSiv, "Sheriff").click();
    const archive = sectionWith(pSiv, "Bevisarkivet");
    await expect(archive).toContainText("Garderobskvittot");
    await expect(archive).toContainText("pekar på");
    answerNextDialog(pSiv, "Seneschalen betalade vittnet för hans tystnad.");
    await archive.getByRole("button", { name: "Lägg fram", exact: true }).click();

    await reloadTo(pTor, "Personal");
    await tab(pTor, "Bedömningskö").click();
    const accusation = card(pTor, ".staff-item", "Carl Holm");
    await expect(accusation).toContainText("Seneschalen betalade vittnet");
    await accusation.getByRole("button", { name: "Erkänn", exact: true }).click();
    await expect(card(pTor, ".staff-item", "Carl Holm")).toHaveCount(0);

    await reloadTo(pAda, "I natt");
    await expect(
      pAda.getByText(/Beviset du hittade, ”Garderobskvittot”, lades fram vid hovet/),
    ).toBeVisible();
  });

  await test.step("Hovet erkänner Bo och ger honom Kajerna som domän. Jakträtten följer med", async () => {
    await reloadTo(pBo, "Hov");
    const present = card(pBo, ".mk-float", "Presentera dig vid hovet");
    await present
      .locator("textarea")
      .fill("Bo Ek, av Brujah. Jag kom hit för hamnens skull och tänker stanna.");
    // Vänta tills begäran har nått servern: annars kan bedömningskön hämtas innan den finns där.
    await Promise.all([
      pBo.waitForResponse((r) => r.url().includes("/functions/v1/court/") && r.request().method() === "POST"),
      present.getByRole("button", { name: "Begär audiens", exact: true }).click(),
    ]);

    await reloadTo(pTor, "Personal");
    await tab(pTor, "Bedömningskö").click();
    await card(pTor, ".staff-item", "Bo Ek").getByRole("button", { name: "Erkänn", exact: true }).click();
    await expect(card(pTor, ".staff-item", "Bo Ek")).toHaveCount(0);

    // Domänerna står bland tillgångarna (genomspelningarna 12 dec).
    await reloadTo(pBo, "Rörelser");
    await card(pBo, "tr", "Kajerna").getByRole("button", { name: "Sök erkännande", exact: true }).click();
    // Ansökan är ett formulär i spelet, med villkoren, i stället för webbläsarens dialogruta.
    const ansokan = pBo.getByRole("dialog", { name: "Sök erkännande för Kajerna" });
    await expect(ansokan).toContainText("avgör den vid nästa hov");
    await ansokan
      .getByLabel("Vad säger du till fursten? Varför ska området bli ditt?")
      .fill("Ingen vaktar kajerna. Jag gör det.");
    await ansokan.getByRole("button", { name: "Lämna in ansökan", exact: true }).click();
    await expect(pBo.getByText("Ärendet ligger hos hovet.")).toBeVisible();

    await reloadTo(pTor, "Personal");
    await tab(pTor, "Bedömningskö").click();
    await card(pTor, ".staff-item", "Bo Ek").getByRole("button", { name: "Erkänn", exact: true }).click();
    await expect(card(pTor, ".staff-item", "Bo Ek")).toHaveCount(0);

    // Samma jakträtt i domänregistret, på kartan och i jaktmarkerna.
    // Domänerna står bland tillgångarna (genomspelningarna 12 dec).
    await reloadTo(pBo, "Rörelser");
    await expect(card(pBo, "tr", "Kajerna")).toContainText("du");
    await go(pBo, "Karta");
    const boGrounds = pBo
      .locator("section")
      .filter({ has: pBo.getByRole("heading", { name: "Jaktmarker", exact: true }) });
    await expect(boGrounds.getByRole("button", { name: /Kajerna/ })).toContainText("Din domän");

    await reloadTo(pCleo, "Karta");
    const cleoGrounds = pCleo
      .locator("section")
      .filter({ has: pCleo.getByRole("heading", { name: "Jaktmarker", exact: true }) });
    await expect(cleoGrounds.getByRole("button", { name: /Kajerna/ })).toContainText("Ingen jakträtt");
  });

  await test.step("Ada och Bo talar med reportern var för sig. Vid nattbytet står det i tidningen", async () => {
    // Uppsättning: båda har hört Viktors vittnesmål, som de annars får vid bänken vid reservporten.
    for (const name of ["Ada Lund", "Bo Ek"]) {
      const { data: who } = await admin
        .from("persona")
        .select("character_id")
        .eq("display_name", name)
        .single();
      await admin.from("knowledge_item").insert({
        character_id: who!.character_id,
        key: "kaj4.viktors-vittnesmal",
        title: "Vad Viktor såg vid kaj 4",
        body: "Viktor Ed såg en lång man i grå rock skjuta en kvinna vid kaj 4.",
        certainty: "säker",
        source_label: "Bänken vid reservporten",
      });
    }
    for (const p of [pAda, pBo]) {
      await reloadTo(p, "Karta");
      const stories = sectionWith(p, "I staden i natt");
      await card(p, ".mk-card", "Två källor")
        .getByRole("button", { name: /^Starta\b/ })
        .click();
      await stories
        .getByRole("button", { name: "Berätta vad Viktor Ed såg vid kaj 4.", exact: true })
        .click();
      await expect(stories.getByRole("status")).toContainText("Lea skriver snabbt");
    }
    // Ingenting syns i staden förrän vid nattbytet, så att ingen kan se på tidpunkten vem som låg bakom.
    await reloadTo(pCleo, "I natt");
    await expect(pCleo.getByText("Nattarbetare: ”Jag såg henne resa sig”")).toHaveCount(0);
    const { data: fired } = await admin.rpc("run_ripples");
    expect(fired).toBe(1);

    await reloadTo(pCleo, "I natt");
    await expect(pCleo.getByText("Nattarbetare: ”Jag såg henne resa sig”")).toBeVisible();
    await expect(pCleo.getByText(/Lea Nordin fick sin andra källa/)).toHaveCount(0);
    await reloadTo(pAda, "I natt");
    await expect(pAda.getByText(/Lea Nordin fick sin andra källa/)).toBeVisible();
  });

  await test.step("Maskeradkrisen når tre. Vändpunkten öppnar en möjlighet för alla", async () => {
    const { data: clock } = await admin
      .from("scenario_clock")
      .select("value")
      .eq("scenario_id", "01938000-0000-7000-8000-000000000701")
      .eq("key", "maskeradkris")
      .single();
    expect(clock!.value).toBeLessThan(3);
    await reloadTo(pTor, "Personal");
    await tab(pTor, "Scenarier").click();
    await card(pTor, "tr", "Vittnet från kaj 4").getByRole("button", { name: "Öppna", exact: true }).click();
    for (let v = clock!.value + 1; v <= 3; v++) {
      await card(pTor, ".mk-row", /Maskeradkris/)
        .getByRole("button", { name: "+", exact: true })
        .click();
      await expect(card(pTor, ".mk-row", /Maskeradkris/)).toContainText(`${v}/6`);
    }
    await expect(card(pTor, "section", "Vändpunkter")).toContainText("Filmen syns på fler ställen · ");
    await expect(card(pTor, "section", "Vändpunkter")).toContainText("(har inträffat)");
    await a11y(pTor, "Personal: scenario med vändpunkter", issues);

    await reloadTo(pCleo, "I natt");
    await expect(pCleo.getByText(/Filmen från kaj 4 går inte längre att tysta ner/)).toBeVisible();
    await expect(card(pCleo, "article", "Någon måste förvara filmen")).toContainText("Tove Svarte");
  });

  await test.step("Spelledningen avgör scenariot: sheriffens mandat dras in", async () => {
    await reloadTo(pTor, "Personal");
    await tab(pTor, "Scenarier").click();
    await card(pTor, "tr", "Vittnet från kaj 4").getByRole("button", { name: "Öppna", exact: true }).click();
    const decision = card(pTor, "section", "Avgörandet");
    await decision.getByRole("combobox").selectOption({ label: "Mandatet dras in" });
    await decision
      .getByPlaceholder(/Hur det slutade/)
      .fill("Fursten tar ifrån sheriffen mandatet. Filmen bränns i museets panna.");
    answerNextDialog(pTor);
    await decision.getByRole("button", { name: "Verkställ", exact: true }).click();
    await expect(pTor.getByRole("heading", { name: /Vittnet från kaj 4 · Epilog/ })).toBeVisible();

    await reloadTo(pSiv, "Hov");
    await expect(tab(pSiv, "Hovet")).toBeVisible();
    await expect(tab(pSiv, "Sheriff")).toHaveCount(0);

    await reloadTo(pCleo, "Hov");
    const seat = pCleo
      .getByRole("list", { name: "Hovets bräde" })
      .getByRole("listitem")
      .filter({ hasText: "Sheriff" });
    await expect(seat).toContainText("Vakant");
    // Ämbetet går att öppna: vad det gör, och vart man går härifrån.
    await seat.getByRole("button").click();
    const office = pCleo.getByRole("region", { name: "Sheriff" });
    await expect(office).toContainText("håller maskeraden");
    await office.getByRole("button", { name: "Ge sheriffen ett tips" }).click();
    await expect(pCleo.getByRole("textbox", { name: "Tipset" })).toBeFocused();

    await reloadTo(pAda, "I natt");
    await expect(pAda.getByText(/Vittnet från kaj 4 är avgjort/)).toBeVisible();
    await a11y(pAda, "I natt", issues);
  });

  await test.step("Spelledningen avslutar säsong I. Säsong II börjar i det kaj 4 lämnade efter sig", async () => {
    await reloadTo(pTor, "Personal");
    await tab(pTor, "Säsonger").click();
    await pTor
      .getByLabel("Epilog", { exact: true })
      .fill("Hamnen tystnade, men ingen glömde natten vid kaj 4.");
    answerNextDialog(pTor);
    await pTor.getByRole("button", { name: "Avsluta säsongen", exact: true }).click();
    await expect(pTor.getByRole("status")).toContainText("Säsong 1 är avslutad. Säsong 2 har börjat.");
    await a11y(pTor, "Personal: Säsonger", issues);

    await reloadTo(pAda, "I natt");
    await expect(pAda.getByText("Säsong II · Staden till salu · kapitel 1")).toBeVisible();
    await expect(pAda.getByText(/Säsong I, Natten som saknas, är slut/)).toContainText(
      "Du var med i Vittnet från kaj 4.",
    );
    await reloadTo(pCleo, "I natt");
    await expect(pCleo.getByText(/Säsong I, Natten som saknas, är slut/)).not.toContainText("Du var med i");

    // Kaj 4 slutade med att mandatet drogs in. Den kroken når alla, de andra utfallens krokar ingen.
    await go(pAda, "Inkorg");
    await expect(pAda.getByText(/Jag har inget mandat längre, men jag har en akt/)).toBeVisible();
    await expect(pAda.getByText(/Jag står i skuld till den som skyddade mig/)).toHaveCount(0);
  });

  await test.step("Adas timmar tar slut. I natt säger när nya kommer och vad hon kan göra under tiden", async () => {
    const { data: ada } = await admin
      .from("persona")
      .select("character_id")
      .eq("display_name", "Ada Lund")
      .single();
    await admin.from("character_night").update({ hours_left: 0 }).eq("character_id", ada!.character_id);
    await reloadTo(pAda, "I natt");
    const spent = sectionWith(pAda, "Nattens timmar är slut");
    await expect(spent).toContainText("Nya timmar kommer kl. 06.00");
    await a11y(pAda, "I natt utan timmar", issues);
    await spent.getByRole("button", { name: "Inkorg", exact: true }).click();
    await expect(tab(pAda, "Meddelanden")).toBeVisible();

    // Spelledarens provspel rör bara de egna rollpersonerna.
    await reloadTo(pTor, "Personal");
    await tab(pTor, "Provspel").click();
    await pTor.getByRole("button", { name: "Spola fram mina rollpersoner", exact: true }).click();
    await expect(pTor.getByRole("status")).toContainText("Klart.");
    const { data: night } = await admin
      .from("character_night")
      .select("hours_left")
      .eq("character_id", ada!.character_id)
      .order("first_active_at", { ascending: false })
      .limit(1)
      .single();
    expect(night!.hours_left).toBe(0);
  });

  await test.step("En rundtur genom resten av vyerna, för tillgänglighetens skull", async () => {
    await reloadTo(pBo, "Hov");
    for (const t of ["Hovet", "Ställning", "Tjänster"]) {
      await tab(pBo, t).click();
      await a11y(pBo, `Hov: ${t}`, issues);
    }
    for (const v of ["Tillhåll", "Rollformulär", "Rörelser"]) {
      await go(pBo, v);
      await a11y(pBo, v, issues);
    }
    // Provstriden i övningsrummet: ingenting sparas, men striden räknas och loggen syns.
    await go(pBo, "Tillhåll");
    await pBo.getByRole("button", { name: "Sparra", exact: true }).click();
    await expect(sectionWith(pBo, "Provstrid i övningsrummet").getByRole("status")).toContainText(/Tur 1/);
    await a11y(pBo, "Provstrid", issues);
    await go(pBo, "Inkorg");
    for (const t of ["Brev", "Rykten", "Grupper", "Kalender", "Referat", "Utanför roll", "Sök"]) {
      await tab(pBo, t).click();
      await a11y(pBo, `Inkorg: ${t}`, issues);
    }
    await reloadTo(pTor, "Personal");
    for (const t of [
      "Utvärdering",
      "Bedömningskö",
      "Scenarier",
      "Säsonger",
      "Berättelser",
      "Bifigurer",
      "Scener och insyn",
      "Påbud",
      "Områden",
      "Moderering",
      "Provspel",
    ]) {
      await tab(pTor, t).click();
      await a11y(pTor, `Personal: ${t}`, issues);
    }
  });

  await test.step("Tillgänglighet enligt WCAG 2.2 AA (axe)", async () => {
    for (const i of issues)
      console.log(`${i.where}: ${i.id} (${i.impact}) ${i.help} → ${i.targets.join(" | ")}`);
    expect(issues, "brister enligt axe").toEqual([]);
  });
}
