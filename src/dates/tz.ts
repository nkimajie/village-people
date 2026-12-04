/** Default statement timezone per bank (Part 2 §5.11.1). Multi-country wallets use the profile timezone. */
const BANK_COUNTRY: Readonly<Record<string, string>> = {
  gtbank: "NG",
  access: "NG",
  zenith: "NG",
  uba: "NG",
  firstbank: "NG",
  opay: "NG",
  moniepoint: "NG",
  kuda: "NG",
  palmpay: "NG",
  "lantern-mfb": "NG",
  millennium: "PT",
  cgd: "PT",
  monzo: "GB",
};

const PROFILE_TZ_BANKS = new Set(["revolut", "wise", "n26"]);

export const COUNTRY_TZ: Readonly<Record<string, string>> = {
  NG: "Africa/Lagos",
  PT: "Europe/Lisbon",
  GB: "Europe/London",
  US: "America/New_York",
  DE: "Europe/Berlin",
  FR: "Europe/Paris",
  IE: "Europe/Dublin",
  ES: "Europe/Madrid",
  NL: "Europe/Amsterdam",
  IT: "Europe/Rome",
  CA: "America/Toronto",
  GH: "Africa/Accra",
  KE: "Africa/Nairobi",
  ZA: "Africa/Johannesburg",
  AE: "Asia/Dubai",
};

export function isValidTz(tz: string): boolean {
  try {
    new Intl.DateTimeFormat("en", { timeZone: tz });
    return true;
  } catch (error) {
    if (error instanceof RangeError) return false;
    throw error;
  }
}

export function bankCountry(bankId: string): string | null {
  return BANK_COUNTRY[bankId] ?? null;
}

export function countryTimezone(country: string | null): string | null {
  return country === null ? null : (COUNTRY_TZ[country] ?? null);
}

/** Statement timezone: the bank's country default, the profile timezone for multi-country wallets, else UTC. */
export function statementTimezone(bankId: string, profileTz: string | null): string {
  const profile = profileTz !== null && isValidTz(profileTz) ? profileTz : null;
  if (PROFILE_TZ_BANKS.has(bankId) && profile !== null) return profile;
  return countryTimezone(bankCountry(bankId)) ?? profile ?? "UTC";
}
