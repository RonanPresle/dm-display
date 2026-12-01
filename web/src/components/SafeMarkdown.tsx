import Markdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";

export type SafeMarkdownProps = {
  content: string;
  className?: string;
};

const REMARK_PLUGINS = [remarkGfm];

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
  code: ({ children }) => (
    <code className="rounded bg-slate-800/80 px-1 py-0.5 font-mono text-xs text-amber-200">
      {children}
    </code>
  ),
  pre: ({ children }) => (
    <pre className="overflow-x-auto rounded-md border border-slate-800 bg-slate-950/80 p-2.5 text-xs [&_code]:bg-transparent [&_code]:p-0 [&_code]:text-slate-200">
      {children}
    </pre>
  ),
  blockquote: ({ children }) => (
    <blockquote className="border-l-2 border-amber-500/50 pl-3 text-slate-300 italic">
      {children}
    </blockquote>
  ),
  table: ({ children }) => (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse text-xs">{children}</table>
    </div>
  ),
  th: ({ children }) => (
    <th className="border-b border-slate-700 bg-slate-900/70 px-2 py-1.5 text-left font-semibold text-slate-100">
      {children}
    </th>
  ),
  td: ({ children }) => (
    <td className="border-t border-slate-800 px-2 py-1.5 text-slate-200">
      {children}
    </td>
  ),
  a: ({ href, children }) => {
    const safeHref = href?.trim();
    if (!safeHref) return <span>{children}</span>;
    return (
      <a
        href={safeHref}
        target="_blank"
        rel="noopener noreferrer"
        className="text-amber-300 underline underline-offset-2 hover:text-amber-200"
      >
        {children}
      </a>
    );
  },
};

export function SafeMarkdown({ content, className }: SafeMarkdownProps) {
  const rootClass = className
    ? `space-y-2 text-sm text-slate-200 ${className}`
    : "space-y-2 text-sm text-slate-200";
  return (
    <div className={rootClass}>
      <Markdown remarkPlugins={REMARK_PLUGINS} components={COMPONENTS}>
        {content}
      </Markdown>
    </div>
  );
}
