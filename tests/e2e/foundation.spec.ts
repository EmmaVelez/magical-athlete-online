import { expect, test } from "@playwright/test";

test("foundation page lists the complete official roster", async ({ page }) => {
  await page.goto("/");
  await expect(
    page.getByRole("heading", { level: 1, name: "Magical Athlete Online" })
  ).toBeVisible();
  await expect(page.getByTestId("racer-card")).toHaveCount(72);
});

test("racer registry can be searched", async ({ page }) => {
  await page.goto("/");
  await page.getByPlaceholder("Search racers or abilities").fill("Banana");
  await expect(page.getByTestId("racer-card")).toHaveCount(1);
  await expect(page.getByRole("heading", { name: "Banana", exact: true })).toBeVisible();
});
