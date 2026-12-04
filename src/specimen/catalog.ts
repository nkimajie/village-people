import { generate } from "./generate";
import { LANTERN_MFB, LAYOUTS } from "./layouts";
import type { Deflate } from "./png";
import { scannedPagePng } from "./png";
import { renderCsv } from "./renderCsv";
import { renderPdf, renderScannedPdf } from "./renderPdf";
import { renderAlerts } from "./renderSms";
import { renderHtmlXls, renderXlsx } from "./renderXlsx";
import type { SpecimenLedger } from "./types";

export interface SpecimenDeps {
  fontBytes: Uint8Array;
  deflate: Deflate;
}

export interface SpecimenVariant {
  /** File name under tests/fixtures/specimens/. */
  file: string;
  layoutId: string;
  /** Ground truth, or null for files without a ledger (alerts, scanned pages). */
  ledger: SpecimenLedger | null;
  /** False when the bytes cannot be reproduced exactly (AES encryption uses a random IV). */
  deterministic: boolean;
  build: (deps: SpecimenDeps) => Promise<Uint8Array>;
}

export const ENCRYPTED_PDF_PASSWORD = "lantern123";
const EXT = { pdf: "pdf", xlsx: "xlsx", csv: "csv", "html-xls": "xls", sms: "txt" } as const;

/** Fixed seed per layout, so every fixture is reproducible. */
export function seedFor(layoutId: string): number {
  let h = 7;
  for (let i = 0; i < layoutId.length; i += 1) h = (Math.imul(h, 31) + layoutId.charCodeAt(i)) >>> 0;
  return h;
}

export function specimenVariants(): SpecimenVariant[] {
  const out: SpecimenVariant[] = [];
  for (const layout of LAYOUTS) {
    const ledger = generate(seedFor(layout.id), layout.id);
    for (const format of layout.formats) {
      if (format === "sms") continue;
      out.push({
        file: `${layout.id}.${EXT[format]}`,
        layoutId: layout.id,
        ledger,
        deterministic: true,
        build: async (deps) => {
          if (format === "pdf") return renderPdf(ledger, layout, { fontBytes: deps.fontBytes });
          if (format === "xlsx") return renderXlsx(ledger, layout);
          if (format === "html-xls") return renderHtmlXls(ledger, layout);
          return renderCsv(ledger, layout);
        },
      });
    }
  }
  const lantern = generate(seedFor("lantern-mfb"), "lantern-mfb");
  const lanternLong = generate(seedFor("lantern-mfb-30p"), "lantern-mfb", { months: 6, rows: 30 * 26 });
  out.push(
    {
      file: "lantern-mfb-encrypted.pdf",
      layoutId: "lantern-mfb",
      ledger: lantern,
      deterministic: false,
      build: (deps) => renderPdf(lantern, LANTERN_MFB, { fontBytes: deps.fontBytes, userPassword: ENCRYPTED_PDF_PASSWORD }),
    },
    {
      file: "lantern-mfb-scanned.pdf",
      layoutId: "lantern-mfb",
      ledger: null,
      deterministic: true,
      build: (deps) => renderScannedPdf([1, 2, 3].map((p) => scannedPagePng(p, deps.deflate))),
    },
    {
      file: "lantern-mfb-desc.pdf",
      layoutId: "lantern-mfb",
      ledger: lantern,
      deterministic: true,
      build: (deps) => renderPdf(lantern, LANTERN_MFB, { fontBytes: deps.fontBytes, rowOrder: "desc" }),
    },
    {
      file: "lantern-mfb-30-pages.pdf",
      layoutId: "lantern-mfb",
      ledger: lanternLong,
      deterministic: true,
      build: (deps) => renderPdf(lanternLong, LANTERN_MFB, { fontBytes: deps.fontBytes }),
    },
    {
      file: "lantern-mfb-swapped.csv",
      layoutId: "lantern-mfb",
      ledger: lantern,
      deterministic: true,
      build: () => Promise.resolve(renderCsv(lantern, LANTERN_MFB, { swapDebitCredit: true })),
    },
    {
      file: "lantern-mfb-utf16.csv",
      layoutId: "lantern-mfb",
      ledger: lantern,
      deterministic: true,
      build: () => Promise.resolve(renderCsv(lantern, LANTERN_MFB, { encoding: "utf-16le", delimiter: "\t" })),
    },
    {
      file: "lantern-mfb-serials.xlsx",
      layoutId: "lantern-mfb",
      ledger: lantern,
      deterministic: true,
      build: () => Promise.resolve(renderXlsx(lantern, LANTERN_MFB, { dateSerials: true })),
    },
    {
      file: "unknown-layout.csv",
      layoutId: "lantern-mfb",
      ledger: lantern,
      deterministic: true,
      build: () =>
        Promise.resolve(renderCsv(lantern, LANTERN_MFB, { headers: ["Movement Day", "Booked", "What", "Ref", "Out", "In", "Left"] })),
    },
  );
  const millennium = LAYOUTS.find((l) => l.id === "millennium");
  if (millennium !== undefined) {
    const ledger = generate(seedFor("mojibake"), "millennium");
    out.push({
      file: "mojibake.csv",
      layoutId: "millennium",
      ledger,
      deterministic: true,
      build: () => Promise.resolve(renderCsv(ledger, millennium, { encoding: "windows-1252" })),
    });
  }
  out.push({
    file: "alerts-mixed.txt",
    layoutId: "lantern-mfb",
    ledger: null,
    deterministic: true,
    build: () => Promise.resolve(new TextEncoder().encode(renderAlerts().text)),
  });
  return out;
}
