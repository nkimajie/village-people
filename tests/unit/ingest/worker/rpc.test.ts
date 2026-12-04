import { describe, expect, it } from "vitest";
import { AppError } from "@/domain/errors";
import { IngestClient, type WorkerLike } from "@/ingest/worker/client";
import { GridCache } from "@/ingest/worker/gridCache";
import { createWorkerHost, type JobHandlers } from "@/ingest/worker/host";
import { errorMessage, IngestError, LIMITS, type WorkerToMain } from "@/ingest/worker/protocol";

const options = { tzDefault: "Africa/Lagos", localeHint: "en" };
const tick = (): Promise<void> => new Promise((r) => setTimeout(r, 0));

/** In-memory worker: the real host on the "worker" side, structured-cloned messages in both directions. */
class FakeWorker implements WorkerLike {
  onmessage: ((event: MessageEvent) => void) | null = null;
  onerror: ((event: ErrorEvent) => void) | null = null;
  onmessageerror: ((event: MessageEvent) => void) | null = null;
  terminated = false;
  readonly received: unknown[] = [];
  private readonly host: (data: unknown) => Promise<void>;

  constructor(handlers: JobHandlers) {
    this.host = createWorkerHost((m) => {
      setTimeout(() => this.onmessage?.({ data: structuredClone(m) } as MessageEvent), 0);
    }, handlers);
  }

  postMessage(message: unknown): void {
    this.received.push(message);
    void this.host(structuredClone(message));
  }

  terminate(): void {
    this.terminated = true;
  }

  crash(): void {
    this.onerror?.({ message: "boom" } as ErrorEvent);
  }

  sendRaw(data: unknown): void {
    this.onmessage?.({ data } as MessageEvent);
  }
}

const unused = (): Promise<WorkerToMain> => Promise.reject(new Error("unused handler"));

function handlers(over: Partial<JobHandlers>): JobHandlers {
  return { parseFile: unused, parseText: unused, applyRecipe: unused, renderPages: unused, ...over };
}

const bytes = (): ArrayBuffer => new Uint8Array([37, 80, 68, 70]).buffer;

describe("worker RPC", () => {
  it("forwards progress and resolves with the final message", async () => {
    const w = new FakeWorker(
      handlers({
        parseText: (msg, ctx) => {
          ctx.progress({ phase: "sniff" });
          ctx.progress({ phase: "rows", rows: 3 });
          return Promise.resolve({ type: "alerts", jobId: msg.jobId, alerts: [], unmatchedLines: [msg.text] });
        },
      }),
    );
    const client = new IngestClient(() => w);
    const phases: string[] = [];
    const final = await client.parseText("hello", options, { onProgress: (p) => phases.push(p.phase) });
    expect(final.type).toBe("alerts");
    expect(phases).toEqual(["sniff", "rows"]);
    expect(client.inFlight).toBe(0);
  });

  it("runs the password round trip: required, incorrect, then correct", async () => {
    const w = new FakeWorker(
      handlers({
        parseFile: async (msg, ctx) => {
          let reason: "required" | "incorrect" = "required";
          for (;;) {
            const pw = await ctx.requestPassword(reason);
            if (pw === null) throw new IngestError("password-cancelled");
            if (pw === "lantern123") return errorMessage(msg.jobId, "no-rows");
            reason = "incorrect";
          }
        },
      }),
    );
    const client = new IngestClient(() => w);
    const reasons: string[] = [];
    const answers = ["wrong", "lantern123"];
    const final = await client.parseFile({ fileId: "f", name: "a.pdf", bytes: bytes(), options }, {
      onPassword: (reason) => {
        reasons.push(reason);
        return Promise.resolve(answers.shift() ?? null);
      },
    });
    expect(reasons).toEqual(["required", "incorrect"]);
    expect(final).toMatchObject({ type: "error", code: "no-rows" });
  });

  it("cancels when the user dismisses the password gate", async () => {
    const w = new FakeWorker(handlers({ parseFile: async (_msg, ctx) => (await ctx.requestPassword("required"), errorMessage("x", "empty")) }));
    const client = new IngestClient(() => w);
    const final = await client.parseFile({ fileId: "f", name: "a.pdf", bytes: bytes(), options }, { onPassword: () => Promise.resolve(null) });
    expect(final).toMatchObject({ type: "error", code: "password-cancelled", messageKey: "err.password" });
  });

  it("cancels password requests when no password callback exists", async () => {
    const w = new FakeWorker(handlers({ parseFile: async (_msg, ctx) => (await ctx.requestPassword("required"), errorMessage("x", "empty")) }));
    const final = await new IngestClient(() => w).parseFile({ fileId: "f", name: "a.pdf", bytes: bytes(), options });
    expect(final).toMatchObject({ code: "password-cancelled" });
  });

  it("maps typed and untyped handler failures", async () => {
    const typed = new IngestClient(() => new FakeWorker(handlers({ parseText: () => Promise.reject(new IngestError("unsupported")) })));
    expect(await typed.parseText("x", options)).toMatchObject({ type: "error", code: "unsupported", messageKey: "err.unsupported" });
    const untyped = new IngestClient(() => new FakeWorker(handlers({ parseText: () => Promise.reject(new TypeError("bad")) })));
    expect(await untyped.parseText("x", options)).toMatchObject({ type: "error", code: "corrupt" });
  });

  it("rejects oversized files before posting", async () => {
    const w = new FakeWorker(handlers({}));
    const client = new IngestClient(() => w);
    const big = new ArrayBuffer(LIMITS.maxFileBytes + 1);
    await expect(client.parseFile({ fileId: "f", name: "big.pdf", bytes: big, options })).rejects.toMatchObject({ code: "file_too_large" });
    expect(w.received).toHaveLength(0);
  });

  it("turns a worker crash into worker_crash and restarts cleanly", async () => {
    const workers: FakeWorker[] = [];
    const client = new IngestClient(() => {
      const w = new FakeWorker(handlers({ parseText: () => new Promise(() => undefined) }));
      workers.push(w);
      return w;
    });
    const job = client.parseText("x", options);
    await tick();
    workers[0]?.crash();
    await expect(job).rejects.toBeInstanceOf(AppError);
    await expect(job).rejects.toMatchObject({ code: "worker_crash" });
    client.restart();
    expect(workers[0]?.terminated).toBe(true);
    expect(workers).toHaveLength(2);
  });

  it("treats an invalid worker message as a crash", async () => {
    let worker: FakeWorker | undefined;
    const client = new IngestClient(() => (worker = new FakeWorker(handlers({ parseText: () => new Promise(() => undefined) }))));
    const job = client.parseText("x", options);
    await tick();
    worker?.sendRaw({ type: "nonsense" });
    await expect(job).rejects.toMatchObject({ code: "worker_crash" });
  });

  it("answers malformed main-thread messages with a corrupt error", async () => {
    const posted: WorkerToMain[] = [];
    const host = createWorkerHost((m) => posted.push(m), handlers({}));
    await host({ type: "parse-file", jobId: "j1" });
    expect(posted).toEqual([errorMessage("j1", "corrupt")]);
  });
});

describe("GridCache", () => {
  it("keeps the last five grids", () => {
    const c = new GridCache();
    for (let i = 0; i < 7; i += 1) c.put(`g${String(i)}`, [[String(i)]]);
    expect(c.count).toBe(5);
    expect(c.get("g0")).toBeUndefined();
    expect(c.get("g6")).toEqual([["6"]]);
  });

  it("expires entries after ten minutes and drops by job prefix", () => {
    let t = 0;
    const c = new GridCache(5, LIMITS.gridCacheTtlMs, () => t);
    c.put("job1:a", [["a"]]);
    c.put("job2:b", [["b"]]);
    c.dropByPrefix("job2");
    expect(c.get("job2:b")).toBeUndefined();
    t = LIMITS.gridCacheTtlMs + 1;
    expect(c.get("job1:a")).toBeUndefined();
  });
});
