export interface Finding {
  line: number;
  rule: string;
}
export const CONTENT_RULES: { id: string; re: RegExp }[];
export function scanPath(path: string): Finding[];
export function scanContent(path: string, text: string): Finding[];
export function extractFromPayload(raw: string): { path: string; text: string | null }[];
export function scanStagedFindings(files: string[]): (Finding & { file: string })[];
