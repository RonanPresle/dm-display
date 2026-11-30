import Markdown from "react-markdown";

export type SafeMarkdownProps = {
  content: string;
  className?: string;
};

export function SafeMarkdown({ content }: SafeMarkdownProps) {
  return (
    <div>
      <Markdown>{content}</Markdown>
    </div>
  );
}
