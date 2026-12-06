import { isTransferWindow, SEASON_WEEKS, seasonLabel, weekDate } from "./calendar";
import {
  buildTable,
  fixturesInWeek,
  getSeason,
  type Fixture,
  type MatchResult,
  type Season,
  type TableRow,
} from "./competitions";
import { QUIET_WEEK_LINES, getEvent, type StoryEvent } from "./events";
import { playerInMatch } from "./match";
import {
  overallRating,
  createPlayer,
  trainWeek,
  TRAINING_FOCUS,
  type CreationChoices,
  type TrainingFocusId,
} from "./player";
import { createRng, hashSeed } from "./rng";
import { SAVE_VERSION, type MatchReport, type Save, type WeekResult } from "./state";
import { buildCast, pickScene, relationshipOf, renderText, resolveChoice } from "./story";
import { chooseQualifiers, clubsInDivision, divisionId, divisionName, getClub } from "./world";

export const START_YEAR = 2026;

/** Starts a new career. The same seed, choices and club always give the same game. */
export function newGame(choices: CreationChoices, clubId: string, seed: number): Save {
  const club = getClub(clubId);
  return {
    version: SAVE_VERSION,
    seed,
    startYear: START_YEAR,
    week: 1,
    phase: "training",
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
    lastResult: null,
    trophies: [],
    journal: [],
  };
}

function copy(save: Save): Save {
  return structuredClone(save);
}

function competitionName(season: Season, fixture: Fixture): string {
  const knockout = season.knockouts[fixture.competition];
  if (knockout) return knockout.definition.name;
  const [country, division] = fixture.competition.split("-");
  return divisionName(country as "ENG", division === "1" ? 1 : 2);
}

function roundName(season: Season, fixture: Fixture): string {
  const knockout = season.knockouts[fixture.competition];
  if (knockout) return knockout.definition.roundNames[fixture.round] ?? "Round";
  return `Matchday ${fixture.round + 1}`;
}

export function scoreText(fixture: Fixture, result: MatchResult): string {
  const home = getClub(fixture.home).name;
  const away = getClub(fixture.away).name;
  const pens = result.penalties
    ? ` (${result.penalties.home}–${result.penalties.away} on penalties)`
    : "";
  return `${home} ${result.home}–${result.away} ${away}${pens}`;
}

/** The player's club fixture in a week, with its result once the week has been played. */
export function clubFixture(save: Save, week: number): { fixture: Fixture; season: Season } | null {
  const season = getSeason(save.seed, save.qualifiers, week);
  const fixture = fixturesInWeek(season, week).find(
    (entry) => entry.home === save.clubId || entry.away === save.clubId,
  );
  return fixture ? { fixture, season } : null;
}

/** What is on this week: for the screen before the week is played. */
export function weekPreview(save: Save): {
  date: string;
  season: string;
  transferWindow: boolean;
  match: { competition: string; round: string; home: string; away: string } | null;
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
        }
      : null,
  };
}

/** The scene waiting for a choice, ready to show. */
export function currentScene(save: Save): { event: StoryEvent; text: string } | null {
  if (!save.scene) return null;
  const event = getEvent(save.scene.eventId);
  if (!event) return null;
  return { event, text: renderText(event.text, save, save.scene.cast, [event.id, "intro"]) };
}

/** Step 1: choose a training focus. Moves on to the week's scene, or plays the quiet week. */
export function submitTraining(save: Save, focus: TrainingFocusId): Save {
  if (save.phase !== "training") return save;
  const draft = copy(save);
  draft.training = focus;
  const eventId = pickScene(draft);
  const event = eventId ? getEvent(eventId) : undefined;
  if (event) {
    draft.seenEvents.push(event.id);
    draft.scene = { eventId: event.id, cast: buildCast(draft, event) };
    draft.phase = "scene";
    return draft;
  }
  return finishWeek(draft, null);
}

/** Step 2: choose how to respond in the scene. Rolls the dice and plays the week. */
export function submitChoice(save: Save, optionId: string): Save {
  if (save.phase !== "scene" || !save.scene) return save;
  const event = getEvent(save.scene.eventId);
  const option = event?.options.find((entry) => entry.id === optionId);
  if (!event || !option) return save;
  const draft = copy(save);
  const cast = save.scene.cast;
  const outcome = resolveChoice(draft, event, option, cast);
  return finishWeek(draft, {
    sceneTitle: event.title,
    choiceLabel: option.label,
    risk: option.risk,
    roll: outcome.roll,
    outcomeText: outcome.text,
    changes: outcome.notes,
  });
}

interface SceneResult {
  sceneTitle: string;
  choiceLabel: string;
  risk: "safe" | "balanced" | "risky";
  roll: NonNullable<WeekResult["roll"]>;
  outcomeText: string;
  changes: string[];
}

function addJournal(draft: Save, text: string): void {
  draft.journal.push({ week: draft.week, text });
  if (draft.journal.length > 120) draft.journal.splice(0, draft.journal.length - 120);
}

/** Trains, plays the week's match and records everything. */
function finishWeek(draft: Save, scene: SceneResult | null): Save {
  const focus = (draft.training ?? "rest") as TrainingFocusId;
  const before = overallRating(draft.player);
  draft.player = trainWeek(draft.player, focus, hashSeed(draft.seed, "train", draft.week));
  const label = TRAINING_FOCUS.find((entry) => entry.id === focus)?.label ?? "Training";
  const after = overallRating(draft.player);
  const trainingNote = `${label}${after > before ? ": you feel sharper" : ""}`;

  const matches: MatchReport[] = [];
  const found = clubFixture(draft, draft.week);
  if (found) {
    const { fixture, season } = found;
    const result = season.results[fixture.id] as MatchResult;
    const home = fixture.home === draft.clubId;
    const goalsFor = home ? result.home : result.away;
    const goalsAgainst = home ? result.away : result.home;
    const club = getClub(draft.clubId);
    const bonus =
      (draft.tags.includes("coach-backer") ? 0.15 : 0) -
      (draft.tags.includes("coach-doubts") ? 0.15 : 0);
    const involvement = playerInMatch({
      seed: draft.seed,
      fixtureId: fixture.id,
      player: draft.player,
      clubRating: club.rating,
      goalsFor,
      goalsAgainst,
      injured: draft.injuredUntil >= draft.week,
      selectionBonus: bonus,
    });
    matches.push({
      competition: competitionName(season, fixture),
      round: roundName(season, fixture),
      home: getClub(fixture.home).name,
      away: getClub(fixture.away).name,
      score: `${result.home}–${result.away}${result.penalties ? ` (${result.penalties.home}–${result.penalties.away} pens)` : ""}`,
      involvement: involvement.involvement,
      minutes: involvement.minutes,
      rating: involvement.rating,
      goals: involvement.goals,
      assists: involvement.assists,
    });
    if (involvement.minutes > 0 && involvement.rating !== null) {
      const stats = draft.stats;
      stats.appearances += 1;
      if (involvement.involvement === "started") stats.starts += 1;
      stats.goals += involvement.goals;
      stats.assists += involvement.assists;
      stats.minutes += involvement.minutes;
      stats.ratingTotal += involvement.rating;
      stats.rated += 1;
      draft.recentRatings = [...draft.recentRatings, involvement.rating].slice(-5);
      const average =
        draft.recentRatings.reduce((sum, value) => sum + value, 0) / draft.recentRatings.length;
      draft.player.form = Math.max(-5, Math.min(5, Math.round((average - 6.3) * 2)));
      draft.player.morale = Math.max(
        0,
        Math.min(
          100,
          draft.player.morale + (goalsFor > goalsAgainst ? 2 : goalsFor < goalsAgainst ? -2 : 0),
        ),
      );
    }
    const verb = goalsFor > goalsAgainst ? "Won" : goalsFor < goalsAgainst ? "Lost" : "Drew";
    addJournal(
      draft,
      `${verb} ${goalsFor}–${goalsAgainst} in the ${competitionName(season, fixture)}.`,
    );
  }
  if (scene) addJournal(draft, `${scene.sceneTitle}: ${scene.choiceLabel}.`);

  const quietLine = createRng(hashSeed(draft.seed, "quiet", draft.week)).pick(QUIET_WEEK_LINES);
  draft.lastResult = {
    week: draft.week,
    trainingNote,
    sceneTitle: scene?.sceneTitle ?? null,
    choiceLabel: scene?.choiceLabel ?? null,
    risk: scene?.risk ?? null,
    roll: scene?.roll ?? null,
    outcomeText: scene?.outcomeText ?? quietLine,
    changes: scene?.changes ?? [],
    matches,
  };
  draft.scene = null;
  draft.phase = "result";
  return draft;
}

/** Step 3: carry on to the next week. After week 40 the season ends. */
export function nextWeek(save: Save): Save {
  if (save.phase !== "result") return save;
  const draft = copy(save);
  draft.week += 1;
  draft.training = null;
  if (draft.week > SEASON_WEEKS) {
    awardSeasonHonours(draft);
    draft.phase = "done";
  } else {
    draft.phase = "training";
  }
  return draft;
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
  const season = getSeason(save.seed, save.qualifiers, Math.min(save.week - 1, SEASON_WEEKS));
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
export function leagueTable(save: Save): {
  name: string;
  rows: (TableRow & { club: string; isYou: boolean })[];
} {
  const club = getClub(save.clubId);
  const playedThrough = save.phase === "result" ? save.week : save.week - 1;
  const season = getSeason(
    save.seed,
    save.qualifiers,
    Math.max(0, Math.min(SEASON_WEEKS, playedThrough)),
  );
  const ids = clubsInDivision(club.country, club.division).map((entry) => entry.id);
  const rows = buildTable(
    ids,
    season.leagues[divisionId(club.country, club.division)] ?? [],
    season.results,
  );
  return {
    name: divisionName(club.country, club.division),
    rows: rows.map((row) => ({
      ...row,
      club: getClub(row.clubId).name,
      isYou: row.clubId === save.clubId,
    })),
  };
}

/** A few notable results from around the world in the week just played. */
export function headlines(save: Save, week: number): string[] {
  if (week < 1) return [];
  const season = getSeason(save.seed, save.qualifiers, week);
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
