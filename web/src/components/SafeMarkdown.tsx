import { Children, createElement, useMemo, type ReactNode } from "react";
import Markdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";

type TextRenderer = (text: string) => ReactNode;

export type SafeMarkdownProps = {
  content: string;
  className?: string;
  /** The language of `content`, for game text shown in another Language. */
  lang?: string;
  renderText?: TextRenderer;
};

const REMARK_PLUGINS = [remarkGfm];
const ROOT_CLS = "space-y-2 text-sm text-text";
const CODE_CLS =
  "rounded bg-neutral-200 px-1 py-0.5 font-mono text-xs text-accent-700";
const PRE_CLS =
  "overflow-x-auto rounded-md border border-divider bg-neutral-100 p-2.5 text-xs [&_code]:bg-transparent [&_code]:p-0 [&_code]:text-text";
const TH_CLS =
  "border-b border-divider bg-neutral-100 px-2 py-1.5 text-left font-semibold text-text";
const LINK_CLS =
  "text-accent-700 underline underline-offset-2 hover:text-accent-800";

const styled =
  (tag: keyof HTMLElementTagNameMap, className: string) =>
  ({ children }: { children?: ReactNode }) =>
    createElement(tag, { className }, children);

const TEXT_CLS = {
  h1: "text-base font-semibold text-text",
  h2: "text-sm font-semibold text-text",
  h3: "text-xs font-semibold uppercase tracking-wide text-text",
  h4: "text-xs font-semibold text-text",
  p: "leading-relaxed",
  strong: "font-semibold text-text",
  em: "italic text-text",
  li: "leading-relaxed",
  blockquote: "border-l-2 border-accent/50 pl-3 text-neutral-800 italic",
  th: TH_CLS,
  td: "border-t border-divider px-2 py-1.5 text-text",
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

const COMPONENTS: Components = {
  ...Object.fromEntries(TEXT_TAGS.map((t) => [t, styled(t, TEXT_CLS[t])])),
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
};

function withRenderText(renderText: TextRenderer): Components {
  const wrap = (tag: TextTag) => {
    const base = styled(tag, TEXT_CLS[tag]);
    return ({ children }: { children?: ReactNode }) =>
      base({
        children: Children.map(children, (c) =>
          typeof c === "string" && c.trim() ? renderText(c) : c,
        ),
      });
  };
  return {
    ...COMPONENTS,
    ...Object.fromEntries(TEXT_TAGS.map((tag) => [tag, wrap(tag)])),
  };
}

export function SafeMarkdown({
  content,
  className,
  lang,
  renderText,
}: SafeMarkdownProps) {
  const components = useMemo(
    () => (renderText ? withRenderText(renderText) : COMPONENTS),
    [renderText],
  );
  return (
    <div
      lang={lang}
      className={className ? `${ROOT_CLS} ${className}` : ROOT_CLS}
    >
      <Markdown remarkPlugins={REMARK_PLUGINS} components={components}>
        {content}
      </Markdown>
    </div>
  );
}
