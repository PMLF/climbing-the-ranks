import {
  currentScene,
  nextWeek,
  submitChoice,
  submitFullTime,
  submitKickOff,
  submitMoment,
  submitTraining,
} from "./game";
import { matchView } from "./matchplay";
import { emptyPoints, type CreationChoices, type Position } from "./player";
import type { Save } from "./state";

/** For tests only: careers played by a simple rule. */

export const startClub = "torrense-sc";

export function choices(position: Position = "ST"): CreationChoices {
  return {
    firstName: "Test",
    lastName: "Player",
    nationality: "Portugal",
    position,
    backgroundId: "academy",
    strengthId: "silky",
    flawId: "shy",
    points: { ...emptyPoints(), technique: 4, pace: 4, composure: 4 },
  };
}

type PickRisk = (week: number) => "safe" | "balanced" | "risky";
const balanced: PickRisk = () => "balanced";

/** Does the one thing a career is waiting for, picking options by a simple rule. */
export function step(save: Save, pickRisk = balanced): Save {
  const pick = <T extends { id: string; risk: string }>(options: T[] = []) =>
    (options.find((option) => option.risk === pickRisk(save.week)) ?? options[0])?.id ?? "";
  if (save.phase === "training") {
    return submitTraining(save, { focus: "technique", intensity: "balanced" });
  }
  if (save.phase === "scene") return submitChoice(save, pick(currentScene(save)?.event.options));
  if (save.phase === "result") return nextWeek(save);
  const view = matchView(save);
  if (!view?.state.kickedOff) return submitKickOff(save);
  return view.moment ? submitMoment(save, pick(view.moment.moment.options)) : submitFullTime(save);
}

/** Plays a whole season. */
export function playSeason(save: Save, pickRisk = balanced): Save {
  let current = save;
  for (let guard = 0; current.phase !== "done" && guard < 900; guard++) {
    current = step(current, pickRisk);
  }
  return current;
}
