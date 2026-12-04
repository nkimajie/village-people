import { IngestError } from "../worker/protocol";
import type { PdfDocument, PdfjsLike } from "./types";

export interface LoadOptions {
  /** Where the self-hosted cMaps and standard fonts live ("/pdfjs/" in the browser). Omit in Node. */
  assetBase?: string;
  /** Asks the user for the password; null cancels. The password is passed straight to pdf.js and never kept. */
  requestPassword: (reason: "required" | "incorrect") => Promise<string | null>;
  signal?: AbortSignal;
}

/** Opens a PDF with pdf.js, running the password round trip when the file is encrypted (Part 2 §5.4.1–5.4.2). */
export async function loadPdf(pdfjs: PdfjsLike, bytes: Uint8Array, opts: LoadOptions): Promise<PdfDocument> {
  const params: Record<string, unknown> = {
    data: bytes,
    isEvalSupported: false,
    disableFontFace: true,
    useSystemFonts: false,
  };
  if (opts.assetBase !== undefined) {
    params["cMapUrl"] = `${opts.assetBase}cmaps/`;
    params["cMapPacked"] = true;
    params["standardFontDataUrl"] = `${opts.assetBase}standard_fonts/`;
  }
  const task = pdfjs.getDocument(params);
  const state = { cancelled: false };
  task.onPassword = (update, reason) => {
    const why = reason === pdfjs.PasswordResponses.INCORRECT_PASSWORD ? "incorrect" : "required";
    void opts.requestPassword(why).then((password) => {
      if (password === null || opts.signal?.aborted === true) {
        state.cancelled = true;
        void task.destroy();
        return;
      }
      update(password);
    });
  };
  try {
    return await task.promise;
  } catch (error) {
    if (state.cancelled) throw new IngestError("password-cancelled");
    const name = error instanceof Error ? error.name : "";
    if (name === "InvalidPDFException" || name === "FormatError") throw new IngestError("corrupt");
    throw error;
  }
}

/** Releases the document and its worker-side resources. */
export async function closePdf(doc: PdfDocument): Promise<void> {
  await doc.loadingTask.destroy();
}
