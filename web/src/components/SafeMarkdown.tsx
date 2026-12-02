import { Children, createElement, useMemo, type ReactNode } from "react";
import Markdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";

type TextRenderer = (text: string) => ReactNode;

export type SafeMarkdownProps = {
  content: string;
  className?: string;
  renderText?: TextRenderer;
};

const REMARK_PLUGINS = [remarkGfm];
const ROOT_CLS = "space-y-2 text-sm text-slate-200";
const CODE_CLS =
  "rounded bg-slate-800/80 px-1 py-0.5 font-mono text-xs text-amber-200";
const PRE_CLS =
  "overflow-x-auto rounded-md border border-slate-800 bg-slate-950/80 p-2.5 text-xs [&_code]:bg-transparent [&_code]:p-0 [&_code]:text-slate-200";
const TH_CLS =
  "border-b border-slate-700 bg-slate-900/70 px-2 py-1.5 text-left font-semibold text-slate-100";
const LINK_CLS =
  "text-amber-300 underline underline-offset-2 hover:text-amber-200";

const styled =
  (tag: keyof HTMLElementTagNameMap, className: string) =>
  ({ children }: { children?: ReactNode }) =>
    createElement(tag, { className }, children);

const COMPONENTS: Components = {
  h1: styled("h1", "text-base font-semibold text-slate-100"),
  h2: styled("h2", "text-sm font-semibold text-slate-100"),
  h3: styled(
    "h3",
    "text-xs font-semibold uppercase tracking-wide text-slate-100",
  ),
  h4: styled("h4", "text-xs font-semibold text-slate-200"),
  p: styled("p", "leading-relaxed"),
  strong: styled("strong", "font-semibold text-slate-100"),
  em: styled("em", "italic text-slate-200"),
  ul: styled("ul", "list-disc space-y-1 pl-5"),
  ol: styled("ol", "list-decimal space-y-1 pl-5"),
  li: styled("li", "leading-relaxed"),
  code: styled("code", CODE_CLS),
  pre: styled("pre", PRE_CLS),
  blockquote: styled(
    "blockquote",
    "border-l-2 border-amber-500/50 pl-3 text-slate-300 italic",
  ),
  table: ({ children }) => (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse text-xs">{children}</table>
    </div>
  ),
  th: styled("th", TH_CLS),
  td: styled("td", "border-t border-slate-800 px-2 py-1.5 text-slate-200"),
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

const TEXT_TAGS = [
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
] as const;

function withRenderText(renderText: TextRenderer): Components {
  const wrap = (tag: (typeof TEXT_TAGS)[number]) => {
    const base = COMPONENTS[tag] as (p: { children?: ReactNode }) => ReactNode;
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
  renderText,
}: SafeMarkdownProps) {
  const components = useMemo(
    () => (renderText ? withRenderText(renderText) : COMPONENTS),
    [renderText],
  );
  return (
    <div className={className ? `${ROOT_CLS} ${className}` : ROOT_CLS}>
      <Markdown remarkPlugins={REMARK_PLUGINS} components={components}>
        {content}
      </Markdown>
    </div>
  );
}
