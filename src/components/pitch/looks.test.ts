import { describe, expect, it } from "vitest";
import { difference, kitsFor } from "@/game/clubs/kits";
import { CLUBS } from "@/game/world";
import { castFor, SCENERY } from "./looks";

describe("the clothes in a match", () => {
  it("never leave the keeper looking like the shooter, the grass or the dark stand", () => {
    // Every shirt colour there is, against every other.
    const seen = new Map(
      CLUBS.flatMap((club) => [club.home, club.away].map((k) => [k.primary, k])),
    );
    const kits = [...seen.values()];
    for (const own of kits) {
      for (const theirs of kits) {
        const other = { home: theirs, away: theirs };
        const worn = kitsFor({ home: own }, other);
        const { player, keeper, forward, goalie } = castFor(worn.home, worn.away, 9, 3);
        expect(player.shirt).toBe(own.primary);
        expect(player.pattern).toBe(own.pattern);
        expect(difference(goalie.shirt, forward.shirt)).toBeGreaterThan(110);
        expect(difference(forward.shirt, player.shirt)).toBeGreaterThan(110);
        for (const behind of [player.shirt, SCENERY.grass[1], SCENERY.stand]) {
          expect(difference(keeper.shirt, behind), own.primary).toBeGreaterThan(110);
        }
      }
    }
  });
});
