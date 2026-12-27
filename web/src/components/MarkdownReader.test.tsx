import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { LanguageContext } from "../i18n/useCatalog";
import { MarkdownReader } from "./MarkdownReader";

const none = () => null;

describe("MarkdownReader", () => {
  it("escapes raw HTML tags as literal text without creating script or img elements", () => {
    const html =
      '<script>alert(1)</script>\n\n<img src="x" onerror="alert(1)" />';
    const { container } = render(
      <MarkdownReader
        markUnresolved={false}
        content={html}
        renderReference={none}
      />,
    );
    expect(container.querySelector("script")).toBeNull();
    expect(container.querySelector("img")).toBeNull();
    expect(container).toHaveTextContent("<script>alert(1)</script>");
    expect(container).toHaveTextContent('<img src="x" onerror="alert(1)" />');
  });

  it("renders paragraphs with styled bold and italic emphasis", () => {
    const md = "First **bold** and *italic*.\n\nSecond paragraph.";
    const { container } = render(
      <MarkdownReader
        markUnresolved={false}
        renderReference={none}
        content={md}
      />,
    );
    const paragraphs = container.querySelectorAll("p");
    expect(paragraphs).toHaveLength(2);
    expect(paragraphs[0]).toHaveClass("leading-relaxed");
    expect(container.querySelector("strong")).toHaveTextContent("bold");
    expect(container.querySelector("strong")).toHaveClass("font-semibold");
    expect(container.querySelector("em")).toHaveTextContent("italic");
    expect(container.querySelector("em")).toHaveClass("italic");
  });

  it("applies optional className to the root container", () => {
    const { container } = render(
      <MarkdownReader
        markUnresolved={false}
        renderReference={none}
        content="Hello"
        className="text-xs custom-class"
      />,
    );
    expect(container.firstElementChild).toHaveClass("text-xs", "custom-class");
  });

  it("renders unordered and ordered lists with list markers", () => {
    const md = "- Alpha\n- Beta\n\n1. First\n2. Second";
    const { container } = render(
      <MarkdownReader
        markUnresolved={false}
        renderReference={none}
        content={md}
      />,
    );
    expect(container.querySelector("ul")).toHaveClass("list-disc");
    expect(container.querySelector("ol")).toHaveClass("list-decimal");
    const items = [...container.querySelectorAll("li")].map(
      (el) => el.textContent,
    );
    expect(items).toEqual(["Alpha", "Beta", "First", "Second"]);
  });

  it("renders headings with dark-theme typography", () => {
    render(
      <MarkdownReader
        markUnresolved={false}
        renderReference={none}
        content={"# Title\n\n## Section\n\n### Detail"}
      />,
    );
    expect(
      screen.getByRole("heading", { level: 1, name: "Title" }),
    ).toHaveClass("font-semibold");
    expect(
      screen.getByRole("heading", { level: 2, name: "Section" }),
    ).toHaveClass("font-semibold");
    expect(
      screen.getByRole("heading", { level: 3, name: "Detail" }),
    ).toHaveClass("font-semibold");
  });

  it("renders inline code with monospace styling", () => {
    const { container } = render(
      <MarkdownReader
        markUnresolved={false}
        renderReference={none}
        content="Roll `2d6 + 1`."
      />,
    );
    const code = container.querySelector("code");
    expect(code).toHaveTextContent("2d6 + 1");
    expect(code).toHaveClass("font-mono");
  });

  it("renders blockquotes with left border styling", () => {
    const { container } = render(
      <MarkdownReader
        markUnresolved={false}
        renderReference={none}
        content="> Optional rule."
      />,
    );
    const quote = container.querySelector("blockquote");
    expect(quote).toHaveTextContent("Optional rule.");
    expect(quote).toHaveClass("border-l-2");
  });

  it("renders GFM strikethrough text", () => {
    const { container } = render(
      <MarkdownReader
        markUnresolved={false}
        renderReference={none}
        content="~~outdated~~"
      />,
    );
    expect(container.querySelector("del")).toHaveTextContent("outdated");
  });

  it("renders GFM tables with styled headers and cells", () => {
    const tableMd = "| Die | Effect |\n| --- | --- |\n| Triumph | Bonus |";
    render(
      <MarkdownReader
        markUnresolved={false}
        renderReference={none}
        content={tableMd}
      />,
    );
    expect(screen.getByRole("table")).toHaveClass("border-collapse");
    expect(screen.getByRole("columnheader", { name: "Die" })).toHaveClass(
      "text-left",
    );
    expect(screen.getByRole("cell", { name: "Bonus" })).toHaveClass("border-t");
  });

  it("renders https links with target _blank and rel noopener noreferrer", () => {
    render(
      <MarkdownReader
        markUnresolved={false}
        renderReference={none}
        content="[Reference](https://example.com/rules)"
      />,
    );
    const link = screen.getByRole("link", { name: "Reference" });
    expect(link).toHaveAttribute("href", "https://example.com/rules");
    expect(link).toHaveAttribute("target", "_blank");
    expect(link).toHaveAttribute("rel", "noopener noreferrer");
  });

  it("neutralizes javascript: URLs without rendering an anchor element", () => {
    const { container } = render(
      <MarkdownReader
        markUnresolved={false}
        renderReference={none}
        content="[Click me](javascript:alert(1))"
      />,
    );
    expect(screen.queryByRole("link")).toBeNull();
    expect(container.querySelector("a")).toBeNull();
    expect(screen.getByText("Click me")).toBeInTheDocument();
  });

  const renderRt = (content: string) =>
    render(
      <MarkdownReader
        markUnresolved={false}
        content={content}
        renderReference={(ref) => <span data-rt={ref.id}>{ref.display}</span>}
      />,
    ).container;

  const ref = (label: string) => `[[states:${label}|${label}]]`;

  it("renders References through renderReference, keeping code and HTML raw", () => {
    const c = renderRt(
      `Use **${ref("bold")}** and ${ref("par")} with \`[[states:code]]\`.\n\n\`\`\`\n[[states:pre]]\n\`\`\`\n\n<script>alert(1)</script><img src=x onerror=alert(1)>`,
    );
    expect(c.querySelector("p [data-rt='par']")).toHaveTextContent("par");
    expect(c.querySelector("strong [data-rt='bold']")).toHaveTextContent(
      "bold",
    );
    expect(c.querySelector("code")).toHaveTextContent("[[states:code]]");
    expect(c.querySelector("pre")).toHaveTextContent("[[states:pre]]");
    expect(c.querySelector("script")).toBeNull();
    expect(c.querySelector("img")).toBeNull();
  });

  it("finds References in headings, deletions and table cells with \\|", () => {
    const c = renderRt(
      "## [[states:h2]]\n\n~~[[states:del]]~~\n\n| Col |\n| --- |\n| [[states:cell\\|Cell]] |",
    );
    expect(c.querySelector("h2 [data-rt='h2']")).toBeInTheDocument();
    expect(c.querySelector("del [data-rt='del']")).toBeInTheDocument();
    expect(c.querySelector("td [data-rt='cell']")).toHaveTextContent("Cell");
  });

  const broken = "Is [[states:gone]] and [[states:lost|Lost 2]].";

  it("shows an unresolved Reference as its label or id, unmarked", () => {
    const { container } = render(
      <MarkdownReader
        markUnresolved={false}
        content={broken}
        renderReference={() => null}
      />,
    );
    expect(container).toHaveTextContent("Is gone and Lost 2.");
    expect(screen.queryByTitle("Introuvable")).toBeNull();
    expect(screen.queryByRole("button")).toBeNull();
  });

  it.each([
    ["fr", "Introuvable"],
    ["en", "Not found"],
  ] as const)("marks an unresolved Reference for previews in %s", (l, tip) => {
    render(
      <LanguageContext value={l}>
        <MarkdownReader
          content={broken}
          renderReference={(r) => (r.id === "gone" ? null : <b>{r.display}</b>)}
          markUnresolved
        />
      </LanguageContext>,
    );
    const mark = screen.getByTitle(tip);
    expect(mark).toHaveTextContent("gone");
    expect(mark).toHaveClass("underline", "decoration-wavy");
    expect(screen.getByText("Lost 2").closest("[title]")).toBeNull();
    expect(screen.queryByRole("button")).toBeNull();
  });
});
