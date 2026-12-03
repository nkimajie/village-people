export const START: string;
export const END: string;
export interface KiroStats {
  steering: number;
  inclusion: Record<string, number>;
  specs: number;
  requirements: number;
  ears: number;
  done: number;
  total: number;
  hooks: number;
  triggers: Record<string, number>;
  servers: string[];
  oracleTools: number;
  pbtFiles: number;
}
export function collect(root: string): KiroStats;
export function buildTable(c: KiroStats): string;
export function render(readme: string, table: string): string;
