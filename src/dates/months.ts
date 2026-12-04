/** Month-name lookup: English and Portuguese, short and full, accent- and case-insensitive, optional trailing dot. */
const NAMES: readonly (readonly string[])[] = [
  ["jan", "january", "janeiro"],
  ["feb", "fev", "february", "fevereiro"],
  ["mar", "march", "marco"],
  ["apr", "abr", "april", "abril"],
  ["may", "mai", "maio"],
  ["jun", "june", "junho"],
  ["jul", "july", "julho"],
  ["aug", "ago", "august", "agosto"],
  ["sep", "sept", "set", "september", "setembro"],
  ["oct", "out", "october", "outubro"],
  ["nov", "november", "novembro"],
  ["dec", "dez", "december", "dezembro"],
];

const LOOKUP = new Map<string, number>();
NAMES.forEach((names, i) => {
  for (const n of names) LOOKUP.set(n, i + 1);
});

export function stripAccents(s: string): string {
  return s.normalize("NFD").replace(/\p{M}/gu, "");
}

/** 1–12, or null when the token is not a month name. */
export function monthFromName(token: string): number | null {
  return LOOKUP.get(stripAccents(token).toLowerCase().replace(/\.$/, "")) ?? null;
}

export const EN_SHORT = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"] as const;
export const PT_SHORT = ["Jan", "Fev", "Mar", "Abr", "Mai", "Jun", "Jul", "Ago", "Set", "Out", "Nov", "Dez"] as const;
