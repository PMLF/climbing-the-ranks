import { describe, expect, it } from "vitest";
import { contactAt } from "./contact";

describe("the sound of the ball", () => {
  it("is a kick when it is struck, louder the harder", () => {
    const soft = contactAt([0, 0.1, 18], [0, 0, 0], [0, 0, -8])!;
    const hard = contactAt([0, 0.1, 18], [0, 0, 0], [0, 3, -28])!;
    expect([soft.sound, hard.sound]).toEqual(["kick", "kick"]);
    expect(hard.loud).toBeGreaterThan(soft.loud);
    expect(hard.loud).toBeLessThanOrEqual(1);
  });

  it("is the frame when it comes back off a post or the bar", () => {
    expect(contactAt([3.66, 1, 0.1], [2, 0, -25], [-3, 0, 9])?.sound).toBe("post");
    expect(contactAt([-1, 2.44, 0.1], [0, 1, -25], [0, -2, 9])?.sound).toBe("post");
    // The keeper pushes it away in the middle of the goal.
    expect(contactAt([1, 1, 0.3], [0, 0, -25], [6, 0, 9])?.sound).toBe("kick");
  });

  it("is nothing for a bounce, a slow roll or the net", () => {
    expect(contactAt([0, 0.1, 12], [0, -7, -12], [0, 4, -10])).toBeNull();
    expect(contactAt([0, 0.1, 12], [0, 0, -4], [0, 0, -3])).toBeNull();
    expect(contactAt([1, 1, -1.2], [0, 0, -25], [0, 0, 0])).toBeNull();
  });
});
