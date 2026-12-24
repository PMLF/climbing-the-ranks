import { describe, expect, it } from "vitest";
import { CLUBS } from "@/game/world";
import { castFor, difference, SCENERY } from "./looks";

describe("the clothes in a match", () => {
  it("never leave the keeper looking like the shooter, the grass or the dark stand", () => {
    for (const own of CLUBS) {
      for (const other of CLUBS) {
        const { player, keeper, forward, goalie } = castFor(own.colors, other.colors, 9, 3);
        expect(player.shirt).toBe(own.colors.primary);
        expect(difference(goalie.shirt, forward.shirt)).toBeGreaterThan(110);
        expect(difference(forward.shirt, player.shirt)).toBeGreaterThan(110);
        for (const behind of [player.shirt, SCENERY.grass[1], SCENERY.stand]) {
          expect(difference(keeper.shirt, behind), `${own.name} v ${other.name}`).toBeGreaterThan(
            110,
          );
        }
      }
    }
  });
});
