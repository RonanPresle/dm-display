/**
 * oxlint JS plugin: interface text in these props must come from the catalog
 * (CODING_STANDARDS 7). `react/jsx-no-literals` only checks JSX children.
 */
const TEXT_PROPS = new Set([
  "aria-label",
  "title",
  "placeholder",
  "alt",
  "label",
]);

type Fields = { [key: string]: unknown };
type Node = Fields & { type: string };
type Context = { report: (report: { node: Node; message: string }) => void };

const isFields = (value: unknown): value is Fields =>
  typeof value === "object" && value !== null;
const isNode = (value: unknown): value is Node =>
  isFields(value) && typeof value.type === "string";

/** The text a prop value spells out literally, or null if it is computed. */
const literalText = (value: unknown): string | null => {
  if (!isNode(value)) return null;
  if (value.type === "Literal")
    return typeof value.value === "string" ? value.value : null;
  if (value.type === "JSXExpressionContainer")
    return literalText(value.expression);
  if (value.type !== "TemplateLiteral") return null;
  const { expressions, quasis } = value;
  if (!Array.isArray(expressions) || expressions.length > 0) return null;
  const [quasi] = Array.isArray(quasis) ? quasis : [];
  const cooked = isFields(quasi) && isFields(quasi.value) && quasi.value.cooked;
  return typeof cooked === "string" ? cooked : null;
};

const propName = (node: Node): string | null =>
  isNode(node.name) && typeof node.name.name === "string"
    ? node.name.name
    : null;

const noLiteralProps = {
  create: (context: Context) => ({
    JSXAttribute(node: Node) {
      const name = propName(node);
      if (name === null || !TEXT_PROPS.has(name)) return;
      // An empty `alt` marks a decorative image: there is no text to translate.
      if (literalText(node.value)?.trim()) {
        context.report({
          node,
          message: `Take the "${name}" text from the catalog (web/src/i18n/catalog.ts), not a literal.`,
        });
      }
    },
  }),
};

export default {
  meta: { name: "dm-display" },
  rules: { "no-literal-props": noLiteralProps },
};
