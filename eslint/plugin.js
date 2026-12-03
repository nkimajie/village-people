import noLiteralJsxText from "./rules/no-literal-jsx-text.js";

const plugin = {
  meta: { name: "village" },
  rules: { "no-literal-jsx-text": noLiteralJsxText },
};

export default plugin;
