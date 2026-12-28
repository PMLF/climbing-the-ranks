import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { TimingSign } from "./TimingSign";

describe("the sign that says how well it was timed", () => {
  const seen = (off: number, good: boolean) => {
    const { container } = render(<TimingSign off={off} good={good} />);
    const x = Number(container.querySelector("circle")!.getAttribute("cx"));
    const zone = Number(container.querySelectorAll("rect")[1]!.getAttribute("width")) / 2;
    return { words: container.textContent, x, inside: Math.abs(x) <= zone };
  };

  it("puts the dot where the word says", () => {
    expect(seen(0.02, true)).toMatchObject({ words: "Spot on", inside: true });
    const [early, late, never] = [seen(-0.1, false), seen(0.1, false), seen(9, false)];
    expect(early).toMatchObject({ words: "Early", inside: false });
    expect(early.x).toBeLessThan(0);
    expect(late).toMatchObject({ words: "Late", inside: false });
    expect(late.x).toBeGreaterThan(0);
    expect(never.x).toBeLessThanOrEqual(44);
  });
});
