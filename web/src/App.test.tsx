import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { App } from "./App";

describe("App", () => {
  it("renders the DM Display heading", () => {
    render(<App />);

    expect(
      screen.getByRole("heading", { name: "DM Display" }),
    ).toBeInTheDocument();
  });

  it("applies dark DM-table Tailwind classes to the main container", () => {
    render(<App />);

    expect(screen.getByRole("main")).toHaveClass(
      "min-h-screen",
      "bg-slate-950",
      "text-slate-100",
    );
  });
});
