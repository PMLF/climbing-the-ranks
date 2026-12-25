import { BREAKS } from "../calendar";
import { newGame } from "../game";
import { ATTRIBUTES, emptyPoints, type Position } from "../player";
import type { Save } from "../state";
import { CLUBS } from "../world";

/** For tests only: careers at the point where a national squad is named. */

const best = CLUBS.filter((club) => club.country === "POR").sort((a, b) => b.rating - a.rating)[0]!;

/** A good player having a good season at a top club, after the week given. */
export function readyForCallUp(
  seed = 5,
  {
    nationality = "Portugal",
    position = "CM" as Position,
    week = BREAKS.autumn as number,
    startYear = 2026,
    clubId = best.id,
  } = {},
): Save {
  const save = newGame(
    {
      firstName: "Rui",
      lastName: "Teste",
      nationality,
      position,
      backgroundId: "academy",
      strengthId: "silky",
      flawId: "shy",
      points: { ...emptyPoints(), vision: 5 },
    },
    clubId,
    seed,
  );
  for (const attribute of ATTRIBUTES) save.player.attributes[attribute] = 16;
  save.player.energy = 90;
  save.preseason = null;
  save.scene = null;
  save.startYear = startYear;
  save.week = week;
  save.phase = "result";
  save.stats = {
    appearances: week,
    starts: week,
    goals: 3,
    assists: 3,
    minutes: week * 90,
    leagueGoals: 0,
    ratingTotal: week * 7.6,
    rated: week,
  };
  return save;
}
