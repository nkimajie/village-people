import type { IntlError } from "next-intl";

declare const __VP_STRICT_I18N__: boolean | undefined;

/** Strict mode (e2e builds) throws on any missing key so tests catch it; production logs and shows the key path. */
const STRICT = typeof __VP_STRICT_I18N__ !== "undefined" && __VP_STRICT_I18N__;

export function onIntlError(error: IntlError): void {
  if (STRICT) throw error;
  console.error(`[i18n] ${error.code}: ${error.message}`);
}
