export interface CopyHit {
  line: number;
  term: string;
}
export interface Matcher {
  term: string;
  re: RegExp;
}
export function buildMatchers(terms: string[]): Matcher[];
export function scanText(text: string, matchers: Matcher[]): CopyHit[];
export function scanRepo(root: string, terms: string[]): (CopyHit & { file: string })[];
export function loadTerms(root: string): string[];
