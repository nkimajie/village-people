import { readFileSync } from "node:fs";
import { join } from "node:path";
import * as pdfjsLegacy from "pdfjs-dist/legacy/build/pdf.mjs";
import { describe, expect, it } from "vitest";
import { closePdf, loadPdf } from "@/ingest/pdf/loadPdf";
import { filterItems, median, pageItems, toItem } from "@/ingest/pdf/textItems";
import type { Item, PdfjsLike } from "@/ingest/pdf/types";
import { ENCRYPTED_PDF_PASSWORD } from "@/specimen/catalog";
import { SPECIMEN_WATERMARK } from "@/specimen/types";

const pdfjs = pdfjsLegacy as unknown as PdfjsLike;
const fixture = (name: string): Uint8Array => new Uint8Array(readFileSync(join("tests", "fixtures", "specimens", name)));
const noPassword = (): Promise<string | null> => Promise.reject(new Error("no password expected"));

describe("loadPdf", () => {
  it("opens a text-layer specimen", async () => {
    const doc = await loadPdf(pdfjs, fixture("lantern-mfb.pdf"), { requestPassword: noPassword });
    expect(doc.numPages).toBeGreaterThan(0);
    await closePdf(doc);
  });

  it("asks for the password, reports a wrong one as incorrect, and opens with the right one", async () => {
    const reasons: string[] = [];
    const answers = ["wrong-key", ENCRYPTED_PDF_PASSWORD];
    const doc = await loadPdf(pdfjs, fixture("lantern-mfb-encrypted.pdf"), {
      requestPassword: (reason) => {
        reasons.push(reason);
        return Promise.resolve(answers.shift() ?? null);
      },
    });
    expect(reasons).toEqual(["required", "incorrect"]);
    expect(doc.numPages).toBeGreaterThan(0);
    await closePdf(doc);
  });

  it("rejects with password-cancelled when the user closes the gate", async () => {
    await expect(loadPdf(pdfjs, fixture("lantern-mfb-encrypted.pdf"), { requestPassword: () => Promise.resolve(null) })).rejects.toMatchObject({
      code: "password-cancelled",
    });
  });

  it("rejects corrupt bytes as corrupt", async () => {
    await expect(loadPdf(pdfjs, new TextEncoder().encode("%PDF-1.7 nonsense"), { requestPassword: noPassword })).rejects.toMatchObject({ code: "corrupt" });
  });
});

describe("text items", () => {
  it("drops the rotated watermark and keeps the table text", async () => {
    const doc = await loadPdf(pdfjs, fixture("lantern-mfb.pdf"), { requestPassword: noPassword });
    const items = await pageItems(await doc.getPage(1), 1);
    const text = items.map((i) => i.str).join(" ");
    expect(text).not.toContain(SPECIMEN_WATERMARK);
    expect(text).toContain("Narration");
    expect(items.every((i) => Math.abs(i.angleDeg) <= 2 && i.page === 1)).toBe(true);
    await closePdf(doc);
  });

  it("reads coordinates, height and angle from the transform", () => {
    const it = toItem({ str: "x", width: 10, height: 0, transform: [0, 8, -8, 0, 100, 200], fontName: "f" }, 3);
    expect(it).toMatchObject({ x: 100, y: 200, h: 8, page: 3 });
    expect(it.angleDeg).toBeCloseTo(90, 6);
  });

  const base = (over: Partial<Item>): Item => ({ str: "A", x: 10, y: 10, w: 10, h: 8, angleDeg: 0, font: "f", page: 1, ...over });

  it.each([
    ["blank", base({ str: "   " })],
    ["rotated", base({ angleDeg: 45 })],
    ["invisible", base({ h: 1 })],
    ["giant", base({ h: 80 })],
    ["outside the crop box", base({ x: 900 })],
  ])("drops %s items", (_name, bad) => {
    const keep = [base({ str: "K1", y: 50 }), base({ str: "K2", y: 60 }), base({ str: "K3", y: 70 })];
    expect(filterItems([...keep, bad], [0, 0, 842, 595]).map((i) => i.str)).toEqual(["K1", "K2", "K3"]);
  });

  it("drops fake-bold duplicates but keeps genuine repeats elsewhere", () => {
    const items = [base({ str: "5.00" }), base({ str: "5.00", x: 10.2 }), base({ str: "5.00", y: 40 })];
    expect(filterItems(items, [0, 0, 842, 595])).toHaveLength(2);
  });

  it("computes medians", () => {
    expect(median([3, 1, 2])).toBe(2);
    expect(median([4, 1, 2, 3])).toBe(2.5);
    expect(median([])).toBe(0);
  });
});
