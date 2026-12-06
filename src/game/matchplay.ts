import { rollCheck } from "./dice";
import { decideKnockout, type Fixture } from "./competitions";
import {
  MOMENT_RESULTS,
  POSITION_GROUP,
  getMoment,
  momentsFor,
  type Moment,
  type MomentOption,
  type MomentResult,
} from "./moments";
import { MATCH_ENERGY, attributeModifier, flawModifier } from "./player";
import { personKey } from "./people";
import { createRng, hashSeed } from "./rng";
import type { MatchReport, MatchState, Save } from "./state";
import { competitionName, roundName } from "./seasonData";
import { ensurePeople, formModifier, renderSegments, renderText, type Segment } from "./story";
import { getClub } from "./world";
import type { Season } from "./competitions";
import type { Selection } from "./match";

/**
 * Playing a match one decision at a time. The match has the score it would have had
 * anyway (from the simulation), plus a few key moments where the player chooses how
 * to play. What the player does changes the score, their rating and their numbers.
 */

const ENTER_AFTER = 2;
const LAST_MINUTE = 88;

export function matchScore(match: MatchState): { home: number; away: number } {
  // Only goals that have happened so far count while the match is running.
  let home = 0;
  let away = 0;
  for (const entry of match.timeline.slice(0, match.cursor)) {
    if (entry.kind === "goal") {
      if (entry.side === "home") home += 1;
      else away += 1;
    }
  }
  if (match.playerSide === "home") {
    home += match.addedFor;
    away += match.addedAgainst;
  } else {
    away += match.addedFor;
    home += match.addedAgainst;
  }
  return { home, away };
}

function momentMinutes(
  rng: ReturnType<typeof createRng>,
  selection: Selection,
  group: string,
): number[] {
  if (selection.involvement === "started") {
    const windows =
      group === "GK"
        ? [
            [10, 45],
            [55, LAST_MINUTE],
          ]
        : [
            [5, 30],
            [35, 60],
            [62, LAST_MINUTE],
          ];
    return windows.map(([from, to]) => rng.int(from as number, to as number));
  }
  const start = Math.min(selection.enterMinute + ENTER_AFTER, LAST_MINUTE);
  if (selection.enterMinute >= 65) return [rng.int(start, LAST_MINUTE)];
  const middle = Math.floor((start + LAST_MINUTE) / 2);
  return [rng.int(start, middle), rng.int(Math.min(middle + 1, LAST_MINUTE), LAST_MINUTE)];
}

/** Starts the interactive part of a match. Returns after reaching the first decision. */
export function beginMatch(
  draft: Save,
  fixture: Fixture,
  season: Season,
  selection: Extract<Selection, { involvement: "started" | "substitute" }>,
): MatchReport | null {
  const base = season.results[fixture.id];
  if (!base) throw new Error(`No simulated result for ${fixture.id}`);
  const rng = createRng(hashSeed(draft.seed, "timeline", fixture.id));
  const group = POSITION_GROUP[draft.player.position];
  const timeline: MatchState["timeline"] = [];
  for (let i = 0; i < base.home; i++) {
    timeline.push({ minute: rng.int(2, 90), kind: "goal", side: "home" });
  }
  for (let i = 0; i < base.away; i++) {
    timeline.push({ minute: rng.int(2, 90), kind: "goal", side: "away" });
  }
  if (selection.involvement === "substitute") {
    timeline.push({ minute: selection.enterMinute, kind: "enter" });
  }
  const pool = rng.shuffle(momentsFor(group));
  momentMinutes(rng, selection, group).forEach((minute, index) => {
    const moment = pool[index % pool.length];
    if (moment) timeline.push({ minute, kind: "moment", momentId: moment.id });
  });
  const order = { enter: 0, goal: 1, moment: 2 } as const;
  timeline.sort((a, b) => a.minute - b.minute || order[a.kind] - order[b.kind]);

  ensurePeople(draft, ["coach", "captain"]);
  draft.match = {
    fixtureId: fixture.id,
    competition: competitionName(season, fixture),
    round: roundName(season, fixture),
    homeId: fixture.home,
    awayId: fixture.away,
    playerSide: fixture.home === draft.clubId ? "home" : "away",
    involvement: selection.involvement,
    enterMinute: selection.enterMinute,
    knockout:
      fixture.competition.startsWith("cup-") || fixture.competition.startsWith("continental-"),
    base: { home: base.home, away: base.away },
    timeline,
    cursor: 0,
    addedFor: 0,
    addedAgainst: 0,
    goals: 0,
    assists: 0,
    ratingDelta: 0,
    log: [],
  };
  draft.phase = "match";
  if (selection.involvement === "started") {
    draft.match.log.push({ minute: 0, text: "Kick-off. You start.", tone: "neutral" });
  }
  return advanceMatch(draft);
}

/** Plays on through goals and other events until the next decision or the final whistle. */
function advanceMatch(draft: Save): MatchReport | null {
  const match = draft.match;
  if (!match) return null;
  const scoring = match.playerSide;
  while (match.cursor < match.timeline.length) {
    const entry = match.timeline[match.cursor];
    if (!entry || entry.kind === "moment") return null;
    if (entry.kind === "goal") {
      const clubId = entry.side === "home" ? match.homeId : match.awayId;
      match.log.push({
        minute: entry.minute,
        text: `${getClub(clubId).name} score.`,
        tone: entry.side === scoring ? "goal" : "concede",
      });
    } else {
      match.log.push({
        minute: entry.minute,
        text: "You come on from the bench.",
        tone: "neutral",
      });
    }
    match.cursor += 1;
  }
  return finishMatch(draft);
}

function castKeys(save: Save): Partial<Record<"coach" | "captain", string>> {
  return {
    coach: personKey("coach", save.clubId),
    captain: personKey("captain", save.clubId),
  };
}

export interface MatchView {
  state: MatchState;
  score: { home: number; away: number };
  moment: { moment: Moment; segments: Segment[] } | null;
}

/** What the screen needs to show the match in progress. */
export function matchView(save: Save): MatchView | null {
  const state = save.match;
  if (!state) return null;
  const entry = state.timeline[state.cursor];
  const moment = entry?.kind === "moment" && entry.momentId ? getMoment(entry.momentId) : undefined;
  const opponentId = state.playerSide === "home" ? state.awayId : state.homeId;
  return {
    state,
    score: matchScore(state),
    moment: moment
      ? {
          moment,
          segments: renderSegments(
            moment.text,
            save,
            castKeys(save),
            [moment.id, state.fixtureId],
            {
              opponentId,
            },
          ),
        }
      : null,
  };
}

const RESULT_NOTES: Record<MomentResult, string> = {
  goal: "You scored",
  assist: "You set up a goal",
  keep: "Possession kept",
  lost: "Possession lost",
  clear: "Danger cleared",
  concede: "They scored",
};

const RESULT_TONE: Record<MomentResult, "goal" | "good" | "bad" | "neutral" | "concede"> = {
  goal: "goal",
  assist: "goal",
  keep: "neutral",
  lost: "bad",
  clear: "good",
  concede: "concede",
};

/** The modifier added to a roll in a match: attribute, flaw, energy, form and morale. */
export function momentModifier(save: Save, option: MomentOption): number {
  return (
    attributeModifier(save.player.attributes[option.attribute]) +
    flawModifier(save.player, option.attribute) +
    formModifier(save)
  );
}

/**
 * Applies the player's choice for the current key moment. Returns the match report when
 * the choice was the last thing before the final whistle, otherwise null.
 */
export function playMoment(draft: Save, optionId: string): MatchReport | null {
  const match = draft.match;
  if (!match) return null;
  const entry = match.timeline[match.cursor];
  const moment = entry?.kind === "moment" && entry.momentId ? getMoment(entry.momentId) : undefined;
  const option = moment?.options.find((candidate) => candidate.id === optionId);
  if (!entry || !moment || !option) return null;

  const rng = createRng(hashSeed(draft.seed, "moment", match.fixtureId, match.cursor));
  const roll = rollCheck(rng, momentModifier(draft, option), option.risk);
  const outcome = MOMENT_RESULTS[moment.kind][option.risk][roll.tier];
  const opponentId = match.playerSide === "home" ? match.awayId : match.homeId;
  const text = renderText(option.texts[roll.tier], draft, castKeys(draft), [moment.id, option.id], {
    opponentId,
  });
  if (outcome.result === "goal") {
    match.addedFor += 1;
    match.goals += 1;
  } else if (outcome.result === "assist") {
    match.addedFor += 1;
    match.assists += 1;
  } else if (outcome.result === "concede") {
    match.addedAgainst += 1;
  }
  match.ratingDelta += outcome.rating;
  const sign = roll.modifier >= 0 ? "+" : "−";
  match.log.push({
    minute: entry.minute,
    text,
    detail: `d20 ${roll.die} ${sign} ${Math.abs(roll.modifier)} = ${roll.total} against ${roll.difficulty} · ${RESULT_NOTES[outcome.result]}`,
    tone: RESULT_TONE[outcome.result],
  });
  match.cursor += 1;
  return advanceMatch(draft);
}

/** Final whistle: the result replaces the simulation and the player's numbers are recorded. */
function finishMatch(draft: Save): MatchReport {
  const match = draft.match as MatchState;
  const home =
    match.base.home + (match.playerSide === "home" ? match.addedFor : match.addedAgainst);
  const away =
    match.base.away + (match.playerSide === "away" ? match.addedFor : match.addedAgainst);
  const fixture: Fixture = {
    id: match.fixtureId,
    competition: "",
    week: draft.week,
    round: 0,
    home: match.homeId,
    away: match.awayId,
  };
  const result = match.knockout
    ? decideKnockout(draft.seed, fixture, { home, away })
    : { home, away };
  draft.overrides[match.fixtureId] = result;

  const goalsFor = match.playerSide === "home" ? home : away;
  const goalsAgainst = match.playerSide === "home" ? away : home;
  const minutes = match.involvement === "started" ? 90 : 90 - match.enterMinute;
  const energy = draft.player.energy;
  let rating =
    6 +
    match.ratingDelta +
    Math.max(-3, Math.min(3, goalsFor - goalsAgainst)) * 0.25 +
    (energy < 40 ? -0.3 : 0) +
    (energy >= 85 ? 0.2 : 0);
  rating = Math.round(Math.max(3, Math.min(10, rating)) * 10) / 10;

  const stats = draft.stats;
  stats.appearances += 1;
  if (match.involvement === "started") stats.starts += 1;
  stats.goals += match.goals;
  stats.assists += match.assists;
  stats.minutes += minutes;
  stats.ratingTotal += rating;
  stats.rated += 1;
  draft.recentRatings = [...draft.recentRatings, rating].slice(-5);
  const average =
    draft.recentRatings.reduce((sum, value) => sum + value, 0) / draft.recentRatings.length;
  draft.player.form = Math.max(-5, Math.min(5, Math.round((average - 6.3) * 2)));
  const resultMood = goalsFor > goalsAgainst ? 3 : goalsFor < goalsAgainst ? -3 : 0;
  draft.player.morale = Math.max(0, Math.min(100, draft.player.morale + resultMood));
  draft.player.energy = Math.max(0, energy - MATCH_ENERGY[match.involvement]);

  const penalties = result.penalties
    ? ` (${result.penalties.home}–${result.penalties.away} on penalties)`
    : "";
  const report: MatchReport = {
    competition: match.competition,
    round: match.round,
    home: getClub(match.homeId).name,
    away: getClub(match.awayId).name,
    homeId: match.homeId,
    awayId: match.awayId,
    score: `${home}–${away}${penalties}`,
    involvement: match.involvement,
    minutes,
    rating,
    goals: match.goals,
    assists: match.assists,
    highlights: match.log.slice(-20).map((entry) => `${entry.minute}' ${entry.text}`),
  };
  draft.match = null;
  return report;
}
