import { Linter } from "eslint";
import { describe, expect, it } from "vitest";
import plugin from "../../../eslint/plugin.js";

function lint(code: string): string[] {
  const linter = new Linter();
  const messages = linter.verify(
    code,
    [
      {
        files: ["**/*.tsx"],
        plugins: { village: plugin },
        languageOptions: { parserOptions: { ecmaFeatures: { jsx: true } } },
        rules: { "village/no-literal-jsx-text": "error" },
      },
    ],
    { filename: "x.tsx" },
  );
  return messages.map((m) => m.message);
}

describe("village/no-literal-jsx-text", () => {
  it("flags literal words", () => {
    expect(lint("const a = <p>Hello world</p>;").length).toBe(1);
  });

  it("flags string literals in expression containers", () => {
    expect(lint('const a = <p>{"Hello"}</p>;').length).toBe(1);
  });

  it("allows message lookups", () => {
    expect(lint("const a = <p>{t('hello')}</p>;")).toEqual([]);
  });

  it("allows whitespace and punctuation-only text", () => {
    expect(lint("const a = <p> · — </p>;")).toEqual([]);
  });

  it("allows text inside aria-hidden decorative nodes", () => {
    expect(lint('const a = <span aria-hidden="true">ghost</span>;')).toEqual([]);
    expect(lint("const a = <span aria-hidden>ghost</span>;")).toEqual([]);
  });

  it("still flags text nested in a non-hidden sibling", () => {
    expect(lint('const a = <div><span aria-hidden="true">x</span><b>Hi</b></div>;').length).toBe(1);
  });
});

describe("village/no-literal-jsx-text edge cases", () => {
  it("flags accented and non-Latin letters", () => {
    expect(lint("const a = <p>Olá</p>;").length).toBe(1);
    expect(lint("const a = <p>Àlọ́</p>;").length).toBe(1);
  });

  it("allows numbers, currency symbols and emoji without letters", () => {
    expect(lint("const a = <p>{'·'} 42 ₦ € 🏮</p>;")).toEqual([]);
  });

  it("allows string attributes, which are not JSX text", () => {
    expect(lint('const a = <img alt={t("x")} className="flex gap-2" />;')).toEqual([]);
  });

  it("treats aria-hidden={true} as decorative and aria-hidden={false} as visible", () => {
    expect(lint("const a = <span aria-hidden={true}>ghost</span>;")).toEqual([]);
    expect(lint("const a = <span aria-hidden={false}>ghost</span>;").length).toBe(1);
  });

  it("flags literal text inside fragments", () => {
    expect(lint("const a = <>Hello</>;").length).toBe(1);
  });
});
