import { describe, expect, it } from "vitest";
import { challengeLink, readChallenge, scoreOf } from "./challenge";
import { newGame } from "./game";
import { choices, playSeason, startClub } from "./playthrough";
import { parseSave } from "./state";
import { ABROAD_CLUBS } from "./world";

const career = playSeason(newGame(choices("ST"), startClub, 4_000_000_000));

describe("a challenge", () => {
  it("is read from its link as it was sent", () => {
    const score = scoreOf(career);
    expect(score.seasons).toBe(1);
    expect(readChallenge(challengeLink(career))).toEqual({
      seed: 4_000_000_000,
      clubId: startClub,
      position: "ST",
      score,
    });
  });

  it("starts the same career for the friend, with what there is to beat", () => {
    const { seed, clubId, position, score } = readChallenge(challengeLink(career))!;
    const [mine, his] = [undefined, score].map((challenge) =>
      newGame(choices(position), clubId, seed, { challenge }),
    );
    expect(his).toEqual({ ...mine, challenge: score });
    expect(parseSave(JSON.parse(JSON.stringify(his)))).toEqual(his);
  });

  const abroad = ABROAD_CLUBS[0]!.id;
  it.each([
    "",
    "#",
    "#main",
    `#challenge=5.${startClub}.ST.1.1.1`,
    `#challenge=5.${startClub}.ST.1.1.1.70.8`,
    `#challenge=5.nowhere.ST.1.1.1.70`,
    `#challenge=5.${abroad}.ST.1.1.1.70`,
    `#challenge=5.${startClub}.coach.1.1.1.70`,
    `#challenge=4294967296.${startClub}.ST.1.1.1.70`,
    `#challenge=-5.${startClub}.ST.1.1.1.70`,
    `#challenge=5.${startClub}.ST.61.1.1.70`,
    `#challenge=5.${startClub}.ST.1.1.1e9.70`,
    `#challenge=5.${startClub}.ST.1.1.<b>win</b>.70`,
    `#challenge=5.${startClub}.ST.1.1..70`,
  ])("is not read from anything else: %s", (hash) => {
    expect(readChallenge(hash)).toBeNull();
  });
});
