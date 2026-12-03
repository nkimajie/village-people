/**
 * In-world copy for the error and not-found screens. English only until the i18n spec wires next-intl;
 * i18n task 1 moves these into messages/*.json (`err.*`, `404.*`) and deletes this file.
 */
export const FALLBACK_COPY = {
  notFound: {
    title: "This compound no dey here",
    body: "Olu the Owl searched every yard. The page you want is not in this village.",
    cta: "Back to the village",
  },
  error: {
    title: "The lantern flickered",
    body: "Something went wrong on our side. Your data is safe on your device.",
    cta: "Light it again",
  },
} as const;
