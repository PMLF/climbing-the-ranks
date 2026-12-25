import { GALA_WEEK, inviteToGala } from "./gala";
import { readyForCallUp } from "./national/fixture";
import { ATTRIBUTES } from "./player";
import { submitTraining } from "./game";
import { rankSeason, takeSteps } from "./ranking";
import { seasonFor } from "./seasonData";
import type { Save } from "./state";
import { CLUBS } from "./world";

/** For tests only: careers of a player who has just had the best season in the world. */

const biggest = [...CLUBS].sort((a, b) => b.rating - a.rating)[0]!;

export function seasonOver(seed = 1): Save {
  const save = readyForCallUp(seed, { clubId: biggest.id, position: "ST", week: 41 });
  for (const attribute of ATTRIBUTES) save.player.attributes[attribute] = 20;
  save.stats = { ...save.stats, appearances: 46, rated: 46, ratingTotal: 46 * 9, goals: 38 };
  save.national.caps = 12;
  save.phase = "done";
  takeSteps(save);
  rankSeason(save, seasonFor(save, 40));
  return save;
}

/** The week of the gala in the next season, with the scene on screen. */
export function onTheShortlist(): Save {
  const save = seasonOver();
  save.week = GALA_WEEK;
  save.phase = "training";
  inviteToGala(save);
  return submitTraining(save, { focus: "technique", intensity: "balanced" });
}
