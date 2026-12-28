import { isTransferWindow, SEASON_WEEKS, WINTER_WINDOW } from "./calendar";
import { getEvent } from "./events";
import { pushFeed } from "./feed";
import { mayGoOnLoan } from "./loans";
import { breakAfter } from "./national/camp";
import { createRng, hashSeed } from "./rng";
import type { Save } from "./state";
import { HINTS } from "./stories/hints";
import { buildCast, causeOf, eligibleEvents, renderText, sceneOf } from "./story";

/** A week can end with something left open. Whatever is, the next one answers. */

/** The week clubs in trouble change manager. */
export const MID_SEASON = 20;

/** How often a week with nothing to come gets something. */
const CHANCE = 0.2;

/** Whether nothing can come between this week and the scene that would answer it. */
function nextWeekIsSafe(save: Save): boolean {
  const next = save.week + 1;
  return (
    next <= SEASON_WEEKS &&
    // People leave in these weeks, and a goodbye comes before anything else.
    next !== MID_SEASON &&
    next !== WINTER_WINDOW.from &&
    !save.departures.some(({ week }) => week <= next) &&
    !save.national.camp &&
    !breakAfter(save) &&
    // Somebody who may be lent out might be at another club by then.
    !(isTransferWindow(next) && mayGoOnLoan(save))
  );
}

/** Ends the week with a sign of what comes in the next one, if anything does. */
export function leaveOpen(draft: Save): void {
  if (!nextWeekIsSafe(draft)) return;
  const week = draft.week + 1;
  const due = draft.scheduled
    .filter((entry) => entry.week <= week)
    .sort((a, b) => a.week - b.week)
    .map((entry) => sceneOf(draft, entry))
    .find((scene) => scene !== null);
  if (due) {
    pushFeed(draft, { type: "open", kind: "chapter", text: getEvent(due.eventId)!.title });
    return;
  }
  // In a career written by a model, new stories are the model's to begin.
  if (draft.story || draft.scheduled.length >= 50) return;
  const rng = createRng(hashSeed(draft.seed, "open", draft.season, draft.week));
  if (!rng.chance(CHANCE)) return;
  // A scene that comes back in a later season does so unannounced: the same hint twice is stale.
  const ready = eligibleEvents({ ...draft, week }).filter(
    ({ id }) => HINTS[id] && !draft.everSeen.includes(id),
  );
  if (ready.length === 0) return;
  const event = rng.pick(ready);
  const { kind, text } = HINTS[event.id]!;
  const cast = buildCast(draft, event);
  draft.scheduled.push({ eventId: event.id, week, cast, cause: causeOf(draft, event.id) });
  pushFeed(draft, { type: "open", kind, text: renderText(text, draft, cast) });
}
