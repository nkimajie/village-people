import { GridCache } from "./gridCache";
import { errorMessage, IngestError, MainToWorker, type WorkerToMain } from "./protocol";

type Msg<T extends MainToWorker["type"]> = Extract<MainToWorker, { type: T }>;
type Progress = Omit<Extract<WorkerToMain, { type: "progress" }>, "type" | "jobId">;

export interface JobContext {
  jobId: string;
  signal: AbortSignal;
  grids: GridCache;
  progress: (p: Progress) => void;
  send: (message: WorkerToMain) => void;
  /** Asks the main thread for a PDF password. Resolves null when the user cancels. */
  requestPassword: (reason: "required" | "incorrect") => Promise<string | null>;
}

export interface JobHandlers {
  parseFile: (msg: Msg<"parse-file">, ctx: JobContext) => Promise<WorkerToMain>;
  parseText: (msg: Msg<"parse-text">, ctx: JobContext) => Promise<WorkerToMain>;
  applyRecipe: (msg: Msg<"apply-recipe">, ctx: JobContext) => Promise<WorkerToMain>;
  renderPages: (msg: Msg<"render-pages">, ctx: JobContext) => Promise<WorkerToMain>;
}

export type Post = (message: WorkerToMain, transfer?: Transferable[]) => void;

/** Routes validated messages to job handlers. Every job ends with exactly one final message. */
export function createWorkerHost(post: Post, handlers: JobHandlers, grids: GridCache = new GridCache()) {
  const jobs = new Map<string, { abort: AbortController; password?: (value: string | null) => void }>();

  const context = (jobId: string, abort: AbortController): JobContext => ({
    jobId,
    signal: abort.signal,
    grids,
    progress: (p) => {
      post({ type: "progress", jobId, ...p });
    },
    send: (m) => {
      post(m);
    },
    requestPassword: (reason) =>
      new Promise<string | null>((resolve) => {
        const job = jobs.get(jobId);
        if (job === undefined || abort.signal.aborted) {
          resolve(null);
          return;
        }
        job.password = resolve;
        post({ type: "need-password", jobId, reason });
      }),
  });

  async function run(jobId: string, work: (ctx: JobContext) => Promise<WorkerToMain>): Promise<void> {
    const abort = new AbortController();
    jobs.set(jobId, { abort });
    try {
      const final = await work(context(jobId, abort));
      if (!abort.signal.aborted) post(final);
    } catch (error) {
      if (abort.signal.aborted) return;
      if (error instanceof IngestError) post(errorMessage(jobId, error.code));
      else {
        console.error("[ingest] job failed", error);
        post(errorMessage(jobId, "corrupt"));
      }
    } finally {
      jobs.delete(jobId);
    }
  }

  return async function onMessage(data: unknown): Promise<void> {
    const parsed = MainToWorker.safeParse(data);
    if (!parsed.success) {
      const jobId = typeof data === "object" && data !== null && "jobId" in data && typeof data.jobId === "string" ? data.jobId : "unknown";
      console.error("[ingest] rejected malformed message", parsed.error.issues);
      post(errorMessage(jobId, "corrupt"));
      return;
    }
    const msg = parsed.data;
    switch (msg.type) {
      case "parse-file":
        await run(msg.jobId, (ctx) => handlers.parseFile(msg, ctx));
        return;
      case "parse-text":
        await run(msg.jobId, (ctx) => handlers.parseText(msg, ctx));
        return;
      case "apply-recipe":
        await run(msg.jobId, (ctx) => handlers.applyRecipe(msg, ctx));
        return;
      case "render-pages":
        await run(msg.jobId, (ctx) => handlers.renderPages(msg, ctx));
        return;
      case "password": {
        const job = jobs.get(msg.jobId);
        const resolve = job?.password;
        if (job !== undefined && resolve !== undefined) {
          delete job.password;
          resolve(msg.password);
        }
        return;
      }
      case "cancel": {
        const job = jobs.get(msg.jobId);
        if (job !== undefined) {
          job.abort.abort();
          job.password?.(null);
        }
        grids.dropByPrefix(msg.jobId);
        post(errorMessage(msg.jobId, "password-cancelled"));
        return;
      }
    }
  };
}
