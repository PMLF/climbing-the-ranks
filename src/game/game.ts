import { leaveOpen, MID_SEASON } from "./cliffhanger";
import { isTransferWindow, SEASON_WEEKS, seasonLabel, weekDate, WINTER_WINDOW } from "./calendar";
import type { Fixture } from "./competitions";
import { dueThread } from "./ai/context";
import { remember } from "./ai/memory";
import type { Mood, Stage } from "./chatterLines";
import { FIRST_DATES } from "./dates";
import { chatter, pastLine, PLAYER_LINES, reaction } from "./dialogue";
import {
  QUIET_INJURED_LINES,
  QUIET_SUMMER_LINES,
  QUIET_WEEK_LINES,
  getEvent,
  type StoryEvent,
} from "./events";
import { addJournal, pushFeed, resultLine, startScene } from "./feed";
import { LOAN_BONUS, selectInvolvement } from "./match";
import { coachPlan, drillBoost } from "./training";
import type { Approach } from "./approach";
import {
  changeApproach,
  haveDrink,
  finishMatch,
  isLeagueMatch,
  isFullTime,
  isInternational,
  kickOff,
  playOpen,
  playAerial,
  playCorner,
  playLayOff,
  playStop,
  playMeeting,
  playMoment,
  playSave,
  playShot,
  playTackle,
  prepareMatch,
} from "./matchplay";
import { afterGala, inviteToGala, nameWinner } from "./gala";
import { breakAfter, carryOnAway, finishInternational, nameSquad, playNext } from "./national/camp";
import { NATIONAL_ROLES, type Role } from "./people";
import type { Aim } from "./pitch/aim";
import type { Flight } from "./pitch/ball";
import type { Followed, Tried } from "./pitch/rebound";
import type { Attack, Decision, Target } from "./pitch/open";
import type { Aerial } from "./pitch/aerial";
import type { CornerPlay } from "./pitch/corner";
import type { Spot } from "./pitch/spot";
import type { Stopped } from "./pitch/stop";
import type { Header } from "./pitch/header";
import type { LaidOff } from "./pitch/layoff";
import type { Dive, KeeperPlay } from "./pitch/dive";
import type { Tackle } from "./pitch/tackle";
import {
  canHire,
  isEnding,
  isWanted,
  mayStay,
  ownClub,
  payWeek,
  termsFrom,
  type HelpId,
} from "./contracts";
import { armbandNote, isCaptain, reviewArmband } from "./captaincy";
import { askForLoan, loanClubs, mayGoOnLoan } from "./loans";
import { numbersFor, reviewShirt } from "./shirts";
import { closeMonth, countForMonth } from "./monthly";
import { GOLDEN_BOOT, honour, isHonour, liftCup } from "./honours";
import { MONTH_PRIZE } from "./stories/captain";
import { afterCards, forgetYellows, isSuspended } from "./discipline";
import { nowHeard, wasHeard } from "./heard";
import { ARRIVALS, drawOpening, FIRST_OPENING, type Opening } from "./openings";
import { RETURNING } from "./preseason";
import {
  INTENSITIES,
  TRAINING_FOCUS,
  createPlayer,
  overallRating,
  trainWeek,
  type CreationChoices,
  type TrainingPlan,
} from "./player";
import { closePeerSeason, ensurePeer, PEER_KEY, peerNews, peerSummer } from "./peer";
import { rankSeason, takeSteps, topScorer } from "./ranking";
import { createRng, hashSeed } from "./rng";
import { reviewTakers, takerNote } from "./takers";
import { isOutside, nextWorld, transferOffers } from "./season";
import {
  clubFixtures,
  competitionName,
  diceSeed,
  nextFixture,
  seasonFor,
  setupOf,
} from "./seasonData";
import {
  newDiscipline,
  newMonth,
  newNational,
  newTakers,
  newWorldStanding,
  SAVE_VERSION,
  type FeedItem,
  type PersonRecord,
  type Save,
} from "./state";
import {
  FORGETS_TAG,
  applyEffects,
  changeAgent,
  ensurePeople,
  goodbyeTo,
  isTurningPoint,
  meetsRequirements,
  moveClub,
  pickScene,
  relationshipOf,
  renderSegments,
  renderText,
  resolveChoice,
  captainIsNeeded,
  eligibleEvents,
  isNewHere,
} from "./story";
import {
  holderKey,
  letGo,
  midSeasonSackings,
  summerTurnover,
  winterDepartures,
  type Changes,
} from "./staff";
import { seasonSummary } from "./views";
import {
  clubIn,
  leagueIdOf,
  getClub,
  initialClubStates,
  initialEurope,
  initialInvited,
  ratingIn,
  leagueName,
} from "./world";

export const START_YEAR = 2026;
/** A player may stop from this age, and must stop at the last one. */
export const RETIRE_FROM = 32;
export const RETIRE_AT = 40;

/** Starts a new career with pre-season. The same seed, choices and club give the same game. */
export function newGame(
  choices: CreationChoices,
  clubId: string,
  seed: number,
  {
    generated = false,
    before = null,
    shirt,
    challenge = null,
  }: {
    generated?: boolean;
    before?: Opening | null;
    shirt?: number;
    challenge?: Save["challenge"];
  } = {},
): Save {
  const club = getClub(clubId);
  const numbers = numbersFor(seed, club.id, choices.position, 0);
  const number = shirt && numbers.includes(shirt) ? shirt : numbers[0]!;
  const draft: Save = {
    version: SAVE_VERSION,
    seed,
    peopleSeed: seed,
    startYear: START_YEAR,
    week: 1,
    phase: "scene",
    preseason: 0,
    opening: null,
    feed: [],
    feedTotal: 0,
    clubId: club.id,
    clubs: [{ clubId: club.id, fromWeek: 1 }],
    player: createPlayer(choices, seed, club.rating),
    season: 0,
    clubStates: initialClubStates(),
    europe: initialEurope(),
    invited: initialInvited(),
    oldOrder: false,
    extraTime: true,
    discipline: newDiscipline(),
    contract: null,
    savings: 0,
    loan: null,
    loanOffers: [],
    loanBid: null,
    loanAsked: [],
    shirt: number,
    shirtRank: 0,
    shirtOpen: false,
    unveiling: null,
    challenge,
    month: newMonth(),
    help: [],
    history: [],
    offers: [],
    seats: {},
    departures: [],
    everSeen: [],
    lastSeen: {},
    heard: {},
    told: {},
    worldNews: [],
    reunions: {},
    causes: {},
    turningPoints: [],
    agentCount: 0,
    partnerCount: 0,
    people: {},
    relationships: {},
    tags: [],
    seenEvents: [],
    peer: null,
    scheduled: [],
    scene: null,
    training: null,
    injuredUntil: 0,
    recentRatings: [],
    stats: {
      appearances: 0,
      starts: 0,
      goals: 0,
      assists: 0,
      minutes: 0,
      leagueGoals: 0,
      ratingTotal: 0,
      rated: 0,
    },
    pending: null,
    match: null,
    overrides: {},
    weekMatches: [],
    lastResult: null,
    trophies: [],
    journal: [],
    national: newNational(),
    takers: newTakers(),
    world: newWorldStanding(),
    story: generated ? { threads: [], facts: [], usedSeeds: [], titles: [], current: null } : null,
  };
  draft.opening = drawOpening(draft, (event) => meetsRequirements(draft, event), before);
  pushFeed(draft, { type: "divider", text: `Pre-season · July ${START_YEAR}` });
  arrive(draft, draft.opening);
  startScene(draft, chapterAt(draft, 0) as StoryEvent);
  return draft;
}

export function copy(save: Save): Save {
  return structuredClone(save);
}

/** What is on this week: for the screen before the week is played. */
export function weekPreview(save: Save): {
  date: string;
  season: string;
  transferWindow: boolean;
  /** The club's matches this week, in the order they are played. */
  matches: {
    id: string;
    competition: string;
    round: string;
    home: string;
    away: string;
    homeId: string;
    awayId: string;
    /** Whether the player has to miss it. */
    suspended: boolean;
  }[];
} {
  const { fixtures: due, season } = clubFixtures(save, save.week);
  // A round that only follows if the one before it is won is not known yet.
  const fixtures = due.filter(
    (fixture, i) =>
      !due
        .slice(save.weekMatches.length, i)
        .some((earlier) => earlier.competition === fixture.competition && knockout(earlier)),
  );
  return {
    // After the last week the season stays on its last date.
    date: weekDate(save.startYear, Math.min(save.week, SEASON_WEEKS)),
    season: seasonLabel(save.startYear),
    transferWindow: isTransferWindow(save.week),
    matches: fixtures.map((fixture) => ({
      suspended: isSuspended(save, fixture),
      id: fixture.id,
      competition: competitionName(season, fixture),
      round: fixture.roundName,
      home: getClub(fixture.home).name,
      away: getClub(fixture.away).name,
      homeId: fixture.home,
      awayId: fixture.away,
    })),
  };
}

const knockout = (fixture: Fixture): boolean => fixture.decider === "single";

/** The `eventId` of a scene a language model writes. */
export const GENERATED_SCENE = "generated";

/** Most weeks have something happen. The first one always does, as does a due storyline. */
function wantsGeneratedScene(save: Save): boolean {
  const rng = createRng(hashSeed(save.seed, "generated", save.season, save.week));
  return !save.story?.titles.length || Boolean(dueThread(save)) || rng.chance(0.85);
}

/** The scene waiting for a choice. Its lines are already in the story. */
export function currentScene(save: Save): { event: StoryEvent } | null {
  if (!save.scene) return null;
  const event = getEvent(save.scene.eventId);
  return event ? { event } : null;
}

/**
 * A save can be waiting on a scene that a later version no longer has. There is nothing
 * left to answer, so the story moves on as if the week had no scene.
 */
export function skipRemovedScene(save: Save): Save {
  if (save.phase !== "scene" || !save.scene || getEvent(save.scene.eventId)) return save;
  if (save.story && save.scene.eventId === GENERATED_SCENE) return save;
  const draft = copy(save);
  draft.scene = null;
  if (draft.national.camp) {
    playNext(draft);
    return draft;
  }
  return draft.preseason === null ? afterScene(draft, null) : beginSeason(draft);
}

/** Step 1: plan the week's training. Moves on to the scene, or plays the quiet week. */
export function submitTraining(save: Save, how: Omit<TrainingPlan, "focus">): Save {
  if (save.phase !== "training") return save;
  const draft = copy(save);
  // Whoever trains without answering has answered.
  draft.loanBid = null;
  // What is worked on is up to the coach; how hard, and how well, is up to the player.
  draft.training = { ...how, focus: coachPlan(save).focus };
  ensurePeer(draft);
  const scene = pickScene(draft, { invent: !draft.story });
  const event = scene ? getEvent(scene.eventId) : undefined;
  if (event) {
    startScene(draft, event, scene?.cast, scene?.cause);
    return draft;
  }
  if (draft.story && wantsGeneratedScene(draft)) {
    // The screen asks the model for it, then calls `openScene`.
    draft.story.current = null;
    draft.scene = { eventId: GENERATED_SCENE, cast: {} };
    draft.phase = "scene";
    return draft;
  }
  return afterScene(draft, null);
}

/** Step 2: answer in the scene. The dice are rolled and the story moves on. */
export function submitChoice(save: Save, optionId: string): Save {
  if (save.phase !== "scene" || !save.scene) return save;
  const event = getEvent(save.scene.eventId);
  const option = event?.options.find((entry) => entry.id === optionId);
  if (!event || !option) return save;
  const draft = copy(save);
  const cast = save.scene.cast;
  const said = option.say ?? PLAYER_LINES[`${event.id}/${option.id}`] ?? option.label;
  pushFeed(draft, {
    type: "reply",
    text: renderText(said, draft, cast),
    risk: option.risk,
  });
  const outcome = resolveChoice(draft, event, option, cast);
  if (isTurningPoint(event, option.outcomes[outcome.roll.tier], outcome.roll.tier, option.risk)) {
    if (draft.turningPoints.length >= 80) draft.turningPoints.shift();
    draft.turningPoints.push({
      season: seasonLabel(draft.startYear),
      title: event.title,
      text: outcome.text,
    });
  }
  pushFeed(
    draft,
    { type: "roll", roll: outcome.roll },
    { type: "narration", segments: [{ type: "text", text: outcome.text }] },
  );
  // The person it was aimed at answers, unless the outcome already quotes someone. A
  // goodbye ends on its outcome: a stock line after it would contradict it.
  const goodbye = event.id.startsWith("farewell:");
  const key = (option.role ? cast[option.role] : undefined) ?? cast[event.roles[0] as Role];
  const person = key ? draft.people[key] : undefined;
  if (person && !goodbye && !event.quiet && !outcome.text.includes("“")) {
    const rng = createRng(hashSeed(draft.seed, "reaction", draft.season, draft.week, event.id));
    const feeling = relationshipOf(draft, person.key);
    const heard = (text: string) => wasHeard(draft, text);
    const text = reaction(person, outcome.roll.tier, feeling, rng, heard);
    if (text) {
      nowHeard(draft, text);
      pushFeed(draft, { type: "speech", who: person.key, text });
    }
  }
  if (outcome.notes.length > 0) pushFeed(draft, { type: "effects", items: outcome.notes });

  // The model is told what happened in the written scenes too.
  if (draft.story) remember(draft.story, `${event.title}: ${said} ${outcome.text}`);
  if (goodbye) settleGoodbye(draft, event.id, cast);
  afterGala(draft, event.id);
  if (draft.preseason !== null) return nextChapter(draft, event);
  if (draft.national.camp) {
    addJournal(draft, `${event.title}: ${option.label}.`);
    playNext(draft);
    return draft;
  }
  return afterScene(draft, {
    sceneTitle: event.title,
    choiceLabel: option.label,
    risk: option.risk,
    roll: outcome.roll,
    outcomeText: outcome.text,
    changes: outcome.notes,
  });
}

/** One scene opens every later pre-season, for as long as there are new ones to tell. */
function returning(save: Save): StoryEvent | undefined {
  const fresh = RETURNING.filter(
    (event) => !save.everSeen.includes(event.id) && meetsRequirements(save, event),
  );
  if (fresh.length === 0) return undefined;
  // The first day at a new club is only told in the summer it happens.
  const now = fresh.filter((event) => event.requires?.newClub);
  return createRng(hashSeed(save.seed, "returning", save.season)).pick(now.length ? now : fresh);
}

/** How the club found the player. Somebody there may already have an opinion about it. */
function arrive(draft: Save, opening: Opening): void {
  const arrival = ARRIVALS.find(({ id }) => id === opening.arrival);
  if (!arrival) return;
  const cast = ensurePeople(draft, arrival.roles);
  pushFeed(draft, { type: "narration", segments: renderSegments(arrival.text, draft, cast) });
  const notes = applyEffects(draft, arrival.effects, cast);
  if (notes.length > 0) pushFeed(draft, { type: "effects", items: notes });
}

/** A first pre-season introduces everyone; later ones are one scene long. */
function chapterAt(save: Save, index: number): StoryEvent | undefined {
  if (save.season === 0) return getEvent((save.opening ?? FIRST_OPENING).chapters[index] ?? "");
  return index === 0 ? returning(save) : undefined;
}

/** Moves to the next pre-season chapter, or starts the season. */
function nextChapter(draft: Save, finished: StoryEvent): Save {
  addJournal(draft, `Pre-season: ${finished.title}.`);
  // A goodbye comes before the first chapter, not instead of one.
  const goodbye = finished.id.startsWith("farewell:");
  const next = (draft.preseason ?? 0) + (goodbye ? 0 : 1);
  const event = chapterAt(draft, next);
  if (event) {
    draft.preseason = next;
    startScene(draft, event);
    return draft;
  }
  return beginSeason(draft);
}

/** Pre-season is over: the first week of the season. */
function beginSeason(draft: Save): Save {
  draft.preseason = null;
  draft.scene = null;
  draft.phase = "training";
  pushFeed(draft, weekDivider(draft));
  hearLoans(draft);
  return draft;
}

/** After a goodbye: the person goes, unless the player talked them into staying. */
function settleGoodbye(draft: Save, eventId: string, cast: Partial<Record<Role, string>>): void {
  // Your own farewell: you are the one who has already gone.
  if (eventId.startsWith("farewell:you-go:")) return;
  const leaving = draft.departures.find((entry) => Object.values(cast).includes(entry.key));
  if (leaving) {
    draft.departures = draft.departures.filter((entry) => entry !== leaving);
    tell(draft, letGo(draft, leaving));
    return;
  }
  const role = eventId.split(":")[2] as Role;
  const person = draft.people[cast[role] ?? ""];
  if (person) {
    pushFeed(draft, {
      type: "narration",
      segments: [
        { type: "person", key: person.key, text: person.name },
        { type: "text", text: " is staying." },
      ],
    });
  }
}

function weekDivider(save: Save): FeedItem {
  return { type: "divider", text: `Week ${save.week} · ${weekDate(save.startYear, save.week)}` };
}

/** Step 3: the referee starts the match. */
export function submitKickOff(save: Save): Save {
  if (save.phase !== "match" || !save.match || save.match.kickedOff) return save;
  const draft = copy(save);
  kickOff(draft);
  return draft;
}

/** A decision in the match. */
export function submitMoment(save: Save, optionId: string): Save {
  if (save.phase !== "match" || !save.match) return save;
  const draft = copy(save);
  return playMoment(draft, optionId) ? draft : save;
}

/** From this minute on, further forward or back, and harder or easier. */
export function submitApproach(save: Save, minute: number, to: Approach): Save {
  if (save.phase !== "match") return save;
  const draft = copy(save);
  return changeApproach(draft, minute, to) ? draft : save;
}

/** Has an energy drink, before the match or during it. */
export function submitDrink(save: Save, minute: number): Save {
  if (save.phase !== "match") return save;
  const draft = copy(save);
  return haveDrink(draft, minute) ? draft : save;
}

/** The same, for a shot the player took in 3D. The flight is what there is to watch. */
export function submitShot(
  save: Save,
  optionId: string,
  tried: Tried<Aim>,
): { save: Save; made: Followed<Flight> } | null {
  if (save.phase !== "match" || !save.match) return null;
  const draft = copy(save);
  const made = playShot(draft, optionId, tried);
  return made && { save: draft, made };
}

/** The same, for a tackle timed in 3D. */
export function submitTackle(
  save: Save,
  optionId: string,
  start: number | null,
): { save: Save; tackle: Tackle } | null {
  if (save.phase !== "match" || !save.match) return null;
  const draft = copy(save);
  const tackle = playTackle(draft, optionId, start);
  return tackle && { save: draft, tackle };
}

/** The same, for a cross sent at goal first time in 3D. */
export function submitMeeting(
  save: Save,
  optionId: string,
  tried: Tried<Aim>,
): { save: Save; made: Followed<Header> } | null {
  if (save.phase !== "match" || !save.match) return null;
  const draft = copy(save);
  const made = playMeeting(draft, optionId, tried);
  return made && { save: draft, made };
}

/** The same, for a cross into the player's own box. */
export function submitAerial(
  save: Save,
  optionId: string,
  at: number | null,
): { save: Save; play: Aerial } | null {
  if (save.phase !== "match" || !save.match) return null;
  const draft = copy(save);
  const play = playAerial(draft, optionId, at);
  return play && { save: draft, play };
}

/** The same, for a forward to stop near goal. */
export function submitStop(
  save: Save,
  optionId: string,
  at: number | null,
): { save: Save; play: Stopped } | null {
  if (save.phase !== "match" || !save.match) return null;
  const draft = copy(save);
  const play = playStop(draft, optionId, at);
  return play && { save: draft, play };
}

/** The same, for a cross to send on to a team-mate. */
export function submitLayOff(
  save: Save,
  optionId: string,
  to: Tried<Target>,
): { save: Save; made: Followed<LaidOff> } | null {
  if (save.phase !== "match" || !save.match) return null;
  const draft = copy(save);
  const made = playLayOff(draft, optionId, to);
  return made && { save: draft, made };
}

/** The same, for a corner. */
export function submitCorner(
  save: Save,
  to: Tried<Spot>,
): { save: Save; made: Followed<CornerPlay> } | null {
  if (save.phase !== "match" || !save.match) return null;
  const draft = copy(save);
  const made = playCorner(draft, to);
  return made && { save: draft, made };
}

/** The same, for an attack played in 3D, which stops for the player to choose. */
export function submitOpen(
  save: Save,
  tried: Tried<Decision> | null,
): { save: Save; made: Followed<Attack> } | null {
  if (save.phase !== "match" || !save.match) return null;
  const draft = copy(save);
  const made = playOpen(draft, tried);
  return made && { save: draft, made };
}

/** The same, for a shot faced in goal in 3D. */
export function submitSave(
  save: Save,
  optionId: string,
  dive: Dive | null,
): { save: Save; play: KeeperPlay } | null {
  if (save.phase !== "match" || !save.match) return null;
  const draft = copy(save);
  const play = playSave(draft, optionId, dive);
  return play && { save: draft, play };
}

/** Step 4: the final whistle. Another match may follow in the same week. */
export function submitFullTime(save: Save): Save {
  if (save.phase !== "match" || !save.match || !isFullTime(save.match)) return save;
  const draft = copy(save);
  const report = finishMatch(draft);
  if (!report) return save;
  const cards = afterCards(draft, save.match, isLeagueMatch(save, save.match.fixtureId));
  if (isInternational(save.match)) {
    finishInternational(draft, report, save.national.caps, cards);
    return draft;
  }
  if (isLeagueMatch(save, save.match.fixtureId)) {
    const [home, away] = report.score.split("–").map((goals) => parseInt(goals));
    const ours = report.homeId === draft.clubId ? home! - away! : away! - home!;
    countForMonth(draft, report, ours > 0);
  }
  draft.weekMatches.push(report);
  draft.match = null;
  pushFeed(draft, { type: "match", report });
  liftCup(draft, save.match.fixtureId, report);
  if (cards) pushFeed(draft, { type: "effects", items: [cards] });
  if (save.match.sentOff) toldOff(draft);
  addJournal(draft, resultLine(report, draft.clubId));
  return nextMatch(draft) ? draft : completeWeek(draft);
}

/** What the manager says to somebody who got himself sent off. */
const RED_WORDS = [
  "Go and have your shower. We will talk when I have stopped wanting to.",
  "Ten men ran for you today. Buy them something.",
  "I was not angry about the foul. I was angry that I saw it coming.",
  "You will watch the next one next to me. You will hear what I say about people who watch.",
  "The referee was right. I shouted at him anyway. Now I am telling you: he was right.",
] as const;

function toldOff(draft: Save): void {
  const { coach } = ensurePeople(draft, ["coach"]);
  const fresh = RED_WORDS.filter((line) => !wasHeard(draft, line));
  if (!coach || fresh.length === 0) return;
  const text = createRng(hashSeed(diceSeed(draft), "red", draft.week)).pick(fresh);
  nowHeard(draft, text);
  pushFeed(draft, { type: "speech", who: coach, text });
}

/** Gets the next match of the week ready to kick off. Returns false when there is none. */
function nextMatch(draft: Save): boolean {
  const found = nextFixture(draft);
  if (!found) return false;
  const { fixture, season } = found;
  const bonus =
    (draft.tags.includes("coach-backer") ? 0.15 : 0) +
    (draft.loan ? LOAN_BONUS : 0) +
    // Nobody likes to leave out his captain.
    (isCaptain(draft) ? 0.1 : 0) -
    (draft.tags.includes("coach-doubts") ? 0.15 : 0);
  const selection = selectInvolvement({
    seed: diceSeed(draft),
    fixtureId: fixture.id,
    player: draft.player,
    clubRating: ratingIn(draft.clubStates, draft.clubId),
    injured: draft.injuredUntil >= draft.week,
    suspended: isSuspended(draft, fixture),
    selectionBonus: bonus,
  });
  // Nobody plays against the club that has lent him.
  if (draft.loan && [fixture.home, fixture.away].includes(draft.loan)) {
    Object.assign(selection, { involvement: "left-out", enterMinute: 0 });
  }
  prepareMatch(draft, fixture, season, selection);
  return true;
}

interface SceneResult {
  sceneTitle: string;
  choiceLabel: string;
  risk: "safe" | "balanced" | "risky";
  roll: NonNullable<Save["pending"]>["roll"];
  outcomeText: string;
  changes: string[];
}

/** Trains, then sets up the week's first match if there is one. */
export function afterScene(draft: Save, scene: SceneResult | null): Save {
  const planned = draft.training ?? { focus: "rest", intensity: "balanced" };
  // Nobody trains on an injury: those weeks are for getting better.
  const hurt = draft.injuredUntil >= draft.week;
  const plan: TrainingPlan = hurt ? { focus: "rest", intensity: "balanced" } : planned;
  const boost = (draft.tags.includes("coach-backer") ? 1.2 : 1) * drillBoost(plan.drill);
  const training = trainWeek(
    draft.player,
    plan,
    hashSeed(draft.seed, "train", draft.season, draft.week),
    boost,
    draft.help.includes("physio"),
  );
  draft.player = training.player;
  if (draft.help.includes("cook")) draft.player.energy = Math.min(100, draft.player.energy + 3);
  const changes = [...(scene?.changes ?? [])];
  const focusLabel = TRAINING_FOCUS.find((entry) => entry.id === plan.focus)?.label ?? "Training";
  const intensityLabel = INTENSITIES.find((entry) => entry.id === plan.intensity)?.label ?? "";
  const trainingNote = hurt
    ? "Recovery"
    : plan.focus === "rest"
      ? focusLabel
      : `${focusLabel}, ${intensityLabel.toLowerCase()}${plan.drill === undefined ? "" : ` · the drill ${plan.drill ? "came off" : "did not come off"}`}`;
  pushFeed(draft, { type: "training", note: trainingNote, gains: training.gains });
  if (training.injuredWeeks > 0) {
    draft.injuredUntil = Math.max(draft.injuredUntil, draft.week + training.injuredWeeks - 1);
    const note = `Injured in training for ${training.injuredWeeks} ${training.injuredWeeks === 1 ? "week" : "weeks"}`;
    changes.push(note);
    pushFeed(draft, { type: "effects", items: [note] });
  }
  draft.pending = {
    trainingNote,
    trainingGains: training.gains,
    sceneTitle: scene?.sceneTitle ?? null,
    choiceLabel: scene?.choiceLabel ?? null,
    risk: scene?.risk ?? null,
    roll: scene?.roll ?? null,
    outcomeText: scene?.outcomeText ?? "",
    changes,
  };
  draft.scene = null;
  if (scene) addJournal(draft, `${scene.sceneTitle}: ${scene.choiceLabel}.`);
  return nextMatch(draft) ? draft : completeWeek(draft);
}

/** What the manager says to somebody he has no place for: in the summer, and in January. */
const NO_PLACE = {
  summer: [
    "You are not ready for this team, and you will not get ready by watching it. I am finding you a club.",
    "I have twenty-five players in front of you. Go and play somewhere, and come back as one of them.",
    "I like what I see in training. It is not enough here yet. Somebody will ring, and I would listen.",
  ],
  winter: [
    "Half a season without a match is half a season lost. I have told people that you can be borrowed.",
    "I cannot give you matches. Somebody else can, and only until the summer.",
  ],
} as const;

/** A club that has no use for the player yet finds him another, for as long as the window is open. */
function hearLoans(draft: Save): void {
  if (!askForLoan(draft)) return;
  const winter = draft.week >= WINTER_WINDOW.from;
  const fresh = NO_PLACE[winter ? "winter" : "summer"].filter((line) => !wasHeard(draft, line));
  // He says it once a window. After that the clubs speak for themselves.
  if (fresh.length === 0 || draft.week !== (winter ? WINTER_WINDOW.from : 1)) return;
  const { coach } = ensurePeople(draft, ["coach"]);
  if (!coach) return;
  const text = createRng(hashSeed(draft.seed, "no-place", draft.season, draft.week)).pick(fresh);
  nowHeard(draft, text);
  pushFeed(draft, { type: "speech", who: coach, text });
}

/** Answers the club that has asked for the player on loan. */
export function answerLoan(save: Save, goes: boolean): Save {
  const to = save.loanBid;
  if (!to || save.phase !== "training") return save;
  const draft = copy(save);
  draft.loanBid = null;
  if (!goes) return draft;
  moveClub(draft, to, true);
  // Whoever was leaving the old club is no longer the player's goodbye to say.
  draft.departures = [];
  pushFeed(draft, {
    type: "narration",
    segments: [
      { type: "text", text: "You join " },
      { type: "club", id: to, text: getClub(to).name },
      { type: "text", text: " on loan until the summer." },
    ],
  });
  return draft;
}

/** Records the week and shows its result. */
function completeWeek(draft: Save): Save {
  const pending = draft.pending;
  const lines = draft.week <= draft.injuredUntil ? QUIET_INJURED_LINES : QUIET_WEEK_LINES;
  const fresh = lines.filter((line) => !wasHeard(draft, line));
  const quietLine = createRng(hashSeed(draft.seed, "quiet", draft.season, draft.week)).pick(
    fresh.length > 0 ? fresh : lines,
  );
  draft.lastResult = {
    week: draft.week,
    trainingNote: pending?.trainingNote ?? "",
    trainingGains: pending?.trainingGains ?? [],
    sceneTitle: pending?.sceneTitle ?? null,
    choiceLabel: pending?.choiceLabel ?? null,
    risk: pending?.risk ?? null,
    roll: pending?.roll ?? null,
    outcomeText: pending?.outcomeText || quietLine,
    changes: pending?.changes ?? [],
    matches: draft.weekMatches,
  };
  if (draft.weekMatches.length === 0 && !pending?.sceneTitle) {
    if (fresh.length > 0) nowHeard(draft, quietLine);
    pushFeed(draft, { type: "narration", segments: [{ type: "text", text: quietLine }] });
  }
  draft.weekMatches = [];
  draft.pending = null;
  draft.match = null;
  draft.scene = null;
  draft.phase = "result";
  leaveOpen(draft);
  return draft;
}

/** What the week was like, so people know what to talk about. */
function moodsOf(save: Save): Mood[] {
  const moods: Mood[] = [];
  const match = save.lastResult?.matches.at(-1);
  if (match) {
    if (match.goals > 0) moods.push("scored");
    if (match.involvement === "unused") moods.push("benched");
    // Only someone who played is told how it went.
    if (match.involvement === "started" || match.involvement === "substitute") {
      const mine = match.homeId === save.clubId;
      const [home = 0, away = 0] = (match.score.split(" ")[0] ?? "").split("–").map(Number);
      const margin = mine ? home - away : away - home;
      moods.push(margin > 0 ? "won" : margin < 0 ? "lost" : "drew");
    }
  }
  if (save.injuredUntil >= save.week) moods.unshift("injured");
  if (save.player.energy < 40) moods.push("tired");
  if (isTransferWindow(save.week)) moods.push("window");
  return moods;
}

/** Someone new is asked other things than someone who has seen it all. */
function stageOf(save: Save): Stage | undefined {
  if (save.player.age >= 31) return "veteran";
  if (isNewHere(save) && save.week <= 15) return "new";
  return save.player.age <= 20 ? "young" : undefined;
}

/** Weeks before the same person gets in touch again: from around the player, and from the past. */
const SPOKE_REST = { around: 4, past: 14 };

const weeksSinceSpoke = (save: Save, { spokeAt }: PersonRecord): number =>
  spokeAt === undefined ? Infinity : save.season * SEASON_WEEKS + save.week - spokeAt;

/** When a club makes up its mind about somebody whose contract ends in the summer. */
const CONTRACT_WEEK = 24;

function talkAboutContract(draft: Save): void {
  if (draft.week !== CONTRACT_WEEK || draft.loan || !isEnding(draft)) return;
  const { agent } = ensurePeople(draft, ["agent"]);
  if (isWanted(draft)) {
    // Nobody hears the same talk twice in a career: without one, the offer comes in the summer.
    const talk = eligibleEvents(draft).find(({ requires }) => requires?.contractEnding);
    if (talk && draft.scheduled.length < 50) {
      const at = { week: draft.week + 2, cast: {}, clubId: draft.clubId };
      draft.scheduled.push({ eventId: talk.id, ...at });
    }
  } else if (agent) {
    const text = "Your contract ends in the summer and they have not rung me. I rang them. Pack.";
    pushFeed(draft, { type: "speech", who: agent, text });
  }
}

/** Hires somebody the player pays himself, or lets him go. */
export function setHelp(save: Save, id: HelpId, wanted: boolean): Save {
  if (wanted === save.help.includes(id) || (wanted && !canHire(save, id))) return save;
  const draft = copy(save);
  draft.help = wanted ? [...draft.help, id] : draft.help.filter((other) => other !== id);
  return draft;
}

/** Now and then someone gets in touch between weeks. */
function addChatter(draft: Save): void {
  const rng = createRng(hashSeed(draft.seed, "chatter", draft.season, draft.week));
  if (!rng.chance(0.75)) return;
  const everyone = Object.values(draft.people);
  const around = everyone.filter(
    (person) =>
      person.status !== "retired" &&
      (person.clubId
        ? person.clubId === draft.clubId
        : holderKey(draft, person.role) === person.key) &&
      // Not someone met only once, and not someone from before.
      (person.role !== "partner" || draft.tags.includes("has-partner")),
  );
  const heard = (text: string) => wasHeard(draft, text);
  const say = (person: PersonRecord, text: string) => {
    nowHeard(draft, text);
    person.spokeAt = draft.season * SEASON_WEEKS + draft.week;
    pushFeed(draft, { type: "speech", who: person.key, text });
  };
  // Now and then it is someone from a past dressing room who still thinks well of you.
  const old = everyone.filter(
    (person) =>
      person.metAt &&
      !around.includes(person) &&
      relationshipOf(draft, person.key) >= 15 &&
      weeksSinceSpoke(draft, person) >= SPOKE_REST.past,
  );
  if (old.length > 0 && rng.chance(0.2)) {
    const person = rng.pick(old);
    const past = {
      stayed: person.status !== "retired" && person.clubId === person.metAt,
      behind: person.metAt === draft.clubId,
      retired: person.status === "retired",
    };
    const text = pastLine(rng, past, heard);
    if (text) return say(person, text);
  }
  // A mix of moods keeps the same person from always saying the same kind of thing.
  const moods = rng.shuffle(moodsOf(draft)).slice(0, 2);
  // Nobody writes every week.
  const speakers = around.filter(
    (person) =>
      weeksSinceSpoke(draft, person) >= SPOKE_REST.around &&
      !(person.role === "parent" && draft.tags.includes(FORGETS_TAG)),
  );
  const line = chatter(around, moods, draft.tags, rng, {
    stage: stageOf(draft),
    heard,
    speakers,
    peopleSeed: draft.peopleSeed,
  });
  if (line) say(draft.people[line.person.key]!, line.text);
}

/** Tells the player that the list of penalty or free-kick takers has changed. */
function tellTakers(draft: Save): boolean {
  const news = reviewTakers(draft);
  if (!news) return false;
  const { coach } = ensurePeople(draft, ["coach"]);
  if (coach) pushFeed(draft, { type: "speech", who: coach, text: news.text });
  pushFeed(draft, { type: "effects", items: [takerNote(news)] });
  return true;
}

/** The same for the armband. */
function tellArmband(draft: Save): boolean {
  if (draft.injuredUntil >= draft.week || draft.week >= SEASON_WEEKS) return false;
  const news = reviewArmband(draft, !captainIsNeeded(draft));
  if (!news) return false;
  const { coach } = ensurePeople(draft, ["coach"]);
  if (coach) pushFeed(draft, { type: "speech", who: coach, text: news.text });
  pushFeed(draft, { type: "effects", items: [armbandNote(news.armband)] });
  const step = { none: -4, vice: 2, captain: 5 }[news.armband];
  draft.player.reputation = clampTo100(draft.player.reputation + step);
  draft.player.morale = clampTo100(draft.player.morale + step * 2);
  return true;
}

const clampTo100 = (value: number): number => Math.max(0, Math.min(100, value));

/** The player of the month, and the first prize of his own. */
function tellMonth(draft: Save): void {
  const news = closeMonth(draft);
  if (!news) return;
  if (news.won) honour(draft, "star", news.title, news.text);
  else pushFeed(draft, { type: "narration", segments: [{ type: "text", text: news.text }] });
  const { player, scheduled } = draft;
  player.reputation = clampTo100(player.reputation + (news.won ? 3 : 1));
  player.morale = clampTo100(player.morale + (news.won ? 8 : 2));
  const eventId = MONTH_PRIZE.id;
  if (!news.won || draft.everSeen.includes(eventId) || scheduled.length >= 50) return;
  if (!scheduled.some((entry) => entry.eventId === eventId)) {
    scheduled.push({ eventId, week: draft.week + 1, cast: {} });
  }
}

/**
 * Step 5: carry on. After some weeks club football stops for the national teams, and the
 * next week only comes once the player is back. After week 40 the season ends.
 */
export function nextWeek(save: Save): Save {
  if (save.phase !== "result") return save;
  const draft = copy(save);
  if (draft.national.camp) {
    carryOnAway(draft);
    if (draft.national.camp) return draft;
  } else {
    const window = breakAfter(draft);
    if (window && nameSquad(draft, window)) return draft;
  }
  takeSteps(draft);
  tellMonth(draft);
  if (!tellTakers(draft) && !tellArmband(draft)) addChatter(draft);
  const broke = payWeek(draft);
  if (broke) pushFeed(draft, { type: "effects", items: [broke] });
  talkAboutContract(draft);
  tellPeer(draft);
  draft.week += 1;
  draft.training = null;
  if (draft.week > SEASON_WEEKS) {
    endSeason(draft);
  } else {
    draft.phase = "training";
    pushFeed(draft, weekDivider(draft));
    if (draft.week === WINTER_WINDOW.from) winterDepartures(draft, draft.week);
    if (draft.week === MID_SEASON) {
      tell(draft, midSeasonSackings(draft, seasonFor(draft, MID_SEASON - 1)));
    }
    hearLoans(draft);
  }
  return draft;
}

/** The player hears where his rival has gone. */
function tellPeer(draft: Save): void {
  const to = peerNews(draft);
  if (to) pushFeed(draft, { type: "transfer", who: PEER_KEY, label: "Your career rival", to });
}

/** Puts the player's own news in the story and keeps the rest for the news panel. */
function tell(draft: Save, changes: Changes): void {
  for (const move of changes.moves.slice(0, 6)) {
    pushFeed(draft, { type: "transfer", ...move });
  }
  for (const line of changes.personal.slice(0, 6)) {
    pushFeed(draft, { type: "narration", segments: [{ type: "text", text: line }] });
  }
  if (changes.world.length > 0) draft.worldNews = changes.world.slice(0, 8);
}

const YOUNG_PLAYER = "Young Player of the Season";

/** Records the season, hands out honours and finds who wants the player next. */
function endSeason(draft: Save): void {
  const summary = seasonSummary(draft);
  const average = draft.stats.rated > 0 ? draft.stats.ratingTotal / draft.stats.rated : 0;
  const played = draft.stats.appearances > 0;
  let lifted = false;
  const add = (name: string, kind: "team" | "individual") => {
    draft.trophies.push({ season: summary.season, name, kind });
    lifted ||= kind === "team";
  };
  const season = seasonFor(draft, SEASON_WEEKS);
  const next = nextWorld(season, draft.clubStates, setupOf(draft).seed);
  const up =
    summary.movement === "Promoted"
      ? `Promoted to the ${leagueName(clubIn(next.clubs, draft.clubId))}`
      : undefined;

  if (played && summary.position === 1) {
    const title = `${summary.divisionName} champions`;
    add(title, "team");
    honour(draft, "trophy", title, up);
  } else if (up) honour(draft, "promotion", up);
  for (const competition of summary.competitions) {
    // The team lifted it at the final: see `liftCup`.
    if (played && isHonour(competition.name) && competition.result === "Winners") {
      add(`${competition.name} winners`, "team");
    }
  }
  if (draft.player.age <= 21 && draft.stats.appearances >= 10 && average >= 7) {
    add(`${YOUNG_PLAYER} (${summary.divisionName})`, "individual");
    honour(draft, "star", YOUNG_PLAYER, summary.divisionName);
  }

  draft.history.push({
    season: summary.season,
    clubId: draft.clubId,
    division: draft.clubStates[draft.clubId]?.division ?? 2,
    position: summary.position,
    appearances: draft.stats.appearances,
    goals: draft.stats.goals,
    assists: draft.stats.assists,
    average: Math.round(average * 100) / 100,
    ...(draft.loan ? { loan: true } : {}),
  });
  if (draft.history.length > 40) draft.history.shift();

  const club = clubIn(draft.clubStates, draft.clubId);
  const league = leagueIdOf(club);
  const { leagueGoals } = draft.stats;
  if (leagueGoals > 0 && season.tables[league] && leagueGoals >= topScorer(draft, season, league)) {
    const won = `${summary.divisionName}, ${leagueGoals} goals`;
    add(`${GOLDEN_BOOT} (${won})`, "individual");
    honour(draft, "boot", GOLDEN_BOOT, won);
  }
  takeSteps(draft);
  closePeerSeason(draft);
  // A gala the player missed has a winner all the same.
  nameWinner(draft);
  rankSeason(draft, season);

  draft.offers = transferOffers(
    setupOf(draft).seed,
    ownClub(draft),
    next.clubs,
    {
      overall: overallRating(draft.player),
      averageRating: average,
      appearances: draft.stats.appearances,
      reputation: draft.player.reputation,
      // Their age when the new season starts.
      age: draft.player.age + 1,
    },
    { free: isEnding(draft), stranded: !mayStay(draft) },
  );
  const age = draft.player.age + 1;
  const home = ownClub(draft);
  draft.loanOffers =
    mayGoOnLoan(draft, { age }) && !isOutside(next.clubs, home)
      ? loanClubs(draft, next.clubs, age, draft.offers)
      : [];
  if (isCaptain(draft) && lifted) {
    const text = "You were the first to lift it. Your arms can still feel how heavy it was.";
    pushFeed(draft, { type: "narration", segments: [{ type: "text", text }] });
  }
  draft.phase = "done";
  pushFeed(draft, { type: "divider", text: "End of the season" });
}

const AGENT_STOPS_AT = 68;

/** Age costs speed and strength from 31, and more from 34. */
function grownOlder(draft: Save): void {
  const player = draft.player;
  player.age += 1;
  if (player.age >= 31) {
    const loss = player.age >= 34 ? 2 : 1;
    player.attributes.pace = Math.max(1, player.attributes.pace - loss);
    player.attributes.strength = Math.max(1, player.attributes.strength - 1);
  }
  player.energy = 90;
  player.form = 0;
  player.morale = Math.max(55, player.morale);
  for (const person of Object.values(draft.people)) {
    person.age += 1;
    // National team managers and captains do not go on for ever either.
    if (NATIONAL_ROLES.includes(person.role) && holderKey(draft, person.role) !== person.key) {
      person.status = "retired";
    }
  }
  const agent = draft.people[holderKey(draft, "agent")];
  if (agent && agent.age >= AGENT_STOPS_AT) changeAgent(draft);
}

/** Tags that only describe the season just gone. */
const SEASON_TAGS = [
  "injured-recently",
  "seen-as-disloyal",
  "coach-doubts",
  "mocked",
  "dating-someone",
  "nt-penalties",
];

/**
 * The summer: clubs go up and down, Europe is decided by the tables, and the player
 * stays or takes one of the offers.
 */
export function startNextSeason(save: Save, clubId: string): Save {
  if (save.phase !== "done" || save.player.age + 1 >= RETIRE_AT) return save;
  const home = ownClub(save);
  const loan = save.loanOffers.includes(clubId);
  if (clubId !== home && !loan && !save.offers.includes(clubId)) return save;
  if (clubId === home && !mayStay(save)) return save;
  const finished = seasonFor(save, SEASON_WEEKS);
  const next = nextWorld(finished, save.clubStates, setupOf(save).seed);
  // A club that has left the leagues has no season to play.
  if (isOutside(next.clubs, clubId)) return save;
  const draft = copy(save);
  draft.season += 1;
  draft.startYear += 1;
  draft.week = 1;
  draft.clubStates = next.clubs;
  draft.europe = next.europe;
  draft.invited = next.invited;
  draft.oldOrder = false;
  draft.extraTime = true;
  forgetYellows(draft);
  // Whoever stays without a new contract keeps the one he has.
  if (!loan && (clubId !== home || isEnding(save))) draft.contract = termsFrom(save, clubId);
  // Whoever stays at the club that had him on loan is now either its own player, or not.
  draft.loan = loan ? home : null;
  draft.weekMatches = [];
  draft.overrides = {};
  draft.national = { ...draft.national, seasonCaps: 0, played: 0, camp: null, overrides: {} };
  draft.offers = [];
  draft.loanOffers = [];
  draft.loanBid = null;
  draft.loanAsked = [];
  draft.month = newMonth();
  draft.seenEvents = [];
  // Storylines carry on over the summer. A first date that never happened does not.
  draft.scheduled = draft.scheduled
    .filter((entry) => !FIRST_DATES.includes(entry.eventId))
    .map((entry) => ({ ...entry, week: entry.week - SEASON_WEEKS }));
  draft.injuredUntil = 0;
  draft.recentRatings = [];
  draft.lastResult = null;
  draft.training = null;
  // A first date that never happened before the summer is let go.
  if (draft.tags.includes("dating-someone")) draft.partnerCount += 1;
  draft.tags = draft.tags.filter((tag) => !SEASON_TAGS.includes(tag));
  draft.stats = {
    appearances: 0,
    starts: 0,
    goals: 0,
    assists: 0,
    minutes: 0,
    leagueGoals: 0,
    ratingTotal: 0,
    rated: 0,
  };
  grownOlder(draft);
  peerSummer(draft, clubId);

  pushFeed(draft, {
    type: "divider",
    text: `Pre-season · ${seasonLabel(draft.startYear)} · age ${draft.player.age}`,
  });
  const news = [
    ...(next.promoted.includes(save.clubId) ? ["go up"] : []),
    ...(next.relegated.includes(save.clubId) ? ["go down"] : []),
  ];
  if (news.length > 0) {
    pushFeed(draft, {
      type: "narration",
      segments: [
        { type: "club", id: save.clubId, text: getClub(save.clubId).name },
        { type: "text", text: ` ${news[0]} a division.` },
      ],
    });
  }
  if (clubId !== draft.clubId) {
    moveClub(draft, clubId, loan);
    const back = clubId === home;
    pushFeed(draft, {
      type: "narration",
      segments: [
        { type: "text", text: loan ? "You join " : back ? "You go back to " : "You sign for " },
        { type: "club", id: clubId, text: getClub(clubId).name },
        { type: "text", text: loan ? " on loan for the season." : "." },
      ],
    });
  }
  tellPeer(draft);
  const stayed = clubId === save.clubId;
  if (stayed) reviewShirt(draft);
  const farewellTo = stayed ? null : closestAt(save, save.clubId);
  // Departures agreed during the season only get a goodbye if the player is still there.
  tell(draft, summerTurnover(draft, finished, save.clubStates, stayed));
  inviteToGala(draft);
  draft.preseason = 0;
  const leaving = draft.departures[0];
  const parting = farewellTo && goodbyeTo(draft, "you-go", farewellTo.role);
  if (leaving) {
    startScene(draft, goodbyeTo(draft, leaving.reason, leaving.role), {
      [leaving.role]: leaving.key,
    });
  } else if (parting && !draft.everSeen.includes(parting.id)) {
    startScene(draft, parting, { [farewellTo!.role]: farewellTo!.key });
  } else {
    const event = returning(draft);
    if (!event) {
      const quiet = createRng(hashSeed(draft.seed, "summer", draft.season));
      pushFeed(draft, {
        type: "narration",
        segments: [{ type: "text", text: quiet.pick(QUIET_SUMMER_LINES) }],
      });
      return beginSeason(draft);
    }
    startScene(draft, event);
  }
  return draft;
}

/** Who at a club the player is closest to, and so says goodbye to. */
function closestAt(save: Save, clubId: string): { key: string; role: Role } | null {
  const [first] = Object.values(save.people)
    .filter(
      (person) =>
        person.clubId === clubId &&
        person.status !== "retired" &&
        ["captain", "friend", "coach", "rival"].includes(person.role),
    )
    .sort((a, b) => relationshipOf(save, b.key) - relationshipOf(save, a.key));
  return first ? { key: first.key, role: first.role } : null;
}

export function canRetire(save: Save): boolean {
  return save.phase === "done" && save.player.age >= RETIRE_FROM;
}

export function mustRetire(save: Save): boolean {
  return save.player.age + 1 >= RETIRE_AT;
}

/** Hangs up the boots. */
export function retire(save: Save): Save {
  if (!canRetire(save)) return save;
  const draft = copy(save);
  draft.phase = "retired";
  draft.offers = [];
  nameWinner(draft);
  pushFeed(draft, {
    type: "narration",
    segments: [
      { type: "text", text: `You retire at ${draft.player.age}. What a way to spend it.` },
    ],
  });
  return draft;
}
