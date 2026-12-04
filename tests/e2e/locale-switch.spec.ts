import { expect, test } from "@playwright/test";

test("switching language re-renders the UI, sets html lang and survives a reload", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  await expect(page.getByText("Drop any bank statement. Wake the village. See who dey chop your money.")).toBeVisible();

  await page.getByLabel("Language").selectOption("pt-PT");
  await expect(page.locator("html")).toHaveAttribute("lang", "pt-PT");
  await expect(page.getByText("Larga qualquer extrato. Acorda a aldeia. Vê quem anda a comer o teu dinheiro.")).toBeVisible();

  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("lang", "pt-PT");
  await expect(page.getByLabel("Língua")).toHaveValue("pt-PT");

  const cookies = await page.context().cookies();
  expect(cookies.find((c) => c.name === "NEXT_LOCALE")?.value).toBe("pt-PT");

  const stored = await page.evaluate(
    () =>
      new Promise<string | undefined>((resolve, reject) => {
        const req = indexedDB.open("village");
        req.onerror = () => {
          reject(new Error("open failed"));
        };
        req.onsuccess = () => {
          const tx = req.result.transaction("settings", "readonly");
          const get = tx.objectStore("settings").get("settings");
          get.onsuccess = () => {
            resolve((get.result as { locale?: string } | undefined)?.locale);
          };
          get.onerror = () => {
            reject(new Error("get failed"));
          };
        };
      }),
  );
  expect(stored).toBe("pt-PT");

  await page.getByLabel("Língua").selectOption("pcm");
  await expect(page.locator("html")).toHaveAttribute("lang", "pcm");
});

test("an unknown locale cookie falls back to English", async ({ page, context, baseURL }) => {
  await context.addCookies([{ name: "NEXT_LOCALE", value: "klingon", url: baseURL ?? "http://localhost:3000" }]);
  await page.goto("/");
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
});
