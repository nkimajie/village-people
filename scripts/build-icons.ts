// Renders public/icons/lantern.svg to PNG icons (192, 512 and a maskable 512 with safe-zone padding) using Playwright Chromium.
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { chromium } from "@playwright/test";

const dir = join(process.cwd(), "public", "icons");
const svg = readFileSync(join(dir, "lantern.svg"), "utf8");
const dataUri = `data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}`;

async function main(): Promise<void> {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage();
    const render = async (size: number, inset: number, file: string): Promise<void> => {
      await page.setViewportSize({ width: size, height: size });
      const pad = Math.round(size * inset);
      await page.setContent(
        `<body style="margin:0;background:#0B1020"><img src="${dataUri}" style="display:block;margin:${pad}px;width:${size - pad * 2}px;height:${size - pad * 2}px"></body>`,
      );
      await page.waitForFunction(() => document.images[0]?.complete === true);
      writeFileSync(join(dir, file), await page.screenshot({ type: "png" }));
    };
    await render(192, 0, "icon-192.png");
    await render(512, 0, "icon-512.png");
    await render(512, 0.1, "maskable-512.png");
  } finally {
    await browser.close();
  }
}

await main();
process.stdout.write("build-icons: icons written to public/icons\n");
