---
inclusion: always
---
# Cultural guardrails (binding for code, copy, art, sound and AI prompts)

## The central move
"Village people" (Nigerian slang for enemies of progress) is RE-TARGETED: "Your village people no be person. Na charges, apps and habits." Spirits are fees, apps and habits ONLY. Never imply that a relative, elder, in-law, friend, lender as a person, or any ethnic/religious group causes the losses.

## Use (with respect)
Invented spirits; boarding-school urban legends as parody (Madam Koi Koi → "Madam Debit-Debit", Bush Baby, Bunk Shaker); "ojuju" only as a generic word, never a character; Tales by Moonlight as a homage by description (no NTA logos/footage); "Story, story!" / "Story!"; Yoruba "Àlọ́ o!" / "Àlọ́!" with correct tone marks; Hausa "Kurunkus" (flag for native review); Akan "the tale is not meant to be believed / it is meant to be kept" as a playful disclaimer; the tortoise "All of you" feast tale; NEPA blackout and "UP NEPA!"; generator hum; harmattan; lantern; owl as a WISE companion (Olu the Owl); iroko as a plain silhouette landmark; talking drum (gángan/dùndún, not bàtá); danfo slogans; adire-STYLE original patterns with our own names; Uli LINE QUALITY only; Akwete generic strip geometry; Nollywood-horror LOOK (VHS grain, title cards, thunder flash) without its content; proverbs from the verified bank.

## Avoid (never appears in code, copy, art, sound, prompts or tests)
1. Mami Wata, Olókun, Ṣàngó, Èṣù or any Òrìṣà; Ifá, babaláwo, divination trays, opele, cowrie divination layouts.
2. Egungun or any masquerade silhouette.
3. Ogbanje / Abiku.
4. Iroko-man, tree offerings, faces in the iroko, the Oluronbi tale.
5. The word "juju" in any language.
6. Nsibidi or Nsibidi-looking glyphs; ukara cloth.
7. Money rituals, "blood money", "yahoo plus", shrines, human sacrifice, calabash offerings at crossroads.
8. Witchcraft accusations; relatives/elders as villains.
9. Owl as witch or death omen; any harm to owls.
10. Ibeji twin imagery (Maigadi is a "twin" only as the user's abstract silhouette; Echo Debit is an echo, never twins).
11. Ethnic stereotypes or caricatures (no "Igbo trader", "Yoruba party", "Hausa mai-gadi" depictions, no Fulani/herder references, no mocked accents).
12. Religious language or jokes ("God abeg", "Jesus!", "Amen", "Ase", "deliverance", "anointing", "pastor", "fire fire", "Allah ya kiyaye", "Inshallah" as a joke).
13. Shaming money behaviour; roast is opt-in and disabled for odds-whisperer and bunk-shaker; remittances are love, never a leak.
14. Copied IP: Netflix *Madam Koi-Koi* designs, *Living in Bondage* or NTA footage/logos, bank logos/colours, brand logos, copyrighted sound. Merchant tiles use first letters only.
15. Unverified fee claims: fees come from versioned config with `lastVerified` + `sourceUrl`, labelled "reference"; FX is labelled "reference rate".
16. Benin bronze figures/plaques/Obas; Nok heads (material and colour inspiration only).

## Enforcement
- `scripts/check-copy.mjs` (inside `npm run verify`) fails on the deny list in `scripts/guardrail-denylist.json` across `messages/**`, `src/**` (including the prompts in `src/server/ai/prompts/**`) and `mcp/**` (case-insensitive, word-boundary; the deny list stores the terms above). Exactly three files are exempt, because they must name the avoided traditions so the model and the post-check can avoid them: `src/server/ai/prompts/guardrails.ts`, `src/server/ai/prompts/maigadi.system.ts` and `src/ai/client/cultureGuard.ts`. Each starts with the line `// guardrail-list: allowed`, and the checker honours that marker in those three paths only.
- The `copy-review` hook lists every `needsNativeReview: true` key in `messages/_meta.json` after message files change.
- Maigadi system prompts include these rules verbatim (Part 3).
