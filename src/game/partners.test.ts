import { describe, expect, it } from "vitest";
import { mustRetire, newGame, startNextSeason } from "./game";
import { choices, playSeason, startClub } from "./playthrough";

describe("partners", () => {
  const adult = (seed: number) => {
    const first = playSeason(newGame(choices(), startClub, seed));
    return startNextSeason(first, first.clubId);
  };

  it("never start before the player is 18", () => {
    const save = playSeason(newGame(choices(), startClub, 3), () => "risky");
    expect(Object.values(save.people).some((person) => person.role === "partner")).toBe(false);
  });

  it("can lead to marriage, and the wife takes the player's last name after her own", () => {
    let married = false;
    for (let seed = 1; seed <= 12 && !married; seed++) {
      let save = adult(seed);
      for (let year = 0; year < 12 && !married; year++) {
        save = playSeason(save, () => "balanced");
        const wife = Object.values(save.people).find((person) => person.bond === "married");
        if (wife) {
          married = true;
          expect(wife.name.endsWith(" Player")).toBe(true);
          expect(wife.name.split(" ").length).toBeGreaterThanOrEqual(3);
          expect(wife.age).toBeGreaterThanOrEqual(18);
        }
        if (mustRetire(save)) break;
        save = startNextSeason(save, save.clubId);
      }
    }
    expect(married).toBe(true);
  }, 180_000);
});
