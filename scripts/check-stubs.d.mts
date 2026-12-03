export interface StubHit {
  line: number;
  rule: string;
}
export interface StubRule {
  id: string;
  re: RegExp;
}
export function scanText(text: string, rules: StubRule[]): StubHit[];
export function scanRepo(root: string): (StubHit & { file: string })[];
