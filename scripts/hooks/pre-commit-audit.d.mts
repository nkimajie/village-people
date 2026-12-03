export const APPROVAL_TRAILER: string;
export const CONVENTIONAL: RegExp;
export function parseDiff(diff: string): { path: string; added: string[]; removed: string[] }[];
export function weakenedReasons(diff: string): string[];
export function feeProvenanceReasons(path: string, before: unknown, after: unknown): string[];
export function commitMessageFromCommand(command: string): string | null;
export function messageReasons(message: string): string[];
export function stubReasons(files: string[]): string[];
export function audit(opts: { message: string | null }): string[];
