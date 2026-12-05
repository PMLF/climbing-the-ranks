import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import HomePage from "./page";

describe("HomePage", () => {
  it("has one main landmark and one top-level heading", () => {
    render(<HomePage />);
    expect(screen.getByRole("main")).toBeInTheDocument();
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
  });

  it("points to the start-here guide", () => {
    render(<HomePage />);
    expect(screen.getByText("docs/START_HERE.md")).toBeInTheDocument();
  });
});
