// Bans literal user-facing text in JSX. Text must come from the message files via next-intl.
// Allowed: whitespace, punctuation/symbol-only text, and text inside an element marked aria-hidden (decorative glyphs).

/** @param {string} text */
function hasLetters(text) {
  return /\p{L}/u.test(text);
}

/** @param {import("estree").Node & { parent?: unknown }} node */
function insideAriaHidden(node) {
  /** @type {any} */
  let current = node.parent;
  while (current) {
    if (current.type === "JSXElement") {
      const attrs = current.openingElement.attributes;
      for (const attr of attrs) {
        if (attr.type !== "JSXAttribute" || attr.name.name !== "aria-hidden") continue;
        if (attr.value === null) return true;
        if (attr.value.type === "Literal" && (attr.value.value === "true" || attr.value.value === true)) return true;
        if (
          attr.value.type === "JSXExpressionContainer" &&
          attr.value.expression.type === "Literal" &&
          attr.value.expression.value === true
        ) {
          return true;
        }
      }
    }
    current = current.parent;
  }
  return false;
}

/** @type {import("eslint").Rule.RuleModule} */
const rule = {
  meta: {
    type: "problem",
    docs: { description: "Disallow literal text in JSX; use next-intl messages" },
    schema: [],
    messages: {
      literal: "Literal text in JSX: move it to messages/*.json and render it with next-intl.",
    },
  },
  create(context) {
    return {
      JSXText(node) {
        const value = /** @type {any} */ (node).value;
        if (typeof value !== "string" || !hasLetters(value)) return;
        if (insideAriaHidden(node)) return;
        context.report({ node, messageId: "literal" });
      },
      JSXExpressionContainer(node) {
        const expr = node.expression;
        if (expr.type !== "Literal" || typeof expr.value !== "string") return;
        if (node.parent.type !== "JSXElement" && node.parent.type !== "JSXFragment") return;
        if (!hasLetters(expr.value) || insideAriaHidden(node)) return;
        context.report({ node, messageId: "literal" });
      },
    };
  },
};

export default rule;
