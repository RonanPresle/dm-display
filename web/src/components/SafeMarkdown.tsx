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

const TEXT_CLS = {
  h1: "text-base font-semibold text-slate-100",
  h2: "text-sm font-semibold text-slate-100",
  h3: "text-xs font-semibold uppercase tracking-wide text-slate-100",
  h4: "text-xs font-semibold text-slate-200",
  p: "leading-relaxed",
  strong: "font-semibold text-slate-100",
  em: "italic text-slate-200",
  li: "leading-relaxed",
  blockquote: "border-l-2 border-amber-500/50 pl-3 text-slate-300 italic",
  th: TH_CLS,
  td: "border-t border-slate-800 px-2 py-1.5 text-slate-200",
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
