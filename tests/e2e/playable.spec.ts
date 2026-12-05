import { expect, test, type Page } from "@playwright/test";

async function settle(page: Page) {
  await expect(page.getByRole("button", { name: "Refresh" })).toBeEnabled();
}

async function resolveAbilities(page: Page) {
  const prompt = page.getByTestId("ability-prompt");
  for (let attempt = 0; attempt < 12; attempt++) {
    if (!(await prompt.isVisible().catch(() => false))) return;
    const decline = prompt.getByRole("button", { name: "Decline" });
    const use = prompt.getByRole("button", {
      name: /Use ability|Resolve ability|continue/i
    });
    if (await decline.count()) {
      await decline.click();
    } else if (await use.count()) {
      await use.click();
    } else {
      await prompt.getByRole("button").first().click();
    }
    await settle(page);
  }
}

test("starts a hot-seat tournament and plays a full turn", async ({ page }) => {
  await page.goto("/");

  await expect(
    page.getByRole("heading", { level: 1, name: "Magical Athlete Online" })
  ).toBeVisible();

  await page.getByRole("button", { name: "Start tournament" }).click();

  await expect(
    page.getByRole("heading", { name: /Draft · Round 1 of 2/ })
  ).toBeVisible();

  for (let pick = 0; pick < 20; pick++) {
    await settle(page);
    const enabled = page.locator(
      '[data-testid="draft-pick"]:not([disabled])'
    );
    if ((await enabled.count()) === 0) break;
    await enabled.first().click();
  }

  await settle(page);
  await expect(
    page.getByRole("heading", { name: /Race 1 preparation · Mild Mile/ })
  ).toBeVisible();

  for (let selection = 0; selection < 8; selection++) {
    await settle(page);
    await resolveAbilities(page);
    const enabled = page.locator(
      '[data-testid="select-racer"]:not([disabled])'
    );
    if ((await enabled.count()) === 0) break;
    await enabled.first().click();
  }

  await settle(page);
  await resolveAbilities(page);
  await expect(page.getByRole("heading", { name: /'s turn/ })).toBeVisible();
  await expect(page.getByTestId("board-racer").first()).toBeVisible();
  await expect(page.getByTestId("race-log")).toBeVisible();

  await page.getByRole("button", { name: "Roll Die" }).click();
  await settle(page);
  await resolveAbilities(page);

  await page.getByRole("button", { name: "Move Racer" }).click();
  await settle(page);
  await resolveAbilities(page);
  await expect(page.getByTestId("race-log")).toContainText(/moved|arrow/);

  const endTurn = page.getByRole("button", { name: "End Turn" });
  if (await endTurn.isVisible().catch(() => false)) {
    await endTurn.click();
    await settle(page);
    await resolveAbilities(page);
  }

  await expect(page.getByRole("heading", { name: /'s turn/ })).toBeVisible();
});

test("adds fan-made racers to the draft when custom cards are enabled", async ({
  page
}) => {
  let createBody: Record<string, unknown> | undefined;
  await page.route("**/api/games", async (route) => {
    if (route.request().method() === "POST") {
      createBody = route.request().postDataJSON() as Record<string, unknown>;
    }
    await route.continue();
  });

  await page.goto("/");
  await page.getByLabel("Include custom fan cards").check();
  await page.getByRole("button", { name: "Start tournament" }).click();

  await expect(
    page.getByRole("heading", { name: /Draft · Round 1 of 2/ })
  ).toBeVisible();
  expect(createBody?.customRacersEnabled).toBe(true);

  const gameLabel = await page
    .locator("main p")
    .filter({ hasText: /^game-/ })
    .textContent();
  const gameId = gameLabel?.trim() ?? "";
  expect(gameId).toMatch(/^game-/);

  const game = (await page.request
    .get(`/api/games/${gameId}`)
    .then((response) => response.json())) as {
    settings: { customRacersEnabled?: boolean };
    draft: { revealedRacerIds: string[]; remainingRacerIds: string[] };
  };

  expect(game.settings.customRacersEnabled).toBe(true);
  expect(
    game.draft.revealedRacerIds.length + game.draft.remainingRacerIds.length
  ).toBe(427);
});

test("plays a hot-seat game against Normal bots", async ({ page }) => {
  await page.goto("/");

  await page.getByLabel("Player 2 is a bot").check();
  await page.getByLabel("Player 3 is a bot").check();
  await page.getByRole("button", { name: "Start tournament" }).click();

  await expect(
    page.getByRole("heading", { name: /Draft · Round 1 of 2/ })
  ).toBeVisible();

  for (let pick = 0; pick < 20; pick++) {
    await settle(page);
    const enabled = page.locator(
      '[data-testid="draft-pick"]:not([disabled])'
    );
    if ((await enabled.count()) === 0) break;
    await enabled.first().click();
  }

  await settle(page);
  await expect(
    page.getByRole("heading", { name: /Race 1 preparation · Mild Mile/ })
  ).toBeVisible();

  for (let selection = 0; selection < 8; selection++) {
    await settle(page);
    await resolveAbilities(page);
    const enabled = page.locator(
      '[data-testid="select-racer"]:not([disabled])'
    );
    if ((await enabled.count()) === 0) break;
    await enabled.first().click();
  }

  await settle(page);
  await resolveAbilities(page);
  await expect(
    page.getByRole("heading", { name: /Player 1's turn/ })
  ).toBeVisible();
  await expect(page.getByText("bot", { exact: true }).first()).toBeVisible();

  await page.getByRole("button", { name: "Roll Die" }).click();
  await settle(page);
  await resolveAbilities(page);

  await page.getByRole("button", { name: "Move Racer" }).click();
  await settle(page);
  await resolveAbilities(page);

  const endTurn = page.getByRole("button", { name: "End Turn" });
  if (await endTurn.isVisible().catch(() => false)) {
    await endTurn.click();
    await settle(page);
    await resolveAbilities(page);
  }

  await expect(page.getByRole("heading", { name: /'s turn/ })).toBeVisible();
});