import { expect, test } from "@playwright/test";

test("pdf.js worker, cMaps and standard fonts are self-hosted", async ({ request }) => {
  const worker = await request.get("/pdfjs/pdf.worker.min.mjs");
  expect(worker.status()).toBe(200);
  expect(worker.headers()["content-type"]).toMatch(/javascript/);
  expect((await worker.body()).byteLength).toBeGreaterThan(100_000);

  const cmap = await request.get("/pdfjs/cmaps/Adobe-Japan1-UCS2.bcmap");
  expect(cmap.status()).toBe(200);

  const font = await request.get("/pdfjs/standard_fonts/LiberationSans-Regular.ttf");
  expect(font.status()).toBe(200);
});
