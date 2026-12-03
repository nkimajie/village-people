import type { Locale } from "./locales";

export type Messages = Record<string, unknown>;

/** Loads one locale's message file. Each file is its own chunk so a page only ships the active language. */
export async function loadMessages(locale: Locale): Promise<Messages> {
  let messages: Messages;
  switch (locale) {
    case "en":
      messages = (await import("../../messages/en.json")).default;
      break;
    case "pcm":
      messages = (await import("../../messages/pcm.json")).default;
      break;
    case "pt-PT":
      messages = (await import("../../messages/pt-PT.json")).default;
      break;
  }
  return messages;
}
