import { expect, test } from "@playwright/test";

test("home renders the brand shell", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1, name: "Village People" })).toBeVisible();
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
});

test("unknown routes show the in-world 404", async ({ page }) => {
  const res = await page.goto("/nowhere-in-this-village");
  expect(res?.status()).toBe(404);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("This path isn't on the village map");
  await page.getByRole("link", { name: "Back to the village" }).click();
  await expect(page).toHaveURL("/");
});

test("manifest declares the three icons and they load", async ({ request }) => {
  const res = await request.get("/manifest.webmanifest");
  expect(res.status()).toBe(200);
  const manifest = (await res.json()) as { short_name: string; icons: { src: string; purpose: string }[] };
  expect(manifest.short_name).toBe("Village People");
  expect(manifest.icons.map((i) => i.purpose).sort()).toEqual(["any", "any", "maskable"]);
  for (const icon of manifest.icons) {
    const r = await request.get(icon.src);
    expect(r.status(), icon.src).toBe(200);
    expect(r.headers()["content-type"]).toBe("image/png");
  }
});
