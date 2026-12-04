import { AppError } from "@/domain/errors";
import { ulid } from "@/domain/ids";
import { LIMITS, type MainToWorker, WorkerToMain } from "./protocol";

/** The subset of Worker the client needs, so tests can drive it without a browser. */
export interface WorkerLike {
  postMessage(message: unknown, transfer?: Transferable[]): void;
  terminate(): void;
  onmessage: ((event: MessageEvent) => void) | null;
  onerror: ((event: ErrorEvent) => void) | null;
  onmessageerror: ((event: MessageEvent) => void) | null;
}

export type Final = Extract<WorkerToMain, { type: "result" | "alerts" | "error" | "scanned" | "need-recipe" | "pages" }>;
export type ProgressEvent = Extract<WorkerToMain, { type: "progress" }>;

export interface JobCallbacks {
  onProgress?: (p: ProgressEvent) => void;
  /** Ask the user for the PDF password; resolve null to cancel. The password is never stored. */
  onPassword?: (reason: "required" | "incorrect") => Promise<string | null>;
}

interface Pending {
  resolve: (f: Final) => void;
  reject: (e: AppError) => void;
  callbacks: JobCallbacks;
}

export interface FileJob {
  fileId: string;
  name: string;
  bytes: ArrayBuffer;
  options: { tzDefault: string; localeHint: string };
}

/** Main-thread side of the parse worker RPC (Part 2 §5.2). Crashes surface as `worker_crash` with a restart. */
export class IngestClient {
  private worker: WorkerLike;
  private readonly pending = new Map<string, Pending>();

  constructor(private readonly spawn: () => WorkerLike) {
    this.worker = this.attach(spawn());
  }

  private attach(worker: WorkerLike): WorkerLike {
    worker.onmessage = (event) => {
      this.handle(event.data);
    };
    worker.onerror = (event) => {
      console.error("[ingest] worker error", event.message);
      this.crashAll();
    };
    worker.onmessageerror = () => {
      console.error("[ingest] worker message could not be deserialised");
      this.crashAll();
    };
    return worker;
  }

  private crashAll(): void {
    for (const [, p] of this.pending) p.reject(new AppError("worker_crash"));
    this.pending.clear();
  }

  /** Terminates and replaces the worker ("Try again" after a crash). */
  restart(): void {
    this.worker.terminate();
    this.crashAll();
    this.worker = this.attach(this.spawn());
  }

  private handle(data: unknown): void {
    const parsed = WorkerToMain.safeParse(data);
    if (!parsed.success) {
      console.error("[ingest] invalid worker message", parsed.error.issues);
      this.crashAll();
      return;
    }
    const msg = parsed.data;
    const job = this.pending.get(msg.jobId);
    if (job === undefined) return;
    if (msg.type === "progress") {
      job.callbacks.onProgress?.(msg);
      return;
    }
    if (msg.type === "need-password") {
      const ask = job.callbacks.onPassword;
      if (ask === undefined) {
        this.post({ type: "cancel", jobId: msg.jobId });
        return;
      }
      void ask(msg.reason).then((password) => {
        this.post(password === null ? { type: "cancel", jobId: msg.jobId } : { type: "password", jobId: msg.jobId, password });
      });
      return;
    }
    this.pending.delete(msg.jobId);
    job.resolve(msg);
  }

  private post(message: MainToWorker, transfer?: Transferable[]): void {
    this.worker.postMessage(message, transfer);
  }

  private start(message: MainToWorker, callbacks: JobCallbacks, transfer?: Transferable[]): Promise<Final> {
    return new Promise<Final>((resolve, reject) => {
      this.pending.set(message.jobId, { resolve, reject, callbacks });
      this.post(message, transfer);
    });
  }

  /** Parses one file. The buffer is transferred to the worker, not copied, so it is unusable afterwards. */
  parseFile(job: FileJob, callbacks: JobCallbacks = {}): Promise<Final> {
    if (job.bytes.byteLength > LIMITS.maxFileBytes) return Promise.reject(new AppError("file_too_large"));
    const jobId = ulid();
    return this.start({ type: "parse-file", jobId, fileId: job.fileId, name: job.name, bytes: job.bytes, options: job.options }, callbacks, [job.bytes]);
  }

  parseText(text: string, options: FileJob["options"], callbacks: JobCallbacks = {}): Promise<Final> {
    return this.start({ type: "parse-text", jobId: ulid(), text, options }, callbacks);
  }

  cancel(jobId: string): void {
    this.post({ type: "cancel", jobId });
  }

  get inFlight(): number {
    return this.pending.size;
  }
}
