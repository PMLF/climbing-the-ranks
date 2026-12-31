import { describe, expect, it } from "vitest";
import { careerClubs, careerTotals, matchHeadline, played, prizeCounts } from "./sharing";
import type { MatchReport, Save } from "./state";

const match = (of: Partial<MatchReport>): MatchReport => ({
  competition: "Portuguese Cup",
  round: "Third round",
  home: "A",
  away: "B",
  score: "2–1",
  involvement: "started",
  minutes: 90,
  rating: 7,
  goals: 0,
  assists: 0,
  homeId: "a",
  awayId: "b",
  events: [],
  ...of,
});

describe("what a picture says of a match", () => {
  it.each([
    [{ goals: 3, round: "Final" }, "Won", "Hat-trick in the final"],
    [{ goals: 3 }, "Lost", "Hat-trick"],
    [{ goals: 2 }, "Drew", "Two goals"],
    [{ goals: 6 }, "Won", "6 goals"],
    [{ goals: 1, score: "1–0", round: "Final" }, "Won", "Winners"],
    [{ goals: 1, score: "1–0" }, "Won", "The only goal"],
    [{ goals: 1, score: "0–1" }, "Won", "The only goal"],
    [{ goals: 1, score: "10–1" }, "Won", "On the scoresheet"],
    [{ goals: 1 }, "Won", "On the scoresheet"],
    [{ assists: 2 }, "Won", "2 assists"],
    [{ assists: 1 }, "Won", "An assist"],
    [{ rating: 9.1 }, "Drew", "Outstanding"],
    [{}, "Lost", "Lost"],
    [{ rating: null }, null, "Full time"],
  ] as const)("%o, %s: %s", (of, verdict, says) => {
    expect(matchHeadline(match(of), verdict)).toBe(says);
  });

  it("is only of a match he played in", () => {
    expect(played(match({}))).toBe(true);
    expect(played(match({ minutes: 0, involvement: "unused" }))).toBe(false);
  });
});

const year = (clubId: string, appearances: number, goals: number) =>
  ({ clubId, appearances, goals, assists: 1 }) as Save["history"][number];

it("puts every spell at a club together, in the order he got to them", () => {
  const history = [year("a", 10, 1), year("b", 20, 2), year("a", 30, 3)];
  expect(careerClubs({ history })).toEqual([
    { clubId: "a", appearances: 40, goals: 4 },
    { clubId: "b", appearances: 20, goals: 2 },
  ]);
  expect(careerTotals({ history })).toEqual({ appearances: 60, goals: 6, assists: 3 });
});

it("counts what was won, the biggest first", () => {
  const won = (name: string, kind: "team" | "individual") => ({ season: "2026/27", name, kind });
  expect(
    prizeCounts([
      won("Player of the month", "individual"),
      won("Portuguese Cup winners", "team"),
      won("Player of the month", "individual"),
      won("Portuguese First Division champions", "team"),
    ]),
  ).toEqual([
    { prize: "trophy", count: 2 },
    { prize: "star", count: 2 },
  ]);
});
