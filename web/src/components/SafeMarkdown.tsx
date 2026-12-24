import { Children, createElement, useMemo, type ReactNode } from "react";
import Markdown, { type Components, type ExtraProps } from "react-markdown";
import { headingAnchor } from "../utils/scenarioToc";
import remarkGfm from "remark-gfm";

type TextRenderer = (text: string) => ReactNode;

export type SafeMarkdownProps = {
  content: string;
  className?: string;
  /** The language of `content`, for game text shown in another Language. */
  lang?: string;
  renderText?: TextRenderer;
  /** `scenario`: the long-form reading style of the Scenario Page. */
  variant?: "compact" | "scenario";
};

const REMARK_PLUGINS = [remarkGfm];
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

/** Images show their alt text only; a task checkbox leaves a plain bullet. */
const INERT: Components = {
  img: ({ alt }) => <span>{alt}</span>,
  input: () => null,
};

const makeComponents = (cls: Record<TextTag, string>): Components => ({
  ...Object.fromEntries(TEXT_TAGS.map((t) => [t, styled(t, cls[t])])),
  ...INERT,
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

function withRenderText(
  renderText: TextRenderer,
  components: Components,
  cls: Record<TextTag, string>,
): Components {
  const wrap = (tag: TextTag) => {
    const base = styled(tag, cls[tag]);
    return ({ children, node }: StyledProps) =>
      base({
        node,
        children: Children.map(children, (c) =>
          typeof c === "string" && c.trim() ? renderText(c) : c,
        ),
      });
  };
  return {
    ...components,
    ...Object.fromEntries(TEXT_TAGS.map((tag) => [tag, wrap(tag)])),
  };
}

export function SafeMarkdown({
  content,
  className,
  lang,
  renderText,
  variant = "compact",
}: SafeMarkdownProps) {
  const scenario = variant === "scenario";
  const components = useMemo(() => {
    const base = scenario ? SCENARIO_COMPONENTS : COMPONENTS;
    const cls = scenario ? SCENARIO_CLS : TEXT_CLS;
    return renderText ? withRenderText(renderText, base, cls) : base;
  }, [renderText, scenario]);
  const root = scenario ? SCENARIO_ROOT_CLS : ROOT_CLS;
  return (
    <div lang={lang} className={className ? `${root} ${className}` : root}>
      <Markdown remarkPlugins={REMARK_PLUGINS} components={components}>
        {content}
      </Markdown>
    </div>
  );
}
