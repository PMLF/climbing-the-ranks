import { describe, expect, it } from "vitest";
import { REWARDS, resolveRoll, tierOdds, type Risk, type Tier } from "./dice";

const tiers: Tier[] = ["disaster", "setback", "success", "triumph"];

describe("dice", () => {
  it("makes safe choices succeed more often than risky ones", () => {
    for (const modifier of [-2, 0, 2, 4]) {
      const win = (risk: Risk) => {
        const odds = tierOdds(modifier, risk);
        return odds.success + odds.triumph;
      };
      expect(win("safe")).toBeGreaterThan(win("balanced"));
      expect(win("balanced")).toBeGreaterThan(win("risky"));
    }
  });

  it("makes the odds add up to one", () => {
    const odds = tierOdds(1, "balanced");
    expect(tiers.reduce((sum, tier) => sum + odds[tier], 0)).toBeCloseTo(1);
  });

  it("makes the risky choice the better bet only for a strong player (high risk, high reward)", () => {
    const expected = (risk: Risk, modifier: number) => {
      const odds = tierOdds(modifier, risk);
      return tiers.reduce((sum, tier) => {
        const reward = REWARDS[risk][tier];
        return sum + odds[tier] * (reward.reputation + reward.morale / 2 + reward.potential * 3);
      }, 0);
    };
    expect(expected("risky", 0)).toBeLessThan(expected("safe", 0));
    expect(expected("risky", 4)).toBeGreaterThan(expected("safe", 4));
    expect(expected("risky", 5)).toBeGreaterThan(expected("balanced", 5));
  });

  it("pays more for a risky triumph than for a safe one, and hurts more on a risky disaster", () => {
    expect(REWARDS.risky.triumph.reputation).toBeGreaterThan(REWARDS.safe.triumph.reputation);
    expect(REWARDS.risky.disaster.morale).toBeLessThan(REWARDS.safe.disaster.morale);
  });

  it("helps on a natural 20 and hurts on a natural 1", () => {
    expect(resolveRoll(20, -20, 17).tier).not.toBe("disaster");
    expect(resolveRoll(1, 20, 8).tier).not.toBe("triumph");
  });

  it("moves a natural 20 up one step and a natural 1 down one step", () => {
    expect(resolveRoll(20, -20, 16).tier).toBe("setback");
    expect(resolveRoll(1, 20, 8).tier).toBe("success");
    expect(resolveRoll(20, 10, 8).tier).toBe("triumph");
    expect(resolveRoll(1, -20, 16).tier).toBe("disaster");
  });

  it("gives four distinct results by margin", () => {
    expect(resolveRoll(10, 0, 8).tier).toBe("success");
    expect(resolveRoll(18, 2, 8).tier).toBe("triumph");
    expect(resolveRoll(7, 0, 12).tier).toBe("setback");
    expect(resolveRoll(3, 0, 17).tier).toBe("disaster");
  });
});
