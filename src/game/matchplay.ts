import { breakFrom, type Break } from "./pitch/break";
import {
  CHOICES,
  decideAttack,
  shotFrom,
  type Attack,
  type Decision,
  type Skill,
} from "./pitch/attack";
import { RISK_LABELS, rollCheck } from "./dice";
import { settle, type Fixture } from "./competitions";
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
import { say } from "./people";
import { holderKey } from "./staff";
import { describePerson } from "./characters";
import { describeAim, riskOf, takeShot, type Aim, type Chance } from "./pitch/aim";
import type { Flight } from "./pitch/ball";
import { createRng, hashSeed } from "./rng";
import { decideTackle, type Tackle } from "./pitch/tackle";
import { decideHeader, type Header, type Leap } from "./pitch/header";
import { decideDive, faceShot, type Dive, type Faced, type KeeperPlay } from "./pitch/dive";
import {
  ATTACK_OUTCOME,
  skillFor,
  blurFor,
  chanceFor,
  crossOf,
  headerOutcome,
  saveOutcome,
  shotOutcome,
  TACKLE_OUTCOME,
  tackleWindow,
  tellHeader,
  tellSave,
  tellShot,
} from "./shots";
import { getTeam, isNation, nationOf } from "./national/nations";
import { settleNational } from "./national/save";
import type { MatchReport, MatchState, Save } from "./state";
import { competitionName, seasonFor, setupOf, diceSeed } from "./seasonData";
import { ensurePeople, formModifier, renderSegments, renderText, type Segment } from "./story";
import type { MatchResult, Season } from "./competitions";
import type { Selection } from "./match";
import { clubIn, divisionId } from "./world";

/**
 * Playing a match one decision at a time. The match has the score it would have had
 * anyway (from the simulation), plus a few key moments where the player chooses how
 * to play. What the player does changes the score, their rating and their numbers.
 */

const ENTER_AFTER = 2;
const LAST_MINUTE = 88;

/** Whether a match is between countries rather than clubs. */
export const isInternational = (match: { homeId: string } | null): boolean =>
  match !== null && isNation(match.homeId);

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
  const base = season.results[fixture.id];
  if (!base) throw new Error(`No simulated result for ${fixture.id}`);
  const rng = createRng(hashSeed(diceSeed(draft), "timeline", fixture.id));
  const group = POSITION_GROUP[draft.player.position];
  const playing = selection.involvement === "started" || selection.involvement === "substitute";
  const timeline: MatchState["timeline"] = [{ minute: 45, kind: "talk" }];
  for (let i = 0; i < base.home; i++) {
    timeline.push({ minute: rng.int(2, 90), kind: "goal", side: "home" });
  }
  for (let i = 0; i < base.away; i++) {
    timeline.push({ minute: rng.int(2, 90), kind: "goal", side: "away" });
  }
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
    const pool = rng.shuffle(momentsFor(group));
    const minutes = momentMinutes(rng, selection, group).filter(
      (minute) => exitMinute === null || minute < exitMinute,
    );
    minutes.forEach((minute, index) => {
      const moment = pool[index % pool.length];
      if (moment) timeline.push({ minute, kind: "moment", momentId: moment.id });
    });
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
    addedFor: 0,
    addedAgainst: 0,
    goals: 0,
    assists: 0,
    ratingDelta: 0,
    booked: false,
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
    injured: "You watch from the stand, injured.",
  }[match.involvement];
  match.log.push({ minute: 0, text: `Kick-off. ${status}`, tone: "neutral" });
  advanceMatch(draft);
}

/** Plays on through goals and other events until the next decision or the last minute. */
function advanceMatch(draft: Save): void {
  const match = draft.match;
  if (!match) return;
  while (match.cursor < match.timeline.length) {
    const entry = match.timeline[match.cursor];
    if (!entry || entry.kind === "moment") return;
    if (entry.kind === "goal") {
      const clubId = entry.side === "home" ? match.homeId : match.awayId;
      match.log.push({
        minute: entry.minute,
        text: `${getTeam(clubId).name} score.`,
        icon: "goal",
        tone: entry.side === match.playerSide ? "goal" : "concede",
      });
    } else if (entry.kind === "card") {
      const clubId = entry.side === "home" ? match.homeId : match.awayId;
      const colour = entry.card === "red" ? "Red" : "Yellow";
      match.log.push({
        minute: entry.minute,
        text: `${colour} card, ${getTeam(clubId).name}.`,
        icon: entry.card ?? "yellow",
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
}

/** The player who shares the player's position, as named in substitutions. */
function rivalName(save: Save): string | null {
  if (isInternational(save.match)) return null;
  const rival = save.people[holderKey(save, "rival")];
  return rival ? `${rival.name}, ${describePerson(rival, save.clubId)},` : null;
}

/** A reckless challenge that goes badly costs a card; a red card ends the player's match. */
function booking(draft: Save, minute: number, risk: MomentOption["risk"]): void {
  const match = draft.match;
  if (!match) return;
  const straightRed = risk === "risky";
  const sentOff = straightRed || match.booked;
  const reason = straightRed ? "" : " for a second booking";
  match.log.push({
    minute,
    text: sentOff ? `You are sent off${reason}.` : "You are booked.",
    icon: sentOff ? "red" : "yellow",
    tone: "bad",
  });
  match.booked = true;
  match.ratingDelta -= sentOff ? 1.5 : 0.3;
  if (!sentOff) return;
  match.exitMinute = minute;
  // Nothing else is asked of someone who has left the pitch.
  match.timeline = match.timeline.filter(
    (entry, index) => index < match.cursor || (entry.kind !== "moment" && entry.kind !== "exit"),
  );
}

/** Someone speaks at half-time, depending on the score. */
function halfTimeTalk(draft: Save, minute: number): void {
  const match = draft.match;
  if (!match) return;
  const score = matchScore(match);
  const margin = match.playerSide === "home" ? score.home - score.away : score.away - score.home;
  const rng = createRng(hashSeed(diceSeed(draft), "half-time", match.fixtureId));
  const key = castKeys(draft)[rng.chance(0.5) ? "coach" : "captain"];
  const person = key ? draft.people[key] : undefined;
  if (!person) return;
  const intent = margin > 0 ? "praise" : margin < 0 ? "demand" : "warn";
  match.log.push({
    minute,
    text: `at half-time: “${say(person, intent, rng)}”`,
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
  chance: "good",
  keep: "neutral",
  lost: "bad",
  clear: "good",
  beaten: "bad",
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

/** The key moment being decided now and one of its choices, or null. */
function currentChoice(save: Save, optionId: string) {
  const match = save.match;
  if (!match?.kickedOff) return null;
  const entry = match.timeline[match.cursor];
  const moment = entry?.kind === "moment" && entry.momentId ? getMoment(entry.momentId) : undefined;
  const option = moment?.options.find((candidate) => candidate.id === optionId);
  return entry && moment && option ? { match, entry, moment, option } : null;
}

/** Adds what a decision led to: the score, the player's numbers and a line in the log. */
function record(
  match: MatchState,
  minute: number,
  { result, rating }: { result: MomentResult; rating: number },
  line: { text: string; detail: string },
): void {
  if (result === "goal") {
    match.addedFor += 1;
    match.goals += 1;
  } else if (result === "assist") {
    match.addedFor += 1;
    match.assists += 1;
  } else if (result === "concede") {
    match.addedAgainst += 1;
  }
  match.ratingDelta += rating;
  match.log.push({
    minute,
    ...line,
    icon: ["goal", "assist", "concede"].includes(result) ? "goal" : undefined,
    tone: RESULT_TONE[result],
  });
  match.cursor += 1;
}

/** Applies the player's choice for the current key moment and plays on. */
export function playMoment(draft: Save, optionId: string): boolean {
  const choice = currentChoice(draft, optionId);
  if (!choice) return false;
  const { match, entry, moment, option } = choice;

  const rng = createRng(hashSeed(diceSeed(draft), "moment", match.fixtureId, match.cursor));
  const roll = rollCheck(rng, momentModifier(draft, option), option.risk);
  const outcome = MOMENT_RESULTS[moment.kind][option.risk][roll.tier];
  const opponentId = match.playerSide === "home" ? match.awayId : match.homeId;
  const text = renderText(option.texts[roll.tier], draft, castKeys(draft), [moment.id, option.id], {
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
  const option = currentChoice(save, optionId)?.option;
  return option?.shotFrom ? chanceFor(option.shotFrom, momentModifier(save, option)) : null;
}

/**
 * Takes a shot at goal in place of rolling for it. The same shot always ends the same way,
 * so leaving and coming back does not give a second try.
 */
export function playShot(draft: Save, optionId: string, aim: Aim): Flight | null {
  const choice = currentChoice(draft, optionId);
  const chance = shotChance(draft, optionId);
  if (!choice || !chance) return null;
  const { match, entry } = choice;
  const rng = createRng(hashSeed(diceSeed(draft), "shot", match.fixtureId, match.cursor));
  const flight = takeShot(aim, rng, chance);
  const risk = riskOf(aim, chance);
  record(match, entry.minute, shotOutcome(flight, risk), {
    text: tellShot(flight, rng),
    detail: `Aimed ${describeAim(aim).toLowerCase()} · ${RISK_LABELS[risk]}`,
  });
  advanceMatch(draft);
  return flight;
}

/** The cross to head at goal and how well the player times a jump, or null for other choices. */
export function crossFor(save: Save, optionId: string): { chance: Chance; window: number } | null {
  const option = currentChoice(save, optionId)?.option;
  return option?.header ? crossOf(option.header, momentModifier(save, option)) : null;
}

/** A header in place of a roll. `leap` is null if the player never jumped. */
export function playHeader(draft: Save, optionId: string, leap: Leap | null): Header | null {
  const choice = currentChoice(draft, optionId);
  const cross = crossFor(draft, optionId);
  if (!choice || !cross) return null;
  const { match, entry } = choice;
  const rng = createRng(hashSeed(diceSeed(draft), "header", match.fixtureId, match.cursor));
  const header = decideHeader(leap, cross.window, cross.chance, rng);
  const risk = leap ? riskOf(leap.aim, cross.chance) : "safe";
  const timing = { cleanly: "Well timed", badly: "Badly timed", missed: "Missed" }[header.met];
  record(match, entry.minute, headerOutcome(header, risk), {
    text: tellHeader(header, rng),
    detail: `Header · ${timing}`,
  });
  advanceMatch(draft);
  return header;
}

/** What the player can do with the attack being decided now, or null for other moments. */
export function attackSkill(save: Save): Skill | null {
  const choices = CHOICES.map((id) => currentChoice(save, id));
  if (!choices[0]?.moment.onTheBreak) return null;
  const [pass, shoot, through] = choices.map((choice) => momentModifier(save, choice!.option));
  return skillFor({ pass: pass!, shoot: shoot!, through: through! });
}

/** How everyone runs in the attack being decided now. It is the same however often it is asked. */
export function attackSetup(save: Save): Break | null {
  const { match } = save;
  return (
    match && breakFrom(createRng(hashSeed(diceSeed(save), "break", match.fixtureId, match.cursor)))
  );
}

/** The whole attack in place of a roll. `decision` is null if the player never chose. */
export function playAttack(draft: Save, decision: Decision | null): Attack | null {
  const skill = attackSkill(draft);
  const on = attackSetup(draft);
  const choice = currentChoice(draft, decision?.choice ?? "pass");
  if (!skill || !on || !choice) return null;
  const { match, entry } = choice;
  const rng = createRng(hashSeed(diceSeed(draft), "attack", match.fixtureId, match.cursor));
  const attack = decideAttack(on, decision, skill, rng);
  const { ending, shot } = attack;
  if (decision && shot && (ending === "goal" || ending === "missed")) {
    const risk = riskOf(decision.aim, shotFrom(on, decision.at, skill.unsteady));
    record(match, entry.minute, shotOutcome(shot.flight, risk), {
      text: tellShot(shot.flight, rng),
      detail: `Shot on the break · Aimed ${describeAim(decision.aim).toLowerCase()}`,
    });
  } else if (ending !== "goal" && ending !== "missed") {
    const outcome = ATTACK_OUTCOME[ending];
    const how = { pass: "Pass", through: "Through ball", shoot: "Shot" };
    record(match, entry.minute, outcome, {
      text: rng.pick(outcome.texts),
      detail: attack.choice ? `${how[attack.choice]} · ${outcome.note}` : outcome.note,
    });
  }
  advanceMatch(draft);
  return attack;
}

/** How long each good moment to slide in lasts, or null if the choice is no tackle. */
export function tackleChance(save: Save, optionId: string): number | null {
  const option = currentChoice(save, optionId)?.option;
  return option?.tackle ? tackleWindow(momentModifier(save, option)) : null;
}

/** A sliding tackle in place of a roll. `start` is when it was made, or null for never. */
export function playTackle(draft: Save, optionId: string, start: number | null): Tackle | null {
  const choice = currentChoice(draft, optionId);
  const window = tackleChance(draft, optionId);
  if (!choice || window === null) return null;
  const { match, entry } = choice;
  const rng = createRng(hashSeed(diceSeed(draft), "tackle", match.fixtureId, match.cursor));
  const tackle = decideTackle(start, window);
  const outcome = TACKLE_OUTCOME[tackle.result];
  record(match, entry.minute, outcome, {
    text: rng.pick(outcome.texts),
    detail: `Sliding tackle · ${outcome.note}`,
  });
  if (tackle.result === "foul") booking(draft, entry.minute, "balanced");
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
    faced: faceShot(rng, option.facing!),
    blur: blurFor(momentModifier(save, option)),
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
  const outcome = saveOutcome(play);
  record(match, entry.minute, outcome, {
    text: tellSave(play, dive !== null, rng),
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
  if (isOnPitch(match, minute) || minute >= 90) return null;
  if (match.involvement === "substitute" && minute < match.enterMinute) return match.enterMinute;
  return 90;
}

/** True once there is nothing left to decide or to happen. */
export function isFullTime(match: MatchState): boolean {
  return match.kickedOff && match.cursor >= match.timeline.length;
}

type Score = { home: number; away: number };

function settleClub(save: Save, fixtureId: string, score: Score): MatchResult | null {
  const season = seasonFor(save, save.week);
  const fixture = season.fixtures.find((entry) => entry.id === fixtureId);
  return fixture ? settle(setupOf(save), fixture, score, season.results) : null;
}

/** Whether a match counts for the division's table, and so for its top scorer. */
function isLeagueMatch(save: Save, fixtureId: string): boolean {
  const { country, division } = clubIn(save.clubStates, save.clubId);
  return fixtureId.startsWith(`${divisionId(country, division)}-r`);
}

/** Final whistle: records the result and, if the player played, their numbers. */
export function finishMatch(draft: Save): MatchReport | null {
  const match = draft.match;
  if (!match || !isFullTime(match)) return null;
  const home =
    match.base.home + (match.playerSide === "home" ? match.addedFor : match.addedAgainst);
  const away =
    match.base.away + (match.playerSide === "away" ? match.addedFor : match.addedAgainst);
  const forCountry = isInternational(match);
  const result = forCountry
    ? settleNational(draft, match.fixtureId, { home, away })
    : settleClub(draft, match.fixtureId, { home, away });
  if (!result) return null;
  const goalsFor = match.playerSide === "home" ? home : away;
  const goalsAgainst = match.playerSide === "home" ? away : home;
  const played = match.involvement === "started" || match.involvement === "substitute";
  let minutes = 0;
  let rating: number | null = null;

  if (played) {
    (forCountry ? draft.national : draft).overrides[match.fixtureId] = result;
    minutes = (match.exitMinute ?? 90) - (match.involvement === "started" ? 0 : match.enterMinute);
    const energy = draft.player.energy;
    const raw =
      6 +
      match.ratingDelta +
      Math.max(-3, Math.min(3, goalsFor - goalsAgainst)) * 0.25 +
      (energy < 40 ? -0.3 : 0) +
      (energy >= 85 ? 0.2 : 0);
    rating = Math.round(Math.max(3, Math.min(10, raw)) * 10) / 10;

    if (forCountry) {
      // Caps are counted apart from the club season.
      const { national } = draft;
      national.caps += 1;
      national.seasonCaps += 1;
      national.goals += match.goals;
      national.assists += match.assists;
    } else {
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
    const mood = goalsFor > goalsAgainst ? 3 : goalsFor < goalsAgainst ? -3 : 0;
    draft.player.morale = Math.max(0, Math.min(100, draft.player.morale + mood));
    draft.player.energy = Math.max(
      0,
      energy - MATCH_ENERGY[match.involvement === "started" ? "started" : "substitute"],
    );
  }

  const penalties = result.penalties
    ? ` (${result.penalties.home}–${result.penalties.away} on penalties)`
    : "";
  const report: MatchReport = {
    competition: match.competition,
    round: match.round,
    home: getTeam(match.homeId).name,
    away: getTeam(match.awayId).name,
    homeId: match.homeId,
    awayId: match.awayId,
    score: `${home}–${away}${penalties}`,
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
