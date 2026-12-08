import { isTransferWindow, SEASON_WEEKS, seasonLabel, weekDate } from "./calendar";
import {
  buildTable,
  fixturesInWeek,
  type Fixture,
  type MatchResult,
  type Season,
  type TableRow,
} from "./competitions";
import { chatter, PLAYER_LINES, reaction, type Mood } from "./dialogue";
import { QUIET_WEEK_LINES, getEvent, type StoryEvent } from "./events";
import { selectInvolvement } from "./match";
import { finishMatch, isFullTime, kickOff, playMoment, prepareMatch } from "./matchplay";
import type { Role } from "./people";
import { PRESEASON } from "./preseason";
import {
  INTENSITIES,
  TRAINING_FOCUS,
  createPlayer,
  trainWeek,
  type CreationChoices,
  type TrainingPlan,
} from "./player";
import { createRng, hashSeed } from "./rng";
import { clubFixture, competitionName, roundName, seasonFor } from "./seasonData";
import {
  FEED_LIMIT,
  SAVE_VERSION,
  type FeedItem,
  type MatchReport,
  type PersonRecord,
  type Save,
} from "./state";
import {
  buildCast,
  pickScene,
  relationshipOf,
  renderSegments,
  renderText,
  resolveChoice,
} from "./story";
import {
  chooseQualifiers,
  clubsInDivision,
  divisionId,
  divisionName,
  getClub,
  type CountryId,
} from "./world";

export { clubFixture } from "./seasonData";

export const START_YEAR = 2026;

/** Starts a new career with pre-season. The same seed, choices and club give the same game. */
export function newGame(choices: CreationChoices, clubId: string, seed: number): Save {
  const club = getClub(clubId);
  const draft: Save = {
    version: SAVE_VERSION,
    seed,
    startYear: START_YEAR,
    week: 1,
    phase: "scene",
    preseason: 0,
    feed: [],
    feedTotal: 0,
    clubId: club.id,
    clubs: [{ clubId: club.id, fromWeek: 1 }],
    player: createPlayer(choices, seed),
    qualifiers: chooseQualifiers(),
    people: {},
    relationships: {},
    tags: [],
    seenEvents: [],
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
      ratingTotal: 0,
      rated: 0,
    },
    pending: null,
    match: null,
    overrides: {},
    lastResult: null,
    trophies: [],
    journal: [],
  };
  pushFeed(
    draft,
    { type: "divider", text: `Pre-season · July ${START_YEAR}` },
    {
      type: "narration",
      segments: [
        { type: "text", text: "You are 17, and " },
        { type: "club", id: club.id, text: club.name },
        {
          type: "text",
          text: " have offered you a place. Before a ball is kicked, there are people to meet.",
        },
      ],
    },
  );
  startScene(draft, PRESEASON[0] as StoryEvent);
  return draft;
}

function pushFeed(draft: Save, ...items: FeedItem[]): void {
  draft.feed.push(...items);
  draft.feedTotal += items.length;
  if (draft.feed.length > FEED_LIMIT) draft.feed.splice(0, draft.feed.length - FEED_LIMIT);
}

/** Puts a scene on screen: its people are met and its lines join the story. */
function startScene(draft: Save, event: StoryEvent): void {
  const cast = buildCast(draft, event);
  draft.scene = { eventId: event.id, cast };
  draft.phase = "scene";
  pushFeed(draft, { type: "title", text: event.title });
  event.lines.forEach((line, index) => {
    const segments = renderSegments(line.text, draft, cast, [event.id, index]);
    const key = line.who ? cast[line.who] : undefined;
    if (key) {
      pushFeed(draft, {
        type: "speech",
        who: key,
        text: segments.map((segment) => segment.text).join(""),
      });
    } else pushFeed(draft, { type: "narration", segments });
  });
}

function copy(save: Save): Save {
  return structuredClone(save);
}

export function scoreText(fixture: Fixture, result: MatchResult): string {
  const home = getClub(fixture.home).name;
  const away = getClub(fixture.away).name;
  const pens = result.penalties
    ? ` (${result.penalties.home}–${result.penalties.away} on penalties)`
    : "";
  return `${home} ${result.home}–${result.away} ${away}${pens}`;
}

/** What is on this week: for the screen before the week is played. */
export function weekPreview(save: Save): {
  date: string;
  season: string;
  transferWindow: boolean;
  match: {
    competition: string;
    round: string;
    home: string;
    away: string;
    homeId: string;
    awayId: string;
  } | null;
} {
  const found = clubFixture(save, save.week);
  return {
    date: weekDate(save.startYear, save.week),
    season: seasonLabel(save.startYear),
    transferWindow: isTransferWindow(save.week),
    match: found
      ? {
          competition: competitionName(found.season, found.fixture),
          round: roundName(found.season, found.fixture),
          home: getClub(found.fixture.home).name,
          away: getClub(found.fixture.away).name,
          homeId: found.fixture.home,
          awayId: found.fixture.away,
        }
      : null,
  };
}

/** The scene waiting for a choice. Its lines are already in the story. */
export function currentScene(save: Save): { event: StoryEvent } | null {
  if (!save.scene) return null;
  const event = getEvent(save.scene.eventId);
  return event ? { event } : null;
}

/** Step 1: plan the week's training. Moves on to the scene, or plays the quiet week. */
export function submitTraining(save: Save, plan: TrainingPlan): Save {
  if (save.phase !== "training") return save;
  const draft = copy(save);
  draft.training = plan;
  const eventId = pickScene(draft);
  const event = eventId ? getEvent(eventId) : undefined;
  if (event) {
    draft.seenEvents.push(event.id);
    startScene(draft, event);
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
    text: renderText(said, draft, cast, [event.id, "reply"]),
    risk: option.risk,
  });
  const outcome = resolveChoice(draft, event, option, cast);
  pushFeed(
    draft,
    { type: "roll", roll: outcome.roll },
    { type: "narration", segments: [{ type: "text", text: outcome.text }] },
  );
  // The person it was aimed at answers, unless the outcome already quotes someone.
  const key = (option.role ? cast[option.role] : undefined) ?? cast[event.roles[0] as Role];
  const person = key ? draft.people[key] : undefined;
  if (person && !outcome.text.includes("“")) {
    const rng = createRng(hashSeed(draft.seed, "reaction", draft.week, event.id));
    pushFeed(draft, {
      type: "speech",
      who: person.key,
      text: reaction(person, outcome.roll.tier, relationshipOf(draft, person.key), rng),
    });
  }
  if (outcome.notes.length > 0) pushFeed(draft, { type: "effects", items: outcome.notes });

  if (draft.preseason !== null) return nextChapter(draft, event);
  return afterScene(draft, {
    sceneTitle: event.title,
    choiceLabel: option.label,
    risk: option.risk,
    roll: outcome.roll,
    outcomeText: outcome.text,
    changes: outcome.notes,
  });
}

/** Moves to the next pre-season chapter, or starts the season. */
function nextChapter(draft: Save, finished: StoryEvent): Save {
  addJournal(draft, `Pre-season: ${finished.title}.`);
  const next = (draft.preseason ?? 0) + 1;
  const event = PRESEASON[next];
  if (event) {
    draft.preseason = next;
    startScene(draft, event);
    return draft;
  }
  draft.preseason = null;
  draft.scene = null;
  draft.phase = "training";
  pushFeed(draft, weekDivider(draft));
  return draft;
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

/** Step 4: the final whistle. */
export function submitFullTime(save: Save): Save {
  if (save.phase !== "match" || !save.match || !isFullTime(save.match)) return save;
  const draft = copy(save);
  const report = finishMatch(draft);
  return report ? completeWeek(draft, report) : save;
}

interface SceneResult {
  sceneTitle: string;
  choiceLabel: string;
  risk: "safe" | "balanced" | "risky";
  roll: NonNullable<Save["pending"]>["roll"];
  outcomeText: string;
  changes: string[];
}

function addJournal(draft: Save, text: string): void {
  draft.journal.push({ week: draft.week, text });
  if (draft.journal.length > 120) draft.journal.splice(0, draft.journal.length - 120);
}

/** Trains, then sets up the week's match if there is one. */
function afterScene(draft: Save, scene: SceneResult | null): Save {
  const plan = draft.training ?? { focus: "rest", intensity: "balanced" };
  const boost = draft.tags.includes("coach-backer") ? 1.2 : 1;
  const training = trainWeek(draft.player, plan, hashSeed(draft.seed, "train", draft.week), boost);
  draft.player = training.player;
  const changes = [...(scene?.changes ?? [])];
  const focusLabel = TRAINING_FOCUS.find((entry) => entry.id === plan.focus)?.label ?? "Training";
  const intensityLabel = INTENSITIES.find((entry) => entry.id === plan.intensity)?.label ?? "";
  const trainingNote =
    plan.focus === "rest" ? focusLabel : `${focusLabel}, ${intensityLabel.toLowerCase()}`;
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

  const found = clubFixture(draft, draft.week);
  if (!found) return completeWeek(draft, null);
  const { fixture, season } = found;
  const bonus =
    (draft.tags.includes("coach-backer") ? 0.15 : 0) -
    (draft.tags.includes("coach-doubts") ? 0.15 : 0);
  const selection = selectInvolvement({
    seed: draft.seed,
    fixtureId: fixture.id,
    player: draft.player,
    clubRating: getClub(draft.clubId).rating,
    injured: draft.injuredUntil >= draft.week,
    selectionBonus: bonus,
  });
  prepareMatch(draft, fixture, season, selection);
  return draft;
}

/** Records the week and shows its result. */
function completeWeek(draft: Save, report: MatchReport | null): Save {
  const pending = draft.pending;
  const quietLine = createRng(hashSeed(draft.seed, "quiet", draft.week)).pick(QUIET_WEEK_LINES);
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
    matches: report ? [report] : [],
  };
  if (pending?.sceneTitle) addJournal(draft, `${pending.sceneTitle}: ${pending.choiceLabel}.`);
  if (report) {
    pushFeed(draft, { type: "match", report });
    const mine = report.homeId === draft.clubId;
    const [homeGoals = 0, awayGoals = 0] = (report.score.split(" ")[0] ?? "")
      .split("–")
      .map(Number);
    const goalsFor = mine ? homeGoals : awayGoals;
    const goalsAgainst = mine ? awayGoals : homeGoals;
    const verb = goalsFor > goalsAgainst ? "Won" : goalsFor < goalsAgainst ? "Lost" : "Drew";
    addJournal(draft, `${verb} ${goalsFor}–${goalsAgainst} in the ${report.competition}.`);
  } else if (!pending?.sceneTitle) {
    pushFeed(draft, { type: "narration", segments: [{ type: "text", text: quietLine }] });
  }
  draft.pending = null;
  draft.match = null;
  draft.scene = null;
  draft.phase = "result";
  return draft;
}

/** What the week was like, so people know what to talk about. */
function moodsOf(save: Save): Mood[] {
  const moods: Mood[] = [];
  const match = save.lastResult?.matches[0];
  if (match) {
    if (match.goals > 0) moods.push("scored");
    if (match.involvement === "unused") moods.push("benched");
    const mine = match.homeId === save.clubId;
    const [home = 0, away = 0] = (match.score.split(" ")[0] ?? "").split("–").map(Number);
    const margin = mine ? home - away : away - home;
    moods.push(margin > 0 ? "won" : margin < 0 ? "lost" : "drew");
  }
  if (save.injuredUntil >= save.week) moods.unshift("injured");
  if (save.player.energy < 40) moods.push("tired");
  if (isTransferWindow(save.week)) moods.push("window");
  return moods;
}

/** Now and then someone gets in touch between weeks. */
function addChatter(draft: Save): void {
  const rng = createRng(hashSeed(draft.seed, "chatter", draft.week));
  if (!rng.chance(0.75)) return;
  const around = Object.values(draft.people).filter(
    (person) => !person.clubId || person.clubId === draft.clubId,
  );
  // A mix of moods keeps the same person from always saying the same kind of thing.
  const moods = rng.shuffle(moodsOf(draft)).slice(0, 2);
  const line = chatter(around, moods, draft.tags, rng);
  if (line) pushFeed(draft, { type: "speech", who: line.person.key, text: line.text });
}

/** Step 5: carry on to the next week. After week 40 the season ends. */
export function nextWeek(save: Save): Save {
  if (save.phase !== "result") return save;
  const draft = copy(save);
  addChatter(draft);
  draft.week += 1;
  draft.training = null;
  if (draft.week > SEASON_WEEKS) {
    awardSeasonHonours(draft);
    draft.phase = "done";
    pushFeed(draft, { type: "divider", text: "End of the season" });
  } else {
    draft.phase = "training";
    pushFeed(draft, weekDivider(draft));
  }
  return draft;
}

/** A club's cup and continental campaigns so far, and what comes next. */
export function competitionRuns(
  save: Save,
): { name: string; matches: { round: string; text: string; won: boolean }[]; status: string }[] {
  const playedThrough = save.phase === "result" ? save.week : save.week - 1;
  const season = seasonFor(save, Math.max(0, Math.min(SEASON_WEEKS, playedThrough)));
  const club = getClub(save.clubId);
  const ids = [`cup-${club.country}`];
  if (save.qualifiers.main.includes(club.id)) ids.push("continental-main");
  if (save.qualifiers.shield.includes(club.id)) ids.push("continental-shield");
  return ids.flatMap((id) => {
    const knockout = season.knockouts[id];
    const definition = knockout?.definition;
    if (!knockout || !definition) return [];
    const matches = knockout.rounds.flatMap((round) =>
      round
        .filter((fixture) => fixture.home === club.id || fixture.away === club.id)
        .flatMap((fixture) => {
          const result = season.results[fixture.id];
          return result
            ? [
                {
                  round: definition.roundNames[fixture.round] ?? "Round",
                  text: scoreText(fixture, result),
                  won: result.winner === club.id,
                },
              ]
            : [];
        }),
    );
    const out = matches.some((match) => !match.won);
    const nextRound = knockout.rounds.length;
    const nextWeekOfRound = definition.roundWeeks[nextRound];
    const status =
      knockout.winner === club.id
        ? "Winners"
        : out
          ? "Knocked out"
          : nextWeekOfRound
            ? `Next round: week ${nextWeekOfRound}`
            : "Finished";
    return [{ name: definition.name, matches, status }];
  });
}

export interface CompetitionOutcome {
  name: string;
  /** For example "Winner" or "Out in the Quarter-final". */
  result: string;
}

export interface SeasonSummary {
  season: string;
  divisionName: string;
  position: number;
  clubs: number;
  points: number;
  cup: CompetitionOutcome;
  continental: CompetitionOutcome | null;
}

function knockoutOutcome(season: Season, id: string, clubId: string): CompetitionOutcome | null {
  const knockout = season.knockouts[id];
  if (!knockout) return null;
  let last: string | null = null;
  for (const round of knockout.rounds) {
    const played = round.find((fixture) => fixture.home === clubId || fixture.away === clubId);
    if (played) last = knockout.definition.roundNames[played.round] ?? null;
  }
  if (knockout.winner === clubId) return { name: knockout.definition.name, result: "Winner" };
  if (!last) return null;
  return { name: knockout.definition.name, result: `Out in the ${last}` };
}

/** How the season went for the player's club. */
export function seasonSummary(save: Save): SeasonSummary {
  const season = seasonFor(save, Math.min(save.week - 1, SEASON_WEEKS));
  const club = getClub(save.clubId);
  const id = divisionId(club.country, club.division);
  const ids = clubsInDivision(club.country, club.division).map((entry) => entry.id);
  const table = buildTable(ids, season.leagues[id] ?? [], season.results);
  const row = table.findIndex((entry) => entry.clubId === club.id);
  const cup = knockoutOutcome(season, `cup-${club.country}`, club.id) ?? {
    name: season.knockouts[`cup-${club.country}`]?.definition.name ?? "Cup",
    result: "Not played yet",
  };
  const continental =
    knockoutOutcome(season, "continental-main", club.id) ??
    knockoutOutcome(season, "continental-shield", club.id);
  return {
    season: seasonLabel(save.startYear),
    divisionName: divisionName(club.country, club.division),
    position: row + 1,
    clubs: table.length,
    points: table[row]?.points ?? 0,
    cup,
    continental,
  };
}

/** Trophies and awards at the end of the season. */
function awardSeasonHonours(draft: Save): void {
  const summary = seasonSummary({ ...draft, week: SEASON_WEEKS + 1 });
  const label = summary.season;
  const played = draft.stats.appearances > 0;
  const add = (name: string, kind: "team" | "individual") =>
    draft.trophies.push({ season: label, name, kind });
  if (played && summary.position === 1) add(`${summary.divisionName} champions`, "team");
  if (played && summary.cup.result === "Winner") add(`${summary.cup.name} winners`, "team");
  if (played && summary.continental?.result === "Winner")
    add(`${summary.continental.name} winners`, "team");
  const average = draft.stats.rated > 0 ? draft.stats.ratingTotal / draft.stats.rated : 0;
  if (draft.player.age <= 21 && draft.stats.appearances >= 10 && average >= 7) {
    add(`Young Player of the Season (${summary.divisionName})`, "individual");
  }
  if (draft.stats.goals >= 15)
    add(`Golden Boot contender (${draft.stats.goals} goals)`, "individual");
}

/** The league table for the player's division, through the weeks already played. */
export function tableFor(
  save: Save,
  country: CountryId,
  division: 1 | 2,
): { name: string; rows: (TableRow & { club: string; isYou: boolean })[] } {
  const playedThrough = save.phase === "result" ? save.week : save.week - 1;
  const season = seasonFor(save, Math.max(0, Math.min(SEASON_WEEKS, playedThrough)));
  const ids = clubsInDivision(country, division).map((entry) => entry.id);
  const rows = buildTable(ids, season.leagues[divisionId(country, division)] ?? [], season.results);
  return {
    name: divisionName(country, division),
    rows: rows.map((row) => ({
      ...row,
      club: getClub(row.clubId).name,
      isYou: row.clubId === save.clubId,
    })),
  };
}

export function leagueTable(save: Save): {
  name: string;
  rows: (TableRow & { club: string; isYou: boolean })[];
} {
  const club = getClub(save.clubId);
  return tableFor(save, club.country, club.division);
}

/** Where a club stands in its league right now. */
export function clubStanding(
  save: Save,
  clubId: string,
): { division: string; position: number; clubs: number; played: number; points: number } {
  const club = getClub(clubId);
  const table = tableFor(save, club.country, club.division);
  const index = table.rows.findIndex((row) => row.clubId === clubId);
  const row = table.rows[index];
  return {
    division: table.name,
    position: index + 1,
    clubs: table.rows.length,
    played: row?.played ?? 0,
    points: row?.points ?? 0,
  };
}

/** The competitions a club is in this season. */
export function clubCompetitions(save: Save, clubId: string): string[] {
  const club = getClub(clubId);
  const list = [divisionName(club.country, club.division)];
  list.push(seasonFor(save, 0).knockouts[`cup-${club.country}`]?.definition.name ?? "Domestic cup");
  if (save.qualifiers.main.includes(clubId)) list.push("Continental Cup");
  if (save.qualifiers.shield.includes(clubId)) list.push("Continental Shield");
  return list;
}

/** People the player knows who belong to a club. */
export function peopleAtClub(save: Save, clubId: string): PersonRecord[] {
  return Object.values(save.people).filter((person) => person.clubId === clubId);
}

/** A few notable results from around the world in the week just played. */
export function headlines(save: Save, week: number): string[] {
  if (week < 1) return [];
  const season = seasonFor(save, week);
  const notable = fixturesInWeek(season, week)
    .filter((fixture) => fixture.home !== save.clubId && fixture.away !== save.clubId)
    .map((fixture) => {
      const result = season.results[fixture.id] as MatchResult;
      const home = getClub(fixture.home);
      const away = getClub(fixture.away);
      const winner =
        result.winner ??
        (result.home > result.away ? home.id : result.home < result.away ? away.id : null);
      const upset = winner
        ? winner === home.id
          ? away.rating - home.rating
          : home.rating - away.rating
        : 0;
      const margin = Math.abs(result.home - result.away);
      return { fixture, result, upset, score: upset * 2 + margin * 3 + (result.penalties ? 4 : 0) };
    })
    .sort((a, b) => b.score - a.score || a.fixture.id.localeCompare(b.fixture.id))
    .slice(0, 4);
  return notable.map(({ fixture, result, upset }) => {
    const text = scoreText(fixture, result);
    const where = competitionName(season, fixture);
    return upset >= 8 ? `Upset in the ${where}: ${text}` : `${where}: ${text}`;
  });
}

/** Everyone the player has met, with how they feel about the player. */
export function peopleList(save: Save): {
  key: string;
  name: string;
  role: string;
  club: string | null;
  feeling: number;
  here: boolean;
}[] {
  return Object.values(save.people).map((person) => ({
    key: person.key,
    name: person.name,
    role: person.role,
    club: person.clubId ? getClub(person.clubId).name : null,
    feeling: relationshipOf(save, person.key),
    here: !person.clubId || person.clubId === save.clubId,
  }));
}
