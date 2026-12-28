import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, expect, it } from "vitest";
import { forgetTips, learnTip } from "@/game/tips";
import { Tip } from "./Tip";

beforeEach(() => forgetTips());

it("tells something once, until it is read", () => {
  const { rerender } = render(<Tip id="choices" />);
  expect(screen.getByRole("region", { name: "Tip" })).toHaveTextContent("More risk");
  fireEvent.click(screen.getByRole("button", { name: "Got it" }));
  expect(screen.queryByRole("region")).toBeNull();
  rerender(<Tip id="energy" />);
  expect(screen.getByRole("region")).toHaveTextContent("Tired legs");
});

it("says nothing about what is known already", () => {
  learnTip("training");
  render(<Tip id="training" />);
  expect(screen.queryByRole("region")).toBeNull();
});
