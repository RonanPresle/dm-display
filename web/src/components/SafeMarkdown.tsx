import Markdown, { type Components } from "react-markdown";

export type SafeMarkdownProps = {
  content: string;
  className?: string;
};

const COMPONENTS: Components = {
  h1: ({ children }) => (
    <h1 className="text-base font-semibold text-slate-100">{children}</h1>
  ),
  h2: ({ children }) => (
    <h2 className="text-sm font-semibold text-slate-100">{children}</h2>
  ),
  h3: ({ children }) => (
    <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-100">
      {children}
    </h3>
  ),
  h4: ({ children }) => (
    <h4 className="text-xs font-semibold text-slate-200">{children}</h4>
  ),
  p: ({ children }) => <p className="leading-relaxed">{children}</p>,
  strong: ({ children }) => (
    <strong className="font-semibold text-slate-100">{children}</strong>
  ),
  em: ({ children }) => <em className="italic text-slate-200">{children}</em>,
  ul: ({ children }) => (
    <ul className="list-disc space-y-1 pl-5">{children}</ul>
  ),
  ol: ({ children }) => (
    <ol className="list-decimal space-y-1 pl-5">{children}</ol>
  ),
  li: ({ children }) => <li className="leading-relaxed">{children}</li>,
};

export function SafeMarkdown({ content, className }: SafeMarkdownProps) {
  const rootClass = className
    ? `space-y-2 text-sm text-slate-200 ${className}`
    : "space-y-2 text-sm text-slate-200";
  return (
    <div className={rootClass}>
      <Markdown components={COMPONENTS}>{content}</Markdown>
    </div>
  );
}
