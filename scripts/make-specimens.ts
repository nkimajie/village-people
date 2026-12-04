// Writes every synthetic specimen of BUILD.md Part 2 §9.4 into tests/fixtures/specimens/ (deterministic, committed).
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { deflateSync } from "node:zlib";
import { specimenVariants, type SpecimenDeps } from "../src/specimen/catalog";

export function nodeSpecimenDeps(root: string): SpecimenDeps {
  return {
    fontBytes: new Uint8Array(readFileSync(join(root, "vendor", "fonts", "NotoSans-Regular.ttf"))),
    deflate: (data) => new Uint8Array(deflateSync(data, { level: 9 })),
  };
}

async function main(): Promise<void> {
  const root = process.cwd();
  const dir = join(root, "tests", "fixtures", "specimens");
  mkdirSync(dir, { recursive: true });
  const deps = nodeSpecimenDeps(root);
  const variants = specimenVariants();
  for (const v of variants) writeFileSync(join(dir, v.file), await v.build(deps));
  process.stdout.write(`make-specimens: wrote ${String(variants.length)} files to tests/fixtures/specimens\n`);
}

if (process.argv[1]?.endsWith("make-specimens.ts") === true) await main();
