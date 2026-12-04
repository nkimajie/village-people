import { LIMITS } from "./protocol";

export type Grid = string[][];

/** Keeps the last few Grids for Scribe remapping without re-reading the file (Part 2 §5.2). */
export class GridCache {
  private readonly entries = new Map<string, { grid: Grid; at: number }>();

  constructor(
    private readonly size: number = LIMITS.gridCacheSize,
    private readonly ttlMs: number = LIMITS.gridCacheTtlMs,
    private readonly now: () => number = Date.now,
  ) {}

  put(ref: string, grid: Grid): void {
    this.entries.delete(ref);
    this.entries.set(ref, { grid, at: this.now() });
    while (this.entries.size > this.size) {
      const oldest = this.entries.keys().next().value;
      if (oldest === undefined) break;
      this.entries.delete(oldest);
    }
  }

  get(ref: string): Grid | undefined {
    const hit = this.entries.get(ref);
    if (hit === undefined) return undefined;
    if (this.now() - hit.at > this.ttlMs) {
      this.entries.delete(ref);
      return undefined;
    }
    return hit.grid;
  }

  drop(ref: string): void {
    this.entries.delete(ref);
  }

  dropByPrefix(prefix: string): void {
    for (const key of [...this.entries.keys()]) if (key.startsWith(prefix)) this.entries.delete(key);
  }

  get count(): number {
    return this.entries.size;
  }
}
