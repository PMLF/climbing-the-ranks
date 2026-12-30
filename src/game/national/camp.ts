import { honour } from "../honours";
import { seasonLabel } from "../calendar";
import type { StoryEvent } from "../events";
import { addJournal, pushFeed, resultLine, startScene } from "../feed";
import { isSuspended } from "../discipline";
import { selectInvolvement } from "../match";
import { prepareMatch } from "../matchplay";
import { createRng, hashSeed } from "../rng";
import type { MatchReport, Save } from "../state";
import { diceSeed } from "../seasonData";
import { ensurePeople } from "../story";
import { assess } from "./callup";
import { getTeam, nationOf } from "./nations";
import { nationalSeasonFor } from "./save";
import { NATIONAL_SCENES } from "./scenes";
import { nowHeard, wasHeard } from "../heard";
import { FINALS, nationalFixture, WINDOWS, type Window } from "./season";

/**
 * The breaks for national teams. Club football stops after certain weeks. If the player is
 * called up they go away with their country, match by match, and then return to the same
 * week of the club season. Otherwise the matches are played without them.
 *
 * These functions change the draft they are given.
 */

/** Energy regained between two matches of a break. */
const RECOVERY = 5;

const windowOf = (save: Save): Window | undefined =>
  WINDOWS.find((entry) => entry.id === save.national.camp);

/** The break that comes after this week, if the national team has matches in it. */
export function breakAfter(save: Save): Window | null {
  const next = WINDOWS.find(
    (entry) => entry.afterWeek === save.week && save.national.played < entry.to,
  );
  if (!next) return null;
  return nationalFixture(nationalSeasonFor(save), next.from) ? next : null;
}

/** The next match of the break the player is away on, or null when it is over. */
export function nextInternational(save: Save) {
  const window = windowOf(save);
  const step = save.national.played + 1;
  if (!window || step > window.to) return null;
  return nationalFixture(nationalSeasonFor(save), step);
}

const say = (draft: Save, text: string) =>
  pushFeed(draft, { type: "narration", segments: [{ type: "text", text }] });

/** Each of these scenes comes up once in a career. After that, the breaks are about the football. */
const unseen = (save: Save, events: readonly StoryEvent[]) =>
  events.filter(
    ({ id, requires }) =>
      !save.everSeen.includes(id) && save.national.caps >= (requires?.minCaps ?? 0),
  );

/** How often a break begins with a scene, and how often there is one between two matches. */
const ON_ARRIVAL = 0.5;
const BETWEEN = 0.35;

const FAMILIAR = [
  "Your name is on the list again. You pack without having to think about it.",
  "The call comes, you say yes, and the bag is by the door before you have put the phone down.",
  "The same hotel, the same corridor. Somebody has kept your chair free.",
  "Another call-up. You know the driver, the driver knows you, and he asks about your knee.",
  "You are called up. At the club they have stopped clapping about it, and somebody asks for a shirt.",
  "The list is read out on the radio. Your name comes between two others, where it always comes.",
  "Same squad, same tracksuit, one more hole in the bag.",
  "You land in the rain. There are eleven people behind the fence, and one of them has a drum.",
  "They have painted the corridor. Apart from that, it is as if you had never been away.",
  "Your seat on the bus is free. It is not written on it anywhere.",
  "The message comes at noon, as it always does. You had looked at the telephone at five to.",
  "On the first evening everybody talks at the same time. On the second it is about football.",
];

/**
 * The squad is named. Returns true if the player is in it: the story then waits for their
 * answer in a scene.
 */
export function nameSquad(draft: Save, window: Window): boolean {
  const nation = nationOf(draft.player.nationality);
  const { called, close, criteria } = assess(draft);
  const { national } = draft;
  const before = national.inSquad;
  national.inSquad = called;
  // A career can begin or be loaded with earlier breaks behind it.
  national.played = window.from - 1;
  if (!called) {
    national.played = window.to;
    const known = national.caps > 0;
    if (!known && !close) return false;
    const reason = criteria.find((criterion) => !criterion.ok)!.missing;
    say(draft, `${nation.name} name their squad for ${window.name}. You are not in it: ${reason}.`);
    // The conversation about it comes in the following week. In summer there is none.
    if (window.id === "summer") return false;
    const next = before && known ? NATIONAL_SCENES.leftOut : known ? null : NATIONAL_SCENES.watched;
    if (next && !draft.everSeen.includes(next.id)) follow(draft, next);
    return false;
  }

  national.camp = window.id;
  pushFeed(draft, { type: "divider", text: `${nation.name} · ${window.name}` });
  const rng = createRng(hashSeed(draft.seed, "call-up", draft.season, window.id));
  const returns = unseen(draft, NATIONAL_SCENES.returns);
  const event = !draft.everSeen.includes(NATIONAL_SCENES.firstCall.id)
    ? NATIONAL_SCENES.firstCall
    : window.id === "summer"
      ? unseen(draft, NATIONAL_SCENES.finals)[0]
      : returns.length > 0 && rng.chance(ON_ARRIVAL)
        ? rng.pick(returns)
        : undefined;
  addJournal(draft, `Called up by ${nation.name}.`);
  if (event) startScene(draft, event);
  else {
    const fresh = FAMILIAR.filter((line) => !wasHeard(draft, line));
    const line = rng.pick(fresh.length > 0 ? fresh : FAMILIAR);
    if (fresh.length > 0) nowHeard(draft, line);
    say(draft, line);
    playNext(draft);
  }
  return true;
}

/** Has a scene come up next week. */
function follow(draft: Save, event: StoryEvent): void {
  if (draft.scheduled.length >= 50) return;
  const cast = ensurePeople(draft, event.roles);
  draft.scheduled.push({ eventId: event.id, week: draft.week + 1, cast });
}

/** Gets the next match of the break ready to kick off. */
export function playNext(draft: Save): void {
  const fixture = nextInternational(draft);
  if (!fixture) return;
  const { caps } = draft.national;
  const { squadLevel } = assess(draft);
  const selection = selectInvolvement({
    seed: diceSeed(draft),
    fixtureId: fixture.id,
    player: draft.player,
    // Chances are even for a player at the level of the squad (see startChance).
    clubRating: squadLevel + 6,
    injured: false,
    suspended: isSuspended(draft, fixture),
    // Newcomers wait for their turn.
    selectionBonus: caps < 3 ? -0.3 : caps < 10 ? -0.1 : 0.15,
  });
  draft.scene = null;
  prepareMatch(draft, fixture, nationalSeasonFor(draft), selection);
}

/** After the final whistle: the match joins the story, and the first cap is celebrated. */
export function finishInternational(
  draft: Save,
  report: MatchReport,
  capsBefore: number,
  cards: string | null,
): void {
  const { national, player } = draft;
  const nation = nationOf(player.nationality);
  national.played += 1;
  pushFeed(draft, { type: "match", report });
  if (cards) pushFeed(draft, { type: "effects", items: [cards] });
  addJournal(draft, resultLine(report, nation.id));
  if (national.caps > capsBefore) {
    const first = capsBefore === 0;
    player.reputation = Math.min(100, player.reputation + (first ? 6 : 1));
    if (first) {
      player.morale = Math.min(100, player.morale + 15);
      say(draft, `Your first cap for ${nation.name}. Nobody can take it back.`);
      follow(draft, NATIONAL_SCENES.afterDebut);
    }
  }
  const season = nationalSeasonFor(draft);
  for (const id of season.won) {
    const final = season.fixtures.findLast((fixture) => fixture.competition === id);
    if (final?.week !== national.played) continue;
    const name = `${season.names[id]} winners`;
    draft.trophies.push({ season: seasonLabel(draft.startYear), name, kind: "team" });
    honour(draft, "trophy", name, undefined, nation.id);
    player.reputation = Math.min(100, player.reputation + 10);
    player.morale = 100;
    say(draft, `${nation.name} win the ${season.names[id]}, and you were part of it.`);
  }
  draft.match = null;
  draft.phase = "result";
}

/** Carries on after a match: the next one, perhaps after a scene, or back to the club. */
export function carryOnAway(draft: Save): void {
  const fixture = nextInternational(draft);
  if (!fixture) return goHome(draft);
  draft.player.energy = Math.min(100, draft.player.energy + RECOVERY);
  const rng = createRng(hashSeed(draft.seed, "camp-scene", fixture.id));
  const [knockout] = unseen(draft, NATIONAL_SCENES.knockouts);
  const toldNow = NATIONAL_SCENES.knockouts.some(({ id }) => draft.seenEvents.includes(id));
  if (fixture.decider !== "none" && knockout && !toldNow) return startScene(draft, knockout);
  const scenes = unseen(draft, NATIONAL_SCENES.during).filter(
    // Only new players sing.
    (event) => event.id !== "nt-song" || draft.national.caps <= 5,
  );
  if (scenes.length > 0 && rng.chance(BETWEEN)) return startScene(draft, rng.pick(scenes));
  playNext(draft);
}

function goHome(draft: Save): void {
  const window = windowOf(draft);
  const season = nationalSeasonFor(draft);
  const last = season.fixtures.findLast((fixture) => fixture.competition === FINALS);
  if (window?.id === "summer" && last && !season.won.includes(FINALS)) {
    say(draft, `The ${season.names[FINALS]} end for you in the ${roundWords(last.roundName)}.`);
  }
  draft.national.camp = null;
  if (window) draft.national.played = window.to;
  say(draft, `You go back to ${getTeam(draft.clubId).name}.`);
}

const roundWords = (round: string) => (round.startsWith("Group") ? "group" : round.toLowerCase());
