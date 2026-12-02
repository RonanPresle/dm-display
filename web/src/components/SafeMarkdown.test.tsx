import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { SafeMarkdown } from "./SafeMarkdown";

describe("SafeMarkdown", () => {
  it("escapes raw HTML tags as literal text without creating script or img elements", () => {
    const html =
      '<script>alert(1)</script>\n\n<img src="x" onerror="alert(1)" />';
    const { container } = render(<SafeMarkdown content={html} />);
    expect(container.querySelector("script")).toBeNull();
    expect(container.querySelector("img")).toBeNull();
    expect(container).toHaveTextContent("<script>alert(1)</script>");
    expect(container).toHaveTextContent('<img src="x" onerror="alert(1)" />');
  });

  it("renders paragraphs with styled bold and italic emphasis", () => {
    const md = "First **bold** and *italic*.\n\nSecond paragraph.";
    const { container } = render(<SafeMarkdown content={md} />);
    const paragraphs = container.querySelectorAll("p");
    expect(paragraphs).toHaveLength(2);
    expect(paragraphs[0]).toHaveClass("leading-relaxed");
    expect(container.querySelector("strong")).toHaveTextContent("bold");
    expect(container.querySelector("strong")).toHaveClass("text-slate-100");
    expect(container.querySelector("em")).toHaveTextContent("italic");
    expect(container.querySelector("em")).toHaveClass("italic");
  });

  it("applies optional className to the root container", () => {
    const { container } = render(
      <SafeMarkdown content="Hello" className="text-xs custom-class" />,
    );
    expect(container.firstElementChild).toHaveClass("text-xs", "custom-class");
  });

  it("renders unordered and ordered lists with list markers", () => {
    const md = "- Alpha\n- Beta\n\n1. First\n2. Second";
    const { container } = render(<SafeMarkdown content={md} />);
    expect(container.querySelector("ul")).toHaveClass("list-disc");
    expect(container.querySelector("ol")).toHaveClass("list-decimal");
    const items = [...container.querySelectorAll("li")].map(
      (el) => el.textContent,
    );
    expect(items).toEqual(["Alpha", "Beta", "First", "Second"]);
  });

  it("renders headings with dark-theme typography", () => {
    render(<SafeMarkdown content={"# Title\n\n## Section\n\n### Detail"} />);
    expect(
      screen.getByRole("heading", { level: 1, name: "Title" }),
    ).toHaveClass("font-semibold", "text-slate-100");
    expect(
      screen.getByRole("heading", { level: 2, name: "Section" }),
    ).toHaveClass("font-semibold", "text-slate-100");
    expect(
      screen.getByRole("heading", { level: 3, name: "Detail" }),
    ).toHaveClass("font-semibold", "text-slate-100");
  });

  it("renders inline code with monospace styling", () => {
    const { container } = render(<SafeMarkdown content="Roll `2d6 + 1`." />);
    const code = container.querySelector("code");
    expect(code).toHaveTextContent("2d6 + 1");
    expect(code).toHaveClass("font-mono");
  });

  it("renders blockquotes with left border styling", () => {
    const { container } = render(<SafeMarkdown content="> Optional rule." />);
    const quote = container.querySelector("blockquote");
    expect(quote).toHaveTextContent("Optional rule.");
    expect(quote).toHaveClass("border-l-2");
  });

  it("renders GFM strikethrough text", () => {
    const { container } = render(<SafeMarkdown content="~~outdated~~" />);
    expect(container.querySelector("del")).toHaveTextContent("outdated");
  });

  it("renders GFM tables with styled headers and cells", () => {
    const tableMd = "| Die | Effect |\n| --- | --- |\n| Triumph | Bonus |";
    render(<SafeMarkdown content={tableMd} />);
    expect(screen.getByRole("table")).toHaveClass("border-collapse");
    expect(screen.getByRole("columnheader", { name: "Die" })).toHaveClass(
      "text-left",
    );
    expect(screen.getByRole("cell", { name: "Bonus" })).toHaveClass("border-t");
  });

  it("renders https links with target _blank and rel noopener noreferrer", () => {
    render(<SafeMarkdown content="[Reference](https://example.com/rules)" />);
    const link = screen.getByRole("link", { name: "Reference" });
    expect(link).toHaveAttribute("href", "https://example.com/rules");
    expect(link).toHaveAttribute("target", "_blank");
    expect(link).toHaveAttribute("rel", "noopener noreferrer");
  });

  it("neutralizes javascript: URLs without rendering an anchor element", () => {
    const { container } = render(
      <SafeMarkdown content="[Click me](javascript:alert(1))" />,
    );
    expect(screen.queryByRole("link")).toBeNull();
    expect(container.querySelector("a")).toBeNull();
    expect(screen.getByText("Click me")).toBeInTheDocument();
  });

  it("applies renderText to paragraphs and emphasis while keeping code and HTML raw", () => {
    const md =
      "Use **bold** and *em* with `[[code]]`.\n\n```\n[[pre]]\n```\n\n<script>alert(1)</script><img src=x onerror=alert(1)>";
    const { container } = render(
      <SafeMarkdown
        content={md}
        renderText={(t) => <span data-rt="1">{t}</span>}
      />,
    );
    expect(container.querySelector("p [data-rt]")).toBeInTheDocument();
    expect(container.querySelector("strong [data-rt]")).toHaveTextContent(
      "bold",
    );
    expect(container.querySelector("em [data-rt]")).toHaveTextContent("em");
    expect(container.querySelector("code [data-rt]")).toBeNull();
    expect(container.querySelector("pre [data-rt]")).toBeNull();
    expect(container.querySelector("code")).toHaveTextContent("[[code]]");
    expect(container.querySelector("pre")).toHaveTextContent("[[pre]]");
    expect(container.querySelector("script")).toBeNull();
    expect(container.querySelector("img")).toBeNull();
  });

  it("applies renderText to headings, lists, blockquotes, and GFM tables", () => {
    const md =
      "# H1\n\n## H2\n\n### H3\n\n#### H4\n\n- Item\n\n> Quote\n\n| Col |\n| --- |\n| Cell |";
    const { container } = render(
      <SafeMarkdown
        content={md}
        renderText={(t) => <span data-rt="1">{t}</span>}
      />,
    );
    for (const [sel, text] of [
      ["h1 [data-rt]", "H1"],
      ["h2 [data-rt]", "H2"],
      ["h3 [data-rt]", "H3"],
      ["h4 [data-rt]", "H4"],
      ["li [data-rt]", "Item"],
      ["blockquote [data-rt]", "Quote"],
      ["th [data-rt]", "Col"],
      ["td [data-rt]", "Cell"],
    ] as const) {
      expect(container.querySelector(sel)).toHaveTextContent(text);
    }
  });
});
