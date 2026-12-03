export const BUDGETS: { firstLoadHome: number; villageExtra: number; threeChunk: number };
export const CALM_FORBIDDEN: string[];
export function scriptSrcs(html: string): string[];
export function gzipSize(buf: Uint8Array): number;
export function firstLoad(root: string, route: string): { total: number; files: { src: string; text: string }[] } | null;
export function check(root: string): { problems: string[]; homeBytes: number };
