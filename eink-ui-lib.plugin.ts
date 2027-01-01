import type { CSSOptions, Plugin } from "vite";

/** A PostCSS plugin, as Vite's `css.postcss` option takes it. */
type PostCssPlugin = NonNullable<
  Exclude<CSSOptions["postcss"], string | undefined>["plugins"]
>[number];

/** Blocks of the library's stylesheet the app uses. Add one here when a new component is imported. */
const USED_BLOCKS = [
  "button",
  "checkbox",
  "input",
  "label",
  "radio-group",
  "radio-input",
  "table",
  "table-body",
  "table-cell",
  "table-head",
  "table-header-cell",
  "table-row",
  "title",
];

/** A selector that starts with one of {@link USED_BLOCKS}, its elements or its modifiers. */
const USED_SELECTOR = new RegExp(`^\\.eink-(?:${USED_BLOCKS.join("|")})(?![a-z]|-[a-z])`);

/** Path of the library's bundle and stylesheet inside node_modules. */
const LIBRARY_SCRIPT = /\/e-ink-ui-lib\/dist\/index\.js$/;
const LIBRARY_STYLES = /\/e-ink-ui-lib\/dist\/index\.css$/;

/** True for the design tokens and the styles of used components. */
const isUsed = (selector: string) => selector === ":root" || USED_SELECTOR.test(selector.trim());

/**
 * Keeps only the tokens and the used components of the library's single stylesheet.
 * Drops its fonts (2 MB) and its global reset, which would remove focus outlines and
 * scrollbars from the whole app.
 */
export const einkUiLibStyles: PostCssPlugin = {
  postcssPlugin: "eink-ui-lib-styles",
  Once(root) {
    if (!LIBRARY_STYLES.test(root.source?.input.file ?? "")) return;

    root.walkAtRules((rule) => void rule.remove());
    root.walkRules((rule) => {
      const selectors = rule.selectors.filter(isUsed);

      if (selectors.length) rule.selectors = selectors;
      else rule.remove();
    });
  },
};

/** Replaces `search` once; fails when a new library version no longer contains it. */
function replaceOnce(code: string, search: RegExp, replacement: string): string {
  if (!search.test(code)) throw new Error(`e-ink-ui-lib changed, review ADR 0018: ${search}`);

  return code.replace(search, replacement);
}

/**
 * Lets the bundler drop the barcode and QR code generators, which the library bundles and
 * runs on import (90 kB). Marks both as free of side effects; they would still work if used.
 */
export const einkUiLibScript: Plugin = {
  name: "eink-ui-lib-script",
  apply: "build",
  transform: {
    filter: { id: LIBRARY_SCRIPT },
    handler(code) {
      const withoutBarcode = replaceOnce(
        code,
        /(\/\* @__PURE__ \*\/ \w+\()(\(\/\* @__PURE__ \*\/ \w+\(\(\(e, t\) => \{)/,
        "$1/* @__PURE__ */ $2",
      );
      const withoutQrCode = replaceOnce(
        withoutBarcode,
        /(\/\/ node_modules\/qrcode-generator\/\S+\n)([\s\S]*?\n)(\w+)\.stringToBytes;\n/,
        "$1var $3 = /* @__PURE__ */ (() => {\n$2return $3;\n})();\n",
      );

      return { code: withoutQrCode, map: null };
    },
  },
};
