/** One positioned text run on a PDF page (PDF user space, origin bottom-left). */
export interface Item {
  str: string;
  x: number;
  y: number;
  w: number;
  h: number;
  angleDeg: number;
  font: string;
  page: number;
}

export interface Cell {
  text: string;
  x0: number;
  x1: number;
}

export interface Line {
  page: number;
  y: number;
  /** Median text height of the line's items. */
  h: number;
  cells: Cell[];
}

/** The subset of pdf.js the ingestion code uses, so the worker and Node tests can inject different builds. */
export interface PdfTextItem {
  str: string;
  width: number;
  height: number;
  transform: number[];
  fontName: string;
}

export interface PdfPage {
  view: number[];
  getTextContent(opts: { includeMarkedContent: boolean }): Promise<{ items: unknown[] }>;
  getOperatorList(): Promise<{ fnArray: number[]; argsArray: unknown[] }>;
  getViewport(opts: { scale: number }): { width: number; height: number };
}

export interface PdfDocument {
  numPages: number;
  getPage(n: number): Promise<PdfPage>;
  /** pdf.js 6 closes a document through its loading task. */
  loadingTask: { destroy(): Promise<void> };
}

export interface PdfLoadingTask {
  promise: Promise<PdfDocument>;
  onPassword: ((update: (password: string) => void, reason: number) => void) | null;
  destroy(): Promise<void>;
}

export interface PdfjsLike {
  getDocument(params: Record<string, unknown>): PdfLoadingTask;
  PasswordResponses: { NEED_PASSWORD: number; INCORRECT_PASSWORD: number };
  OPS: Record<string, number>;
}
