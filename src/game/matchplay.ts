import {
  playOpenOut,
  shotAfter,
  shotFrom,
  type Attack,
  type Decision,
  type Target,
  type OpenPlay,
  type Skill,
} from "./pitch/open";
import { openPlay } from "./pitch/generate";
import { RISK_LABELS, rollCheck } from "./dice";
import { settle, type Fixture } from "./competitions";
import {
  MOMENT_RESULTS,
  POSITION_GROUP,
  getMoment,
  momentsFor,
  setPiece,
  type Moment,
  type MomentOption,
  type MomentResult,
} from "./moments";
import { MATCH_ENERGY, attributeEdge, flawModifier, type Attribute } from "./player";
import { harderBy, marking, rivalOf } from "./opponent";
import { isMine, nextKick, stakes, tally, turnFor, winnerOf } from "./shootout";
import { afterMatch, chanceOf, SET_PIECES, shootOutStanding, standingIn } from "./takers";
import { halfTime } from "./dialogue";
import { nowHeard, wasHeard } from "./heard";
import { facedPeer, isPeerGoal, noteDuel } from "./peer";
import { PEER_GOALS, tellCard, tellGoal, type Told } from "./commentary";
import { holderKey } from "./staff";
import { isCaptain, whoIs } from "./captaincy";
import { describeAim, FIRST_AIM, riskOf, type Aim, type Chance } from "./pitch/aim";
import type { Flight } from "./pitch/ball";
import { createRng, hashSeed } from "./rng";
import { decideTackle, duelOf, type Duel, type Tackle } from "./pitch/tackle";
import type { Header } from "./pitch/header";
import { decideAerial, type Aerial, type HighBall } from "./pitch/aerial";
import {
  cornerOf,
  cornerProspect,
  takeCorner,
  type Corner,
  type CornerPlay,
  type CornerSkill,
} from "./pitch/corner";
import { decideStop, type Stop, type Stopped } from "./pitch/stop";
import { meet, wayOfMeeting, type Meeting } from "./pitch/meeting";
import { layItOff, shotIn, type LaidOff, type LayOff } from "./pitch/layoff";
import { takeChance, type Followed, type Tried } from "./pitch/rebound";
import type { Spot } from "./pitch/spot";
import { decideDive, faceShot, type Dive, type Faced, type KeeperPlay } from "./pitch/dive";
import {
  OPEN_OUTCOME,
  openRating,
  skillFor,
  blurFor,
  chanceFor,
  freeKickSpot,
  AERIAL_OUTCOME,
  CORNER_OUTCOME,
  cornerSkill,
  STOP_OUTCOME,
  STOP_TEXTS,
  stopAt,
  aerialAt,
  finishAt,
  headerAt,
  KEEPER_OUTCOME,
  staked,
  BLOCKED,
  LAY_OFF_OUTCOME,
  layOffAt,
  mateTexts,
  tellFinish,
  saveOutcome,
  shotOutcome,
  TACKLE_OUTCOME,
  tackleWindow,
  tellHeader,
  tellSave,
  tellShot,
  withOthers,
  inACrowd,
  withRebound,
  type Outcome,
} from "./shots";
import {
  approachAt,
  effortSpent,
  happens,
  legsAt,
  legsModifier,
  MOST_DRINKS,
  type Approach,
} from "./approach";
import { drinkPrice } from "./contracts";
import { getTeam, isNation, nationOf } from "./national/nations";
import { settleNational } from "./national/save";
import type { MatchReport, MatchState, Save, ShootOut } from "./state";
import { competitionName, seasonFor, setupOf, diceSeed } from "./seasonData";
import { ensurePeople, formModifier, renderSegments, renderText, type Segment } from "./story";
import { areaOf } from "./discipline";
import { afterNinety, type MatchResult, type Score, type Season } from "./competitions";
import type { Selection } from "./match";
import { clubIn, leagueIdOf } from "./world";

/**
 * Playing a match one decision at a time. The match has the score it would have had
 * anyway (from the simulation), plus a few key moments where the player chooses how
 * to play. What the player does changes the score, their rating and their numbers.
 */

const ENTER_AFTER = 2;
const LAST_MINUTE = 88;

/** The minute a match ends in, as far as anybody knows. */
export const lastMinute = (match: MatchState): number => (match.extra ? 120 : 90);

/** Whether a match is between countries rather than clubs. */
export const isInternational = (match: { homeId: string } | null): boolean =>
  match !== null && isNation(match.homeId);

export function matchScore(match: MatchState): { home: number; away: number } {
  // Only goals that have happened so far count while the match is running.
  let home = 0;
  let away = 0;
  for (const entry of match.timeline.slice(0, match.cursor)) {
    if (entry.kind === "goal" && !entry.off) {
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
    const minutes = windows.map(([from, to]) => rng.int(from as number, to as number));
    // Two chances a match, and sometimes a third.
    if (minutes.length > 2 && rng.chance(0.6)) minutes.splice(rng.int(0, 2), 1);
    return minutes;
  }
  const start = Math.min(selection.enterMinute + ENTER_AFTER, LAST_MINUTE);
  if (selection.enterMinute >= 65) return [rng.int(start, LAST_MINUTE)];
  const middle = Math.floor((start + LAST_MINUTE) / 2);
  return [rng.int(start, middle), rng.int(Math.min(middle + 1, LAST_MINUTE), LAST_MINUTE)];
}

/** A minute for a goal, with time to restart after whatever else happens in these minutes. */
function goalMinute(
  rng: ReturnType<typeof createRng>,
  taken: readonly number[],
  [from, to]: readonly [number, number] = [2, 90],
): number {
  const every = Array.from({ length: to - from + 1 }, (_, index) => index + from);
  const free = every.filter((minute) => taken.every((other) => Math.abs(other - minute) > 1));
  return rng.pick(free.length > 0 ? free : every);
}

const HALVES = [
  [3, 44],
  [47, 89],
] as const;

/** A minute with nothing else around it, or null if there is none. */
function freeMinute(
  rng: ReturnType<typeof createRng>,
  timeline: MatchState["timeline"],
  [from, to]: readonly [number, number],
): number | null {
  const busy = timeline.filter(({ kind }) => kind === "moment" || kind === "goal");
  const free = Array.from({ length: Math.max(0, to - from + 1) }, (_, i) => from + i).filter(
    (minute) => busy.every((other) => Math.abs(other.minute - minute) > 2),
  );
  return free.length > 0 ? rng.pick(free) : null;
}

/** The penalties and free kicks the player gets to take, by which of the moments they are. */
function setPiecesFor(
  save: Save,
  fixture: Fixture,
  { involvement }: Selection,
  count: number,
): Map<number, Moment> {
  const rng = createRng(hashSeed(diceSeed(save), "set-pieces", fixture.id));
  const taken = new Map<number, Moment>();
  for (const piece of SET_PIECES) {
    const standing = standingIn(save, piece, isNation(fixture.home));
    const comes = rng.chance(chanceOf(piece, standing, involvement === "started"));
    const at = rng.int(0, Math.max(0, count - 1));
    if (comes && at < count && !taken.has(at)) taken.set(at, setPiece(piece));
  }
  return taken;
}

/**
 * Sets up the week's match: the goals it would have had, and the player's key moments if
 * they play. Nothing happens until the player kicks off.
 */
export function prepareMatch(
  draft: Save,
  fixture: Fixture,
  season: Pick<Season, "results" | "names">,
  selection: Selection,
): void {
  const result = season.results[fixture.id];
  if (!result) throw new Error(`No simulated result for ${fixture.id}`);
  // Extra time is only played if ninety minutes with the player in them end level.
  const base = {
    home: result.home - (result.extra?.home ?? 0),
    away: result.away - (result.extra?.away ?? 0),
  };
  const rng = createRng(hashSeed(diceSeed(draft), "timeline", fixture.id));
  const group = POSITION_GROUP[draft.player.position];
  const playing = selection.involvement === "started" || selection.involvement === "substitute";
  const timeline: MatchState["timeline"] = [{ minute: 45, kind: "talk" }];
  if (selection.involvement === "substitute") {
    timeline.push({ minute: selection.enterMinute, kind: "enter" });
  }
  // A tired starter is more likely to be taken off. Goalkeepers stay on.
  let exitMinute: number | null = null;
  if (selection.involvement === "started" && group !== "GK") {
    if (rng.chance(draft.player.energy < 60 ? 0.45 : 0.15)) {
      exitMinute = rng.int(62, 82);
      timeline.push({ minute: exitMinute, kind: "exit" });
    }
  }
  if (playing) {
    const all = momentsFor(draft.player.position);
    // Whatever has come up least comes first, so that nothing returns before the rest has been seen.
    const { told } = draft;
    const turn = ({ id }: Moment) => told[id] ?? 0;
    const pool = rng.shuffle(all).sort((a, b) => turn(a) - turn(b));
    const minutes = momentMinutes(rng, selection, group).filter(
      (minute) => exitMinute === null || minute < exitMinute,
    );
    const taken = setPiecesFor(draft, fixture, selection, minutes.length);
    const others = pool.values();
    // Whoever starts has one that comes whatever happens, or it would not be his match.
    const sure = selection.involvement === "started" ? rng.int(0, minutes.length - 1) : -1;
    minutes.forEach((minute, index) => {
      const moment = taken.get(index) ?? others.next().value;
      if (!moment) return;
      const telling = told[moment.id] ?? 0;
      const luck = index === sure ? 1 : rng.next();
      timeline.push({ minute, kind: "moment", momentId: moment.id, telling, luck });
      told[moment.id] = telling + 1;
    });
    // What can come on top, for a player who goes looking for it.
    const start = selection.involvement === "started" ? 8 : selection.enterMinute + ENTER_AFTER;
    const end = Math.min(exitMinute ?? LAST_MINUTE, LAST_MINUTE) - 1;
    const half = Math.floor((start + end) / 2);
    for (const span of [
      [start, half],
      [half + 1, end],
    ] as const) {
      const moment = others.next().value;
      const minute = freeMinute(rng, timeline, span);
      if (!moment || minute === null) continue;
      const telling = told[moment.id] ?? 0;
      const luck = rng.next();
      timeline.push({ minute, kind: "moment", momentId: moment.id, telling, luck, extra: true });
    }
  }
  const taken = timeline.filter(({ kind }) => kind === "moment").map(({ minute }) => minute);
  for (const side of ["home", "away"] as const) {
    for (let i = 0; i < base[side]; i++) {
      const minute = goalMinute(rng, taken);
      taken.push(minute);
      timeline.push({ minute, kind: "goal", side, luck: rng.next() });
    }
  }
  if (playing) {
    for (const side of ["home", "away"] as const) {
      for (const span of HALVES) {
        const minute = freeMinute(rng, timeline, span);
        if (minute === null) continue;
        timeline.push({ minute, kind: "goal", side, luck: rng.next(), extra: true });
      }
    }
  }
  // Yellow and red cards for both sides.
  for (const side of ["home", "away"] as const) {
    for (let i = Math.min(3, rng.poisson(1.1)); i > 0; i--) {
      timeline.push({ minute: rng.int(8, 90), kind: "card", side, card: "yellow" });
    }
    if (rng.chance(0.05))
      timeline.push({ minute: rng.int(30, 90), kind: "card", side, card: "red" });
  }
  const order = { talk: 0, enter: 1, goal: 2, card: 3, exit: 4, moment: 5 } as const;
  timeline.sort((a, b) => a.minute - b.minute || order[a.kind] - order[b.kind]);

  const forCountry = isNation(fixture.home);
  const own = forCountry ? nationOf(draft.player.nationality).id : draft.clubId;
  ensurePeople(draft, forCountry ? ["selector", "skipper"] : ["coach", "captain", "rival"]);
  draft.match = {
    fixtureId: fixture.id,
    competition: competitionName(season, fixture),
    round: fixture.roundName,
    homeId: fixture.home,
    awayId: fixture.away,
    playerSide: fixture.home === own ? "home" : "away",
    involvement: selection.involvement,
    kickedOff: false,
    enterMinute: selection.enterMinute,
    exitMinute,
    base: { home: base.home, away: base.away },
    timeline,
    cursor: 0,
    ways: [],
    drinks: [],
    addedFor: 0,
    addedAgainst: 0,
    goals: 0,
    assists: 0,
    ratingDelta: 0,
    booked: false,
    area: areaOf(fixture),
    log: [],
  };
  draft.phase = "match";
}

/** Blows the whistle: the match runs to the first decision, or to the end. */
export function kickOff(draft: Save): void {
  const match = draft.match;
  if (!match || match.kickedOff) return;
  match.kickedOff = true;
  const status = {
    started: "You start.",
    substitute: "You are on the bench.",
    unused: "You watch from the bench.",
    "left-out": "You watch from the stand.",
    injured: "You watch from the stand, injured.",
    suspended: "You watch from the stand, suspended.",
  }[match.involvement];
  const leads = match.involvement === "started" && !isInternational(match) && isCaptain(draft);
  const text = leads ? "Kick-off. You lead them out." : `Kick-off. ${status}`;
  match.log.push({ minute: 0, text, tone: "neutral" });
  advanceMatch(draft);
}

/** Plays on through goals and other events until the next decision or the last minute. */
function advanceMatch(draft: Save): void {
  const match = draft.match;
  if (!match) return;
  while (match.cursor < match.timeline.length) {
    const entry = match.timeline[match.cursor];
    if (!entry) return;
    if (!comesUp(draft, match, entry)) {
      entry.off = true;
      // It never came to it, so it is still to be told.
      if (entry.kind === "moment" && !entry.extra) untell(draft, entry.momentId!, entry.telling);
      match.cursor += 1;
      continue;
    }
    if (entry.kind === "moment") {
      // Only now is it known that it will be told.
      if (entry.extra) draft.told[entry.momentId!] = (entry.telling ?? 0) + 1;
      return;
    }
    const rng = createRng(hashSeed(diceSeed(draft), "commentary", match.fixtureId, match.cursor));
    const told: Told = {
      minute: entry.minute,
      teams: [getTeam(match.homeId).name, getTeam(match.awayId).name],
      said: match.log.map(({ text }) => text),
    };
    if (entry.kind === "goal") {
      const { home, away } = matchScore(match);
      const before =
        entry.side === "home" ? { own: home, other: away } : { own: away, other: home };
      const clubId = entry.side === "home" ? match.homeId : match.awayId;
      match.log.push({
        minute: entry.minute,
        text:
          (entry.side !== match.playerSide && peerScores(draft, match, before.own)) ||
          tellGoal(getTeam(clubId).name, before, rng, told),
        icon: "goal",
        tone: entry.side === match.playerSide ? "goal" : "concede",
      });
    } else if (entry.kind === "card") {
      const clubId = entry.side === "home" ? match.homeId : match.awayId;
      const card = entry.card ?? "yellow";
      match.log.push({
        minute: entry.minute,
        text: tellCard(getTeam(clubId).name, card, rng, told),
        icon: card,
        tone: "neutral",
      });
    } else if (entry.kind === "enter") {
      match.log.push({
        minute: entry.minute,
        text: `You come on for ${rivalName(draft)?.replace(/,$/, "") ?? "a team-mate"}.`,
        icon: "sub-on",
        tone: "neutral",
      });
    } else if (entry.kind === "exit") {
      const replacement = rivalName(draft);
      match.log.push({
        minute: entry.minute,
        text: `You are substituted.${replacement ? ` ${replacement} comes on.` : ""}`,
        icon: "sub-off",
        tone: "neutral",
      });
    } else {
      halfTimeTalk(draft, entry.minute);
    }
    match.cursor += 1;
  }
  if (startExtraTime(draft, match)) return advanceMatch(draft);
  shootOutNext(draft);
}

const fixtureOf = ({ fixtureId, homeId, awayId }: MatchState) => ({
  id: fixtureId,
  home: homeId,
  away: awayId,
});

/** Added to a goal a goalkeeper lets in, if it is the career rival who scores it. */
function beatenByPeer(save: Save, match: MatchState): string {
  if (match.shootOut) return "";
  const { home, away } = matchScore(match);
  const person = facedPeer(save, fixtureOf(match));
  const goal = match.playerSide === "home" ? away : home;
  return person && isPeerGoal(save, match.fixtureId, person.clubId!, goal)
    ? ` It is ${person.name} who runs away with his arms out.`
    : "";
}

/** How a goal by the career rival is told, or null if it is not his. */
function peerScores(save: Save, match: MatchState, goal: number): string | null {
  const person = facedPeer(save, fixtureOf(match));
  if (!person || !isPeerGoal(save, match.fixtureId, person.clubId!, goal)) return null;
  const rng = createRng(hashSeed(diceSeed(save), "peer-goal", match.fixtureId, goal));
  return rng.pick(PEER_GOALS).replace("{name}", person.name);
}

const ZONES = { GK: "goal", DEF: "back", MID: "middle", ATT: "front" } as const;

/** Whether it happens, the way the player is playing. It takes being on the pitch to change it. */
function comesUp(save: Save, match: MatchState, entry: MatchState["timeline"][number]): boolean {
  if (!isOnPitch(match, entry.minute)) return !entry.extra;
  const legs = legsAt(match, save.player.energy, entry.minute);
  const group = POSITION_GROUP[save.player.position];
  const { home, away } = matchScore(match);
  return happens(
    entry,
    approachAt(match, entry.minute),
    legs,
    ZONES[group],
    match.playerSide,
    rivalOf(save),
    { lead: match.playerSide === "home" ? home - away : away - home, marked: marking(save) },
  );
}

/**
 * Changes how the player goes about it from this minute on. What had already been worked out
 * for the minutes to come is taken back first, and worked out again.
 */
export function changeApproach(draft: Save, minute: number, to: Approach): boolean {
  const match = draft.match;
  if (!match?.kickedOff || !Number.isInteger(minute)) return false;
  const { timeline, log } = match;
  // Never back past the last decision or the last change.
  const settledBy = log.reduce((at, line) => (line.detail ? Math.max(at, line.minute) : at), 0);
  const from = Math.max(minute, settledBy, match.ways.at(-1)?.from ?? 0, ...match.drinks);
  const next = timeline[match.cursor];
  const over = next ? next.minute : lastMinute(match);
  if (from >= over || !isOnPitch(match, from)) return false;

  rewind(draft, match, from);
  match.ways = [...match.ways.filter((way) => way.from < from), { from, ...to }];
  advanceMatch(draft);
  return true;
}

/** Why there is no drink to be had now, or null if there is. */
export function noDrink(save: Save, minute: number): "enough" | "fresh" | "money" | null {
  const { match, player } = save;
  if (!match || match.drinks.length >= MOST_DRINKS) return "enough";
  if (legsAt(match, player.energy, minute) >= 98) return "fresh";
  return save.savings < drinkPrice(save, match.drinks.length) ? "money" : null;
}

/** Pays for an energy drink and has it: before the match, or at this minute of it. */
export function haveDrink(draft: Save, minute: number): boolean {
  const { match } = draft;
  if (!match || !Number.isInteger(minute) || noDrink(draft, minute)) return false;
  if (!match.kickedOff && match.involvement !== "started" && match.involvement !== "substitute") {
    return false;
  }
  const at = match.kickedOff ? Math.max(minute, match.ways.at(-1)?.from ?? 0, ...match.drinks) : 0;
  let again = false;
  if (match.kickedOff) {
    const next = match.timeline[match.cursor];
    const over = next ? next.minute : lastMinute(match);
    if (at > over || !isOnPitch(match, at)) return false;
    if (at < over) {
      // What was worked out for tired legs is worked out again.
      const settledBy = match.log.reduce(
        (last, line) => (line.detail ? Math.max(last, line.minute) : last),
        0,
      );
      if (at < settledBy) return false;
      rewind(draft, match, at);
      again = true;
    } else if (!next) return false;
  }
  draft.savings -= drinkPrice(draft, match.drinks.length);
  match.drinks = [...match.drinks, at];
  if (again) advanceMatch(draft);
  return true;
}

/** It has not come up after all. */
function untell({ told }: Save, momentId: string, telling = 0): void {
  if (telling === 0) delete told[momentId];
  else told[momentId] = telling;
}

/** Takes back everything after this minute that has been worked out but not yet seen. */
function rewind(draft: Save, match: MatchState, minute: number): void {
  delete match.shootOut;
  // Extra time, and kicks from the spot, depend on what is still to happen.
  const later = ({ kind, momentId, minute: at }: MatchState["timeline"][number]) =>
    (at > 90 && minute < 90) ||
    (kind === "moment" && getMoment(momentId!)?.shootOut !== undefined) ||
    momentId === "their-kick";
  for (const { kind, momentId, telling } of match.timeline.filter(later)) {
    if (kind === "moment") untell(draft, momentId!, telling);
  }
  match.timeline = match.timeline.filter((entry) => !later(entry));
  if (minute < 90) {
    delete match.extra;
    delete match.atNinety;
  }
  const from = match.timeline.findIndex((entry) => entry.minute > minute);
  match.cursor = Math.min(match.cursor, from === -1 ? match.timeline.length : from);
  for (const entry of match.timeline.slice(match.cursor)) {
    if (entry.kind === "moment") {
      if (!entry.off && entry.extra) untell(draft, entry.momentId!, entry.telling);
      if (entry.off && !entry.extra) draft.told[entry.momentId!] = (entry.telling ?? 0) + 1;
    }
    delete entry.off;
  }
  match.log = match.log.filter((line) => line.minute <= minute);
}

/** Thirty more minutes for a level tie, in the competitions that play them. */
function startExtraTime(draft: Save, match: MatchState): boolean {
  if (match.extra) return false;
  const extra = settled(draft, match)?.extra;
  if (!extra) return false;
  const rng = createRng(hashSeed(diceSeed(draft), "extra-time", match.fixtureId));
  const minutes = [93, 119] as const;
  const more: MatchState["timeline"] = [];
  if (isOnPitch(match, 90) && rng.chance(0.75)) {
    // One more chance to decide it.
    const { told } = draft;
    const pool = rng.shuffle(momentsFor(draft.player.position));
    const { id } = pool.sort((a, b) => (told[a.id] ?? 0) - (told[b.id] ?? 0))[0]!;
    const telling = told[id] ?? 0;
    told[id] = telling + 1;
    more.push({ minute: rng.int(...minutes), kind: "moment", momentId: id, telling });
  }
  for (const side of ["home", "away"] as const) {
    for (let i = 0; i < extra[side]; i++) {
      const taken = more.map(({ minute }) => minute);
      more.push({ minute: goalMinute(rng, taken, minutes), kind: "goal", side });
    }
  }
  match.atNinety = matchTotal(match);
  match.extra = { home: extra.home, away: extra.away };
  match.timeline.push(...more.sort((a, b) => a.minute - b.minute));
  match.log.push({
    minute: 90,
    text: "Level after ninety minutes. There are thirty more to play.",
    tone: "neutral",
  });
  return true;
}

/** Minutes and entries that a match may hold; the save is checked against them. */
const MOST_ENTRIES = 40;

/** What half an hour more takes out of those who play it. */
const EXTRA_TIME_ENERGY = 8;

/**
 * After a cup tie that is still level, for a player who is on the pitch: goes on with the
 * shoot-out up to a kick that is the player's to take, or to save, or to the end of it.
 */
function shootOutNext(draft: Save): void {
  const match = draft.match;
  if (!match) return;
  const say = (text: string, tone: "neutral" | "good" | "bad" = "neutral") =>
    match.log.push({ minute: lastMinute(match), text, tone });
  match.shootOut ??= startShootOut(draft, match);
  const { shootOut } = match;
  if (!shootOut) return;
  if (shootOut.kicks.length === 0) say("Still level at the end. It goes to penalties.");
  while (!winnerOf(shootOut)) {
    if (isMine(shootOut, match.playerSide) && match.timeline.length < MOST_ENTRIES) {
      const momentId = shootOut.turn === null ? "their-kick" : "shoot-out";
      const telling = draft.told[momentId] ?? 0;
      draft.told[momentId] = telling + 1;
      match.timeline.push({ minute: lastMinute(match), kind: "moment", momentId, telling });
      return;
    }
    const kick = shootOut.kicks.length;
    const rng = createRng(hashSeed(diceSeed(draft), "shoot-out", match.fixtureId, kick));
    shootOut.kicks.push(nextKick(shootOut, shootOut.edge, rng));
  }
  const won = winnerOf(shootOut) === match.playerSide;
  const [ours, theirs] = ownFirst(match, tally(shootOut));
  say(`You ${won ? "win" : "lose"} the shoot-out ${ours}–${theirs}.`, won ? "good" : "bad");
}

const ownFirst = (match: MatchState, { home, away }: Score): [number, number] =>
  match.playerSide === "home" ? [home, away] : [away, home];

/** The shoot-out of a match that needs one and has the player in it, before the first kick. */
function startShootOut(draft: Save, match: MatchState): ShootOut | undefined {
  if (!isOnPitch(match, lastMinute(match)) || !settled(draft, match)?.penalties) return undefined;
  const international = isInternational(match);
  const rng = createRng(hashSeed(diceSeed(draft), "shoot-out", match.fixtureId));
  const rating = (id: string) =>
    international ? getTeam(id).rating : clubIn(draft.clubStates, id).rating;
  return {
    first: rng.pick(["home", "away"] as const),
    kicks: [],
    turn:
      draft.player.position === "GK" ? null : turnFor(shootOutStanding(draft, international), rng),
    edge: Math.max(-0.1, Math.min(0.1, (rating(match.homeId) - rating(match.awayId)) / 800)),
  };
}

/** The goals of ninety minutes, with everything the player has added since kick-off. */
const matchTotal = (match: MatchState): Score => {
  const { base, playerSide, addedFor, addedAgainst } = match;
  return {
    home: base.home + swayed(match, "home") + (playerSide === "home" ? addedFor : addedAgainst),
    away: base.away + swayed(match, "away") + (playerSide === "away" ? addedFor : addedAgainst),
  };
};

/** The goals one side has more, or fewer, because of how the player has been playing. */
const swayed = ({ timeline, cursor }: MatchState, side: "home" | "away"): number =>
  timeline.reduce((sum, { kind, side: whose, extra, off }, index) => {
    if (kind !== "goal" || whose !== side) return sum;
    if (extra) return index < cursor && !off ? sum + 1 : sum;
    return off ? sum - 1 : sum;
  }, 0);

/** The score of the match as it would stand if it ended now. */
function settled(save: Save, match: MatchState): MatchResult | null {
  const now = matchTotal(match);
  const { extra, atNinety } = match;
  // What the player added since the ninetieth minute belongs to extra time.
  const score = atNinety ?? now;
  const more = extra && {
    home: extra.home + now.home - score.home,
    away: extra.away + now.away - score.away,
  };
  const result = isInternational(match)
    ? settleNational(save, match.fixtureId, score, more)
    : settleClub(save, match.fixtureId, score, more);
  const winner = match.shootOut && winnerOf(match.shootOut);
  if (!result?.penalties || !match.shootOut || !winner) return result;
  return {
    ...result,
    penalties: tally(match.shootOut),
    winner: winner === "home" ? match.homeId : match.awayId,
  };
}

/** The player who shares the player's position, as named in substitutions. */
function rivalName(save: Save): string | null {
  if (isInternational(save.match)) return null;
  const rival = save.people[holderKey(save, "rival")];
  return rival ? `${rival.name}, ${whoIs(save, rival)},` : null;
}

/** How often a wild challenge is a red card and not a yellow one. */
const STRAIGHT_RED = 0.35;

/** A reckless challenge that goes badly costs a card; a red card ends the player's match. */
function booking(draft: Save, minute: number, risk: MomentOption["risk"]): void {
  const match = draft.match;
  if (!match) return;
  const straightRed = risk === "risky" && drawn(draft, match, "card").chance(STRAIGHT_RED);
  const sentOff = straightRed || match.booked;
  const reason = straightRed ? "" : " for a second booking";
  match.log.push({
    minute,
    text: sentOff ? `You are sent off${reason}.` : "You are booked.",
    icon: sentOff ? "red" : "yellow",
    tone: "bad",
  });
  match.booked = true;
  if (sentOff) match.sentOff = straightRed ? "straight" : "second";
  match.ratingDelta -= sentOff ? 1.5 : 0.3;
  if (!sentOff) return;
  match.exitMinute = minute;
  // Nothing else is asked of someone who has left the pitch.
  match.timeline = match.timeline.filter(
    (entry, index) => index < match.cursor || (entry.kind !== "moment" && entry.kind !== "exit"),
  );
}

/** Now and then what is said at half-time is worth telling. It depends on the score. */
function halfTimeTalk(draft: Save, minute: number): void {
  const match = draft.match;
  if (!match) return;
  const score = matchScore(match);
  const margin = match.playerSide === "home" ? score.home - score.away : score.away - score.home;
  const rng = createRng(hashSeed(diceSeed(draft), "half-time", match.fixtureId));
  if (!rng.chance(0.6)) return;
  const key = castKeys(draft)[rng.chance(0.5) ? "coach" : "captain"];
  const person = key ? draft.people[key] : undefined;
  if (!person) return;
  const text = halfTime(margin, rng, (line) => wasHeard(draft, line));
  if (!wasHeard(draft, text)) nowHeard(draft, text);
  match.log.push({
    minute,
    text: `at half-time: “${text}”`,
    speaker: person.key,
    tone: "neutral",
  });
}

/** In an international, the manager and captain are those of the country. */
function castKeys(save: Save): Partial<Record<"coach" | "captain", string>> {
  if (isInternational(save.match)) {
    return { coach: holderKey(save, "selector"), captain: holderKey(save, "skipper") };
  }
  return {
    coach: holderKey(save, "coach"),
    captain: holderKey(save, "captain"),
  };
}

export interface MatchView {
  state: MatchState;
  score: { home: number; away: number };
  moment: { moment: Moment; segments: Segment[] } | null;
}

/** How a moment begins: each way of telling it in turn, from a different one in every career. */
function openingOf(
  { id, openings, asSecond, takes, shootOut }: Moment,
  save: Save,
  telling = 0,
): string {
  const { seed, match } = save;
  if (shootOut && match?.shootOut) {
    const at = stakes(match.shootOut);
    if (at) return shootOut[at][telling % shootOut[at].length]!;
  }
  if (asSecond && takes && standingIn(save, takes, isInternational(match)) !== "first") {
    return asSecond[(hashSeed(seed, "opening", id) + telling) % asSecond.length]!;
  }
  return openings[(hashSeed(seed, "opening", id) + telling) % openings.length]!;
}

/** What the screen needs to show the match in progress. */
export function matchView(save: Save): MatchView | null {
  const state = save.match;
  if (!state) return null;
  const entry = state.kickedOff ? state.timeline[state.cursor] : undefined;
  const moment = entry?.kind === "moment" && entry.momentId ? getMoment(entry.momentId) : undefined;
  const opponentId = state.playerSide === "home" ? state.awayId : state.homeId;
  return {
    state,
    score: matchScore(state),
    moment: moment
      ? {
          moment,
          segments: renderSegments(openingOf(moment, save, entry?.telling), save, castKeys(save), {
            opponentId,
          }),
        }
      : null,
  };
}

const RESULT_NOTES: Record<MomentResult, string> = {
  goal: "You scored",
  assist: "You set up a goal",
  "team goal": "Your team scored",
  chance: "A big chance",
  keep: "Possession kept",
  lost: "Possession lost",
  clear: "Danger cleared",
  beaten: "You were beaten",
  concede: "They scored",
};

const RESULT_TONE: Record<MomentResult, "goal" | "good" | "bad" | "neutral" | "concede"> = {
  goal: "goal",
  assist: "goal",
  "team goal": "goal",
  chance: "good",
  keep: "neutral",
  lost: "bad",
  clear: "good",
  beaten: "bad",
  concede: "concede",
};

/** What the player brings to a decision in a match: attribute, flaw, energy, form and morale. */
export function momentModifier(save: Save, option: Pick<MomentOption, "attribute">): number {
  const { match } = save;
  const minute = match?.timeline[match.cursor]?.minute;
  const legs = match && minute ? legsAt(match, save.player.energy, minute) : 100;
  return (
    legsModifier(legs) +
    attributeEdge(save.player.attributes[option.attribute]) +
    flawModifier(save.player, option.attribute) +
    formModifier(save)
  );
}

/** The same for a roll, where only whole points count. */
export const matchModifier = (save: Save, option: Pick<MomentOption, "attribute">): number =>
  Math.floor(momentModifier(save, option));

/** The key moment being decided now and one of its choices, or null. */
function currentChoice(save: Save, optionId: string) {
  const match = save.match;
  if (!match?.kickedOff) return null;
  const entry = match.timeline[match.cursor];
  const moment = entry?.kind === "moment" && entry.momentId ? getMoment(entry.momentId) : undefined;
  const option = moment?.options.find((candidate) => candidate.id === optionId);
  return entry && moment && option ? { match, entry, moment, option } : null;
}

/** How much a kick in a shoot-out counts for the rating, next to one in the match. */
const SHOOT_OUT_SHARE = 0.4;

/** Adds what a decision led to: the score, the player's numbers and a line in the log. */
function record(
  match: MatchState,
  minute: number,
  { result, rating }: { result: MomentResult; rating: number },
  line: { text: string; detail: string },
): void {
  const { shootOut } = match;
  if (shootOut) {
    // These are not goals: they only count in the shoot-out.
    const scored = result === "goal" || result === "concede";
    shootOut.kicks.push(scored);
    const good = result === "goal" || result === "clear";
    match.ratingDelta += rating * SHOOT_OUT_SHARE;
    match.log.push({ minute, ...line, tone: good ? "good" : "bad" });
    match.cursor += 1;
    return;
  }
  if (result === "goal") {
    match.addedFor += 1;
    match.goals += 1;
  } else if (result === "assist") {
    match.addedFor += 1;
    match.assists += 1;
  } else if (result === "team goal") {
    match.addedFor += 1;
  } else if (result === "concede") {
    match.addedAgainst += 1;
  }
  match.timeline[match.cursor]!.scored = result === "goal";
  match.ratingDelta += rating;
  match.log.push({
    minute,
    ...line,
    icon: ["goal", "assist", "team goal", "concede"].includes(result) ? "goal" : undefined,
    tone: RESULT_TONE[result],
  });
  match.cursor += 1;
}

/** Records what came of a moment, with whatever a ball that came back led to. */
const recordAll = (match: MatchState, minute: number, all: Outcome) =>
  record(match, minute, all, all);

/** Applies the player's choice for the current key moment and plays on. */
export function playMoment(draft: Save, optionId: string): boolean {
  const choice = currentChoice(draft, optionId);
  if (!choice) return false;
  const { match, entry, moment, option } = choice;

  const rng = createRng(hashSeed(diceSeed(draft), "moment", match.fixtureId, match.cursor));
  const roll = rollCheck(rng, matchModifier(draft, option), option.risk, harderBy(rivalOf(draft)));
  const outcome = MOMENT_RESULTS[moment.kind][option.risk][roll.tier];
  const opponentId = match.playerSide === "home" ? match.awayId : match.homeId;
  const text = renderText(option.texts[roll.tier], draft, castKeys(draft), {
    opponentId,
  });
  const sign = roll.modifier >= 0 ? "+" : "−";
  const sum = `d20 ${roll.die} ${sign} ${Math.abs(roll.modifier)} = ${roll.total}`;
  record(match, entry.minute, outcome, {
    text,
    detail: `${sum} against ${roll.difficulty} · ${RESULT_NOTES[outcome.result]}`,
  });
  if (roll.tier === "disaster" && option.attribute === "strength") {
    booking(draft, entry.minute, option.risk);
  }
  advanceMatch(draft);
  return true;
}

/** Where a shot is taken from and how steady the player is, or null if the choice is no shot. */
export function shotChance(save: Save, optionId: string): Chance | null {
  const choice = currentChoice(save, optionId);
  if (!choice?.option.shotFrom) return null;
  const { match, option } = choice;
  const from = option.shotFrom!.wall ? freeKickSpot(drawn(save, match, "spot")) : option.shotFrom!;
  const chance = chanceFor(from, momentModifier(save, option), rivalOf(save));
  // In a shoot-out nobody may follow it in.
  return match.shootOut ? chance : withOthers(chance, drawn(save, match, "others"));
}

/**
 * Takes a shot at goal in place of rolling for it. The same shot always ends the same way,
 * so leaving and coming back does not give a second try.
 */
export function playShot(
  draft: Save,
  optionId: string,
  tried: Tried<Aim>,
): Followed<Flight> | null {
  const choice = currentChoice(draft, optionId);
  const chance = shotChance(draft, optionId);
  if (!choice || !chance) return null;
  const { match, entry } = choice;
  const rng = createRng(hashSeed(diceSeed(draft), "shot", match.fixtureId, match.cursor));
  const aim = tried.first;
  const taken = takeChance(tried, chance, rng);
  const risk = riskOf(aim, chance);
  const first = {
    ...shotOutcome(taken.play, risk),
    text: tellShot(taken.play, rng),
    detail: `Aimed ${describeAim(aim).toLowerCase()} · ${RISK_LABELS[risk]}`,
  };
  recordAll(match, entry.minute, withRebound(first, taken.loose, rng));
  advanceMatch(draft);
  return taken;
}

/** What comes of a choice is drawn from the match, so asking again gives the same. */
const drawn = (save: Save, match: MatchState, what: string) =>
  createRng(hashSeed(diceSeed(save), what, match.fixtureId, match.cursor));

/** The cross to send at goal first time with this choice, or null for other choices. */
export function meetingFor(save: Save, optionId: string): Meeting | null {
  const choice = currentChoice(save, optionId);
  if (!choice) return null;
  const { match, option } = choice;
  const modifier = momentModifier(save, option);
  const rng = drawn(save, match, "cross");
  const rival = rivalOf(save);
  if (option.header) return inACrowd(headerAt(option.header, modifier, rng, rival), rng);
  return option.finish ? inACrowd(finishAt(option.finish, modifier, rng, rival), rng) : null;
}

/** A header or a first-time finish in place of a roll. */
export function playMeeting(
  draft: Save,
  optionId: string,
  tried: Tried<Aim>,
): Followed<Header> | null {
  const choice = currentChoice(draft, optionId);
  const meeting = meetingFor(draft, optionId);
  if (!choice || !meeting) return null;
  const { match, entry } = choice;
  const rng = drawn(draft, match, "header");
  const aim = tried.first;
  const way = wayOfMeeting(meeting);
  const made = meet(way, tried, rng);
  const flight = made.play.flight!;
  const [what, tell] =
    meeting.by === "head"
      ? (["Header", tellHeader] as const)
      : (["First time", tellFinish] as const);
  const first = {
    ...shotOutcome(flight, riskOf(aim, way.chance)),
    text: tell(flight, rng),
    detail: `${what} · Aimed ${describeAim(aim).toLowerCase()}`,
  };
  recordAll(match, entry.minute, withRebound(first, made.loose, rng));
  advanceMatch(draft);
  return made;
}

/** The cross to deal with in the player's own box with this choice, or null for others. */
export function aerialFor(save: Save, optionId: string): HighBall | null {
  const choice = currentChoice(save, optionId);
  if (!choice?.option.aerial) return null;
  const { match, option } = choice;
  return aerialAt(
    option.aerial!,
    momentModifier(save, option),
    drawn(save, match, "cross"),
    option.risk,
    rivalOf(save),
  );
}

/** The same, in place of a roll. `at` is null if the player never jumped. */
export function playAerial(draft: Save, optionId: string, at: number | null): Aerial | null {
  const choice = currentChoice(draft, optionId);
  const ball = aerialFor(draft, optionId);
  if (!choice || !ball) return null;
  const { match, entry, option } = choice;
  const rng = drawn(draft, match, "aerial");
  const play = decideAerial(at, ball, rng);
  const { result, rating, note, texts } =
    AERIAL_OUTCOME[ball.duty === "head" ? "defender" : "keeper"][play.result];
  const outcome = { result, rating: staked(rating, option.risk) };
  record(match, entry.minute, outcome, { text: rng.pick(texts), detail: `In the air · ${note}` });
  advanceMatch(draft);
  return play;
}

/** The cross to send on to a team-mate with this choice, or null for others. */
export function layOffFor(save: Save, optionId: string): LayOff | null {
  const choice = currentChoice(save, optionId);
  if (!choice?.option.layOff) return null;
  const { match, option } = choice;
  const modifier = momentModifier(save, option);
  return layOffAt(option.layOff!, modifier, drawn(save, match, "cross"), rivalOf(save));
}

/** The same, in place of a roll. */
export function playLayOff(
  draft: Save,
  optionId: string,
  to: Tried<Target>,
): Followed<LaidOff> | null {
  const choice = currentChoice(draft, optionId);
  const on = layOffFor(draft, optionId);
  if (!choice || !on) return null;
  const { match, entry } = choice;
  const rng = drawn(draft, match, "laid off");
  const made = layItOff(to, on, rng);
  const { result, flight } = made.play;
  let first: Outcome;
  if (result === "goal" || result === "missed") {
    const { aim, chance } = shotIn(to.first, on)!;
    first = {
      ...shotOutcome(flight!, riskOf(aim, chance)),
      text:
        flight!.result === "blocked"
          ? rng.pick(BLOCKED)
          : (on.by === "head" ? tellHeader : tellFinish)(flight!, rng),
      detail: `Shot · Aimed ${describeAim(aim).toLowerCase()}`,
    };
  } else {
    const { note, texts, ...told } = LAY_OFF_OUTCOME[result];
    first = {
      ...told,
      text: rng.pick(mateTexts(flight, texts[on.by])),
      detail: `For a team-mate · ${note}`,
    };
  }
  recordAll(match, entry.minute, withRebound(first, made.loose, rng));
  advanceMatch(draft);
  return made;
}

/** The forward to stop near goal with this choice, or null for others. */
export function stopFor(save: Save, optionId: string): Stop | null {
  const choice = currentChoice(save, optionId);
  if (!choice?.option.stop) return null;
  const { match, option } = choice;
  const modifier = momentModifier(save, option);
  return stopAt(option.stop!, modifier, drawn(save, match, "stop"), option.risk, rivalOf(save));
}

/** The same, in place of a roll. `at` is null if the player never went. */
export function playStop(draft: Save, optionId: string, at: number | null): Stopped | null {
  const choice = currentChoice(draft, optionId);
  const stop = stopFor(draft, optionId);
  if (!choice || !stop) return null;
  const { match, entry, option } = choice;
  const rng = drawn(draft, match, "stopped");
  const play = decideStop(at, stop, rng);
  const { result, rating, note } = STOP_OUTCOME[play.result];
  const outcome = { result, rating: staked(rating, option.risk) };
  record(match, entry.minute, outcome, {
    text: rng.pick(STOP_TEXTS[stop.style][play.result]),
    detail: `Defending · ${note}`,
  });
  advanceMatch(draft);
  return play;
}

/** The corner to take now and what the player can do with it, or null for other moments. */
export function cornerSetup(save: Save): { corner: Corner; skill: CornerSkill } | null {
  const { match } = save;
  const entry = match?.kickedOff ? match.timeline[match.cursor] : undefined;
  const moment = entry?.kind === "moment" && entry.momentId ? getMoment(entry.momentId) : undefined;
  if (!match || !moment?.corner) return null;
  const modifier = (risk: "balanced" | "risky") =>
    momentModifier(
      save,
      moment.options.find((option) => option.risk === risk)!,
    );
  return {
    corner: cornerOf(drawn(save, match, "corner")),
    skill: cornerSkill({ balanced: modifier("balanced"), risky: modifier("risky") }, rivalOf(save)),
  };
}

/** The whole corner in place of a roll, sent to a spot on the grass. */
export function playCorner(draft: Save, tried: Tried<Spot>): Followed<CornerPlay> | null {
  const setup = cornerSetup(draft);
  const match = draft.match;
  const entry = match?.timeline[match.cursor];
  if (!setup || !match || !entry) return null;
  const rng = drawn(draft, match, "delivery");
  const made = takeCorner(tried, setup.corner, setup.skill, rng);
  const { ending, flight } = made.play;
  const { risk } = cornerProspect(setup.corner, tried.first, setup.skill);
  const { result, rating, note, texts } = CORNER_OUTCOME[ending];
  const first = {
    result,
    rating,
    text: rng.pick(mateTexts(flight, texts)),
    detail: `Corner · ${RISK_LABELS[risk]} · ${note}`,
  };
  recordAll(match, entry.minute, withRebound(first, made.loose, rng, true));
  advanceMatch(draft);
  return made;
}

/** Plays are the same every time they are asked for, so the last one is kept. */
let lastOpen: { seed: number; play: OpenPlay } | null = null;

/**
 * The open play being decided now and what the player can do with it, or null for other
 * moments. It is the same however often it is asked for.
 */
export function openSetup(save: Save): { play: OpenPlay; skill: Skill } | null {
  const { match } = save;
  const entry = match?.kickedOff ? match.timeline[match.cursor] : undefined;
  const moment = entry?.kind === "moment" && entry.momentId ? getMoment(entry.momentId) : undefined;
  if (!match || !moment?.open) return null;
  const seed = hashSeed(diceSeed(save), "open", match.fixtureId, match.cursor);
  if (lastOpen?.seed !== seed) {
    lastOpen = { seed, play: openPlay(moment.open, createRng(seed)) };
  }
  const { play } = lastOpen;
  const modifier = (attribute: Attribute) => momentModifier(save, { attribute });
  return {
    play,
    skill: skillFor(
      {
        pass: modifier("vision"),
        shoot: modifier("technique"),
        carry: Math.max(modifier("pace"), modifier("technique")),
      },
      rivalOf(save),
    ),
  };
}

/**
 * The whole play in place of a roll. `decision` is null if the player never chose. Nothing is
 * kept while the player is past the defender and has a shot to aim.
 */
export function playOpen(draft: Save, tried: Tried<Decision> | null): Followed<Attack> | null {
  const setup = openSetup(draft);
  const match = draft.match;
  const entry = match?.timeline[match.cursor];
  if (!setup || !match || !entry) return null;
  const { play, skill } = setup;
  const rng = createRng(hashSeed(diceSeed(draft), "attack", match.fixtureId, match.cursor));
  const made = playOpenOut(play, tried, skill, rng);
  const { ending, shot, choice, carry, onward } = made.play;
  if (onward !== null) return made;
  let first: Outcome;
  if (ending === "goal" || ending === "missed") {
    const { target, then } = tried!.first;
    const aim = then ?? ("goal" in target ? target.goal : FIRST_AIM);
    const chance = carry ? shotAfter(play, carry, skill) : shotFrom(play, skill);
    first = {
      ...shotOutcome(shot!.flight, riskOf(aim, chance)),
      text: tellShot(shot!.flight, rng),
      detail: `${carry ? "Past the defender, and a shot" : "Shot"} · Aimed ${describeAim(aim).toLowerCase()}`,
    };
  } else {
    const keeping = getMoment(entry.momentId ?? "")?.group === "GK";
    const { result, note, texts } =
      keeping && ending in KEEPER_OUTCOME
        ? KEEPER_OUTCOME[ending as keyof typeof KEEPER_OUTCOME]
        : OPEN_OUTCOME[ending];
    const rating = openRating(ending, choice ?? "balanced");
    first = { result, rating, text: rng.pick(mateTexts(shot?.flight, texts)), detail: note };
  }
  recordAll(match, entry.minute, withRebound(first, made.loose, rng));
  advanceMatch(draft);
  return made;
}

/**
 * The forward to slide in on and how long the good moments last, or null if the choice is no
 * tackle. It is the same one every time it is asked for.
 */
export function tackleChance(save: Save, optionId: string): Duel | null {
  const choice = currentChoice(save, optionId);
  const style = choice?.option.tackle;
  if (!choice || !style) return null;
  const { match, option } = choice;
  const rng = createRng(hashSeed(diceSeed(save), "duel", match.fixtureId, match.cursor));
  return duelOf(tackleWindow(momentModifier(save, option), option.risk, rivalOf(save)), rng, style);
}

/** A tackle in place of a roll. `start` is when it was made, or null for never. */
export function playTackle(draft: Save, optionId: string, start: number | null): Tackle | null {
  const choice = currentChoice(draft, optionId);
  const duel = tackleChance(draft, optionId);
  if (!choice || !duel) return null;
  const { match, entry, option } = choice;
  const rng = createRng(hashSeed(diceSeed(draft), "tackle", match.fixtureId, match.cursor));
  const tackle = decideTackle(start, duel);
  const outcome = TACKLE_OUTCOME[tackle.result];
  const { result, rating, note, texts } = outcome;
  record(
    match,
    entry.minute,
    { result, rating: staked(rating, option.risk) },
    {
      text: rng.pick(texts[duel.style]),
      detail: `${duel.style === "slide" ? "Sliding" : "Standing"} tackle · ${note}`,
    },
  );
  // A foot in the wrong place is a free kick; going down and missing is a card.
  if (tackle.result === "foul" && duel.style === "slide") booking(draft, entry.minute, option.risk);
  advanceMatch(draft);
  return tackle;
}

/**
 * The shot the player has to face in goal and how well they read it, or null if the choice
 * is something else. It is the same shot every time it is asked for.
 */
export function facedShot(save: Save, optionId: string): { faced: Faced; blur: number } | null {
  const choice = currentChoice(save, optionId);
  if (!choice?.option.facing) return null;
  const { match, option } = choice;
  const rng = createRng(hashSeed(diceSeed(save), "faced", match.fixtureId, match.cursor));
  return {
    faced: faceShot(rng, option.facing!, rivalOf(save)),
    blur: blurFor(momentModifier(save, option), option.facing!),
  };
}

/** A save in place of a roll. `dive` is null if the keeper never moved. */
export function playSave(draft: Save, optionId: string, dive: Dive | null): KeeperPlay | null {
  const choice = currentChoice(draft, optionId);
  const shot = facedShot(draft, optionId);
  if (!choice || !shot) return null;
  const { match, entry } = choice;
  const rng = createRng(hashSeed(diceSeed(draft), "save", match.fixtureId, match.cursor));
  const play = decideDive(shot.faced, dive);
  const outcome = saveOutcome(play, choice.option.risk);
  const his = outcome.result === "concede" ? beatenByPeer(draft, match) : "";
  record(match, entry.minute, outcome, {
    text: tellSave(play, dive !== null, rng) + his,
    detail: `Facing a shot · ${outcome.note}`,
  });
  advanceMatch(draft);
  return play;
}

/** Whether the player is on the pitch at a given minute. */
export function isOnPitch(match: MatchState, minute: number): boolean {
  const stillOn = match.exitMinute === null || minute < match.exitMinute;
  if (match.involvement === "started") return stillOn;
  return match.involvement === "substitute" && minute >= match.enterMinute && stillOn;
}

/**
 * How far the player may skip ahead from a minute: never while on the pitch; a substitute
 * still on the bench skips to coming on; anyone else not playing skips to the end.
 */
export function skipTarget(match: MatchState, minute: number): number | null {
  if (isOnPitch(match, minute) || minute >= lastMinute(match)) return null;
  if (match.involvement === "substitute" && minute < match.enterMinute) return match.enterMinute;
  return lastMinute(match);
}

/** True once there is nothing left to decide or to happen. */
export function isFullTime(match: MatchState): boolean {
  return match.kickedOff && match.cursor >= match.timeline.length;
}

function settleClub(
  save: Save,
  fixtureId: string,
  score: Score,
  extra?: Score,
): MatchResult | null {
  const season = seasonFor(save, save.week);
  const fixture = season.fixtures.find((entry) => entry.id === fixtureId);
  return fixture ? settle(setupOf(save), fixture, score, season.results, extra) : null;
}

/** Whether a match counts for the division's table, and so for its top scorer. */
export function isLeagueMatch(save: Save, fixtureId: string): boolean {
  const league = leagueIdOf(clubIn(save.clubStates, save.clubId));
  return fixtureId.startsWith(`${league}-r`);
}

/**
 * The mark out of ten. Papers mark a poor match with a five and hardly ever with a three, and a
 * great one with an eight: what is far from ordinary counts for less and less.
 */
export function marked(raw: number): number {
  const LOW = 6.3;
  const HIGH = 7.5;
  let mark = raw;
  if (raw < LOW) mark = LOW - (LOW - raw) * 0.55;
  if (raw > HIGH) mark = HIGH + (raw - HIGH) * 0.75;
  return Math.round(Math.max(3, Math.min(10, mark)) * 10) / 10;
}

/** Final whistle: records the result and, if the player played, their numbers. */
export function finishMatch(draft: Save): MatchReport | null {
  const match = draft.match;
  if (!match || !isFullTime(match)) return null;
  const forCountry = isInternational(match);
  const result = settled(draft, match);
  if (!result) return null;
  const { home, away } = result;
  const goalsFor = match.playerSide === "home" ? home : away;
  const goalsAgainst = match.playerSide === "home" ? away : home;
  const played = match.involvement === "started" || match.involvement === "substitute";
  let minutes = 0;
  let rating: number | null = null;

  if (played) {
    (forCountry ? draft.national : draft).overrides[match.fixtureId] = result;
    minutes =
      (match.exitMinute ?? lastMinute(match)) -
      (match.involvement === "started" ? 0 : match.enterMinute);
    const energy = draft.player.energy;
    const raw =
      6 +
      match.ratingDelta +
      Math.max(-3, Math.min(3, goalsFor - goalsAgainst)) * 0.25 +
      (energy < 40 ? -0.3 : 0) +
      (energy >= 85 ? 0.2 : 0);
    rating = marked(raw);

    if (forCountry) {
      // Caps are counted apart from the club season.
      const { national } = draft;
      national.caps += 1;
      national.seasonCaps += 1;
      national.goals += match.goals;
      national.assists += match.assists;
    } else {
      if (facedPeer(draft, fixtureOf(match))) {
        const margin = goalsFor - goalsAgainst;
        noteDuel(draft, margin > 0 ? "won" : margin < 0 ? "lost" : "drawn");
      }
      afterMatch(draft, match);
      const stats = draft.stats;
      stats.appearances += 1;
      if (match.involvement === "started") stats.starts += 1;
      stats.goals += match.goals;
      if (isLeagueMatch(draft, match.fixtureId)) stats.leagueGoals += match.goals;
      stats.assists += match.assists;
      stats.minutes += minutes;
      stats.ratingTotal += rating;
      stats.rated += 1;
    }
    draft.recentRatings = [...draft.recentRatings, rating].slice(-5);
    const average =
      draft.recentRatings.reduce((sum, value) => sum + value, 0) / draft.recentRatings.length;
    draft.player.form = Math.max(-5, Math.min(5, Math.round((average - 6.3) * 2)));
    const through = match.shootOut && winnerOf(match.shootOut) === match.playerSide;
    const shootOutMood = match.shootOut ? (through ? 5 : -5) : 0;
    const mood = goalsFor > goalsAgainst ? 3 : goalsFor < goalsAgainst ? -3 : shootOutMood;
    draft.player.morale = Math.max(0, Math.min(100, draft.player.morale + mood));
    const cost =
      MATCH_ENERGY[match.involvement === "started" ? "started" : "substitute"] +
      (match.extra && isOnPitch(match, 90) ? EXTRA_TIME_ENERGY : 0);
    const spent = Math.round(cost * effortSpent(match, lastMinute(match)));
    draft.player.energy = Math.max(0, energy - spent);
  }

  const report: MatchReport = {
    competition: match.competition,
    round: match.round,
    home: getTeam(match.homeId).name,
    away: getTeam(match.awayId).name,
    homeId: match.homeId,
    awayId: match.awayId,
    score: `${home}–${away}${afterNinety(result)}`,
    involvement: match.involvement,
    minutes,
    rating,
    goals: match.goals,
    assists: match.assists,
    events: match.log.map((line) => ({ ...line })),
  };
  draft.match = null;
  return report;
}
