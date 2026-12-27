import { remarkReferences, type RuleReference } from "@dm-display/shared";
import {
  createContext,
  createElement,
  useContext,
  useMemo,
  type ReactNode,
} from "react";
import Markdown, { type Components, type ExtraProps } from "react-markdown";
import { useCatalog } from "../i18n/useCatalog";
import { headingAnchor } from "../utils/scenarioToc";
import remarkGfm from "remark-gfm";

/** A context's rendering of a Reference; `null` when it names nothing. */
export type ReferenceRenderer = (ref: RuleReference) => ReactNode;

export type MarkdownReaderProps = {
  content: string;
  className?: string;
  /** The language of `content`, for game text shown in another Language. */
  lang?: string;
  renderReference: ReferenceRenderer;
  /** For editor previews: a broken Reference shows as "Not found". */
  markUnresolved?: boolean;
  /**
   * `scenario`: the long-form reading style of the Scenario Page.
   * `run-in`: the first paragraph continues the line it sits on.
   */
  variant?: "compact" | "scenario" | "run-in";
};

const REMARK_PLUGINS = [remarkGfm, remarkReferences];
const ROOT_CLS = "space-y-2 text-sm";
const CODE_CLS =
  "rounded bg-neutral-100 px-1 py-0.5 font-mono text-xs text-accent-800";
const PRE_CLS =
  "overflow-x-auto rounded-md border border-divider bg-surface p-2.5 text-xs [&_code]:bg-transparent [&_code]:p-0 [&_code]:text-text";
const TH_CLS =
  "border-b border-divider bg-surface px-2 py-1.5 text-left font-semibold";
const LINK_CLS =
  "text-accent-700 underline underline-offset-2 hover:text-accent-800";

type StyledProps = { children?: ReactNode } & ExtraProps;
const ANCHORED = new Set(["h2", "h3"]);

/** h2/h3 carry the anchor of their source line, for the Scenario's contents. */
const anchorProps = (tag: string, node: ExtraProps["node"]) => {
  const line = node?.position?.start.line;
  return ANCHORED.has(tag) && line !== undefined
    ? { "data-anchor": headingAnchor(line) }
    : {};
};

const styled =
  (tag: keyof HTMLElementTagNameMap, className: string) =>
  ({ children, node }: StyledProps) =>
    createElement(tag, { className, ...anchorProps(tag, node) }, children);

const TEXT_CLS = {
  h1: "text-base font-semibold",
  h2: "text-sm font-semibold",
  h3: "text-xs font-semibold uppercase tracking-wide",
  h4: "text-xs font-semibold",
  p: "leading-relaxed",
  strong: "font-semibold",
  em: "italic",
  li: "leading-relaxed",
  blockquote: "border-l-2 border-accent pl-3 text-neutral-700 italic",
  th: TH_CLS,
  td: "border-t border-divider px-2 py-1.5",
} as const;
type TextTag = keyof typeof TEXT_CLS;
const TEXT_TAGS: readonly TextTag[] = [
  "h1",
  "h2",
  "h3",
  "h4",
  "p",
  "strong",
  "em",
  "li",
  "blockquote",
  "th",
  "td",
];

const SCENARIO_ROOT_CLS = "flex flex-col gap-3 text-[15px] text-text";
const SCENARIO_CLS: Record<TextTag, string> = {
  h1: "mb-1.5 font-heading text-[42px] leading-tight font-normal text-balance",
  h2: "mt-[22px] scroll-mt-4 border-t border-divider pt-3.5 font-heading text-[26px] font-(--font-heading-weight)",
  h3: "mt-2.5 scroll-mt-4 font-heading text-xl font-(--font-heading-weight) text-accent-800",
  h4: "font-heading text-base font-(--font-heading-weight)",
  p: "text-justify leading-[1.65] hyphens-auto",
  strong: "font-semibold",
  em: "italic",
  li: "leading-[1.6] text-pretty",
  blockquote:
    "my-2 border-y border-accent px-[22px] py-4 font-heading text-[23px] leading-[1.4] italic text-pretty",
  th: "border-b border-divider px-2 py-[7px] text-left font-semibold",
  td: "border-t border-divider px-2 py-[7px] align-top",
};

const BROKEN_CLS =
  "text-neutral-700 underline decoration-wavy underline-offset-2";

/** A Reference that names nothing, in an editor preview: no action. */
function BrokenReference({ children }: { children: ReactNode }) {
  const { tx } = useCatalog();
  return (
    <span title={tx.reference.notFound} className={BROKEN_CLS}>
      {children}
    </span>
  );
}

const textOf = (value: unknown): string | undefined =>
  typeof value === "string" ? value : undefined;

/** The Reference `remarkReferences` left on a span, if the span is one. */
function referenceOf(node: ExtraProps["node"]): RuleReference | undefined {
  const type = textOf(node?.properties.dataRefType);
  const id = textOf(node?.properties.dataRefId);
  if (type === undefined || id === undefined) return undefined;
  const display = textOf(node?.properties.dataRefLabel);
  return { type, id, display, raw: "" };
}

/** Read from context, so a new renderer never remounts the text around it. */
const ReferenceContext = createContext<{
  render: ReferenceRenderer;
  markUnresolved: boolean;
}>({ render: () => null, markUnresolved: false });

function ReferenceSpan({ node, children }: StyledProps) {
  const { render, markUnresolved } = useContext(ReferenceContext);
  const ref = referenceOf(node);
  if (!ref) return <span>{children}</span>;
  const rendered = render(ref);
  if (rendered !== null) return rendered;
  const label = ref.display ?? ref.id;
  return markUnresolved ? <BrokenReference>{label}</BrokenReference> : label;
}

/** Images show their alt text only; a task checkbox leaves a plain bullet. */
const INERT: Components = {
  img: ({ alt }) => <span>{alt}</span>,
  input: () => null,
};

const makeComponents = (cls: Record<TextTag, string>): Components => ({
  ...Object.fromEntries(TEXT_TAGS.map((t) => [t, styled(t, cls[t])])),
  ...INERT,
  span: ReferenceSpan,
  ul: styled("ul", "list-disc space-y-1 pl-5"),
  ol: styled("ol", "list-decimal space-y-1 pl-5"),
  code: styled("code", CODE_CLS),
  pre: styled("pre", PRE_CLS),
  table: ({ children }) => (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse text-xs">{children}</table>
    </div>
  ),
  a: ({ href, children }) => {
    const safeHref = href?.trim();
    if (!safeHref) return <span>{children}</span>;
    return (
      <a
        href={safeHref}
        target="_blank"
        rel="noopener noreferrer"
        className={LINK_CLS}
      >
        {children}
      </a>
    );
  },
});

const COMPONENTS = makeComponents(TEXT_CLS);
const SCENARIO_COMPONENTS: Components = {
  ...makeComponents(SCENARIO_CLS),
  ul: styled("ul", "list-disc space-y-1 pl-5 marker:text-accent"),
  ol: styled("ol", "list-decimal space-y-1 pl-5 marker:text-accent"),
};
/** Run-in text keeps the line height of what it sits in. */
const RUN_IN_COMPONENTS = makeComponents({ ...TEXT_CLS, p: "" });

const VARIANTS = {
  compact: { root: ROOT_CLS, components: COMPONENTS },
  scenario: { root: SCENARIO_ROOT_CLS, components: SCENARIO_COMPONENTS },
  "run-in": {
    root: "contents [&>*+*]:mt-1.5 [&>p:first-child]:inline",
    components: RUN_IN_COMPONENTS,
  },
};

export function MarkdownReader({
  content,
  className,
  lang,
  renderReference,
  markUnresolved = false,
  variant = "compact",
}: MarkdownReaderProps) {
  const { root, components } = VARIANTS[variant];
  const references = useMemo(
    () => ({ render: renderReference, markUnresolved }),
    [renderReference, markUnresolved],
  );
  return (
    <div lang={lang} className={className ? `${root} ${className}` : root}>
      <ReferenceContext value={references}>
        <Markdown remarkPlugins={REMARK_PLUGINS} components={components}>
          {content}
        </Markdown>
      </ReferenceContext>
    </div>
  );
}
