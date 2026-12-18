/**
 * oxlint JS plugin: colours come from the theme tokens of web/src/index.css
 * (CODING_STANDARDS 8). Tailwind's own palettes and the `dark:` variant are
 * the look from before GM Screen v2.
 */
const PALETTE =
  /(?:^|[\s:!"'`(-])((?:[a-z]+-)+(?:slate|gray|zinc|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)-(?:50|[1-9]00|950))\b/;
const DARK = /(?:^|\s)(dark:\S*)/;

type Fields = { [key: string]: unknown };
type Node = Fields & { type: string };
type Context = { report: (report: { node: Node; message: string }) => void };

const isFields = (value: unknown): value is Fields =>
  typeof value === "object" && value !== null;

/** The source text of a string literal or of one piece of a template string. */
const textOf = (node: Node): string | null => {
  if (node.type === "Literal")
    return typeof node.value === "string" ? node.value : null;
  if (node.type === "TemplateElement" && isFields(node.value)) {
    const { cooked } = node.value;
    return typeof cooked === "string" ? cooked : null;
  }
  return null;
};

const themeColors = {
  create: (context: Context) => {
    const check = (node: Node) => {
      const text = textOf(node);
      if (text === null) return;
      const palette = PALETTE.exec(text)?.[1];
      if (palette !== undefined) {
        context.report({
          node,
          message: `Colour "${palette}" with a theme token (text, bg, surface, divider, neutral-*, accent-*, accent-2-*): tokens follow the light and dark themes.`,
        });
      }
      const dark = DARK.exec(text)?.[1];
      if (dark !== undefined) {
        context.report({
          node,
          message: `Drop "${dark}": a theme token already switches with data-theme.`,
        });
      }
    };
    return { Literal: check, TemplateElement: check };
  },
};

export default {
  meta: { name: "dm-display" },
  rules: { "theme-colors": themeColors },
};
