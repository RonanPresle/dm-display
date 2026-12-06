import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Card } from "./Card";

describe("Card", () => {
  it("renders a bordered, unfilled surface with every slot", () => {
    render(
      <Card kicker="Location" title="Old Mill" body="Ruined." meta="Eldoria" />,
    );
    const card = screen.getByRole("article");
    expect(card).toHaveClass("border", "border-divider", "bg-transparent");
    expect(screen.getByText("Location")).toHaveClass(
      "uppercase",
      "text-accent",
    );
    expect(
      screen.getByRole("heading", { level: 3, name: "Old Mill" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Ruined.")).toHaveClass("opacity-80");
    expect(screen.getByText("Eldoria")).toHaveClass("text-text/50");
  });

  it("omits slots that are not given", () => {
    render(<Card title="Only title" />);
    const card = screen.getByRole("article");
    expect(card.children).toHaveLength(1);
    expect(card).toHaveTextContent("Only title");
  });

  it.each(["light", "dark"])("renders under data-theme=%s", (theme) => {
    render(
      <div data-theme={theme}>
        <Card title="Themed" />
      </div>,
    );
    expect(screen.getByRole("article").closest("[data-theme]")).toHaveAttribute(
      "data-theme",
      theme,
    );
  });
});
