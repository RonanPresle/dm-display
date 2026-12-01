import Markdown, { type Components } from "react-markdown";

export type SafeMarkdownProps = {
  content: string;
  className?: string;
};

const COMPONENTS: Components = {
  p: ({ children }) => <p className="leading-relaxed">{children}</p>,
  strong: ({ children }) => (
    <strong className="font-semibold text-slate-100">{children}</strong>
  ),
  em: ({ children }) => <em className="italic text-slate-200">{children}</em>,
};

export function SafeMarkdown({ content }: SafeMarkdownProps) {
  return (
    <div className="space-y-2 text-sm text-slate-200">
      <Markdown components={COMPONENTS}>{content}</Markdown>
    </div>
  );
}
