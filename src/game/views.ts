import { SEASON_WEEKS, seasonLabel } from "./calendar";
import { ownClub } from "./contracts";
import {
  EUROPEAN_CUPS,
  PHASE_DIRECT,
  PHASE_PLAYOFF,
  fixturesInWeek,
  isEuropean,
  tableIn,
  type Fixture,
  afterNinety,
  type MatchResult,
  type Season,
  type TableRow,
} from "./competitions";
import { isCaptain, whoIs } from "./captaincy";
import { getTeam } from "./national/nations";
import { isOutside, nextWorld, standings, tableIdOf, zonesOf, type Zone } from "./season";
import { personAt } from "./staff";
import { competitionName, seasonFor, setupOf } from "./seasonData";
import type { PersonRecord, Save } from "./state";
import {
  clubIn,
  divisionName,
  getClub,
  homeCountry,
  isAbroad,
  ratingIn,
  type EuropeanCup,
} from "./world";

/** Read-only questions the screens ask about a career. */

export function scoreText(fixture: Fixture, result: MatchResult): string {
  const home = getTeam(fixture.home).name;
  const away = getTeam(fixture.away).name;
  return `${home} ${result.home}–${result.away} ${away}${afterNinety(result)}`;
}

/** The last week that has been played. */
export function playedThrough(save: Save): number {
  // Away with the national team, the club's week is already over.
  const over = save.phase === "result" || save.national.camp !== null;
  const week = over ? save.week : save.week - 1;
  return Math.max(0, Math.min(SEASON_WEEKS, week));
}

export type StandingRow = TableRow & { club: string; isYou: boolean; zone: Zone };

/** The league table a club is in now, or null for clubs whose league is not played. */
export function tableOfClub(
  save: Save,
  clubId: string,
): { name: string; rows: StandingRow[] } | null {
  const club = clubIn(save.clubStates, clubId);
  if (isAbroad(club)) return null;
  const season = seasonFor(save, playedThrough(save));
  const id = tableIdOf(season, save.clubStates, clubId);
  if (!id) return null;
  const zones = zonesOf(season, save.clubStates, homeCountry(club), club.division, id);
  return {
    name: season.names[id] ?? id,
    rows: tableIn(season, id).map((row, index) => ({
      ...row,
      club: getClub(row.clubId).name,
      isYou: row.clubId === save.clubId,
      zone: zones[index] ?? null,
    })),
  };
}

export function leagueTable(save: Save): { name: string; rows: StandingRow[] } {
  return tableOfClub(save, save.clubId) ?? { name: "", rows: [] };
}

/** Where a club stands in its league right now, if its league is played. */
export function clubStanding(
  save: Save,
  clubId: string,
): { division: string; position: number; clubs: number; played: number; points: number } | null {
  const table = tableOfClub(save, clubId);
  if (!table) return null;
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

/** The ids of the competitions a club plays in this season, apart from its league. */
function cupIds(save: Save, clubId: string, season: Season): string[] {
  const invited = Object.keys(save.invited).filter((id) => save.invited[id]!.includes(clubId));
  const domestic = Object.keys(season.entries).filter((id) => clubId in season.entries[id]!);
  const europe = (Object.keys(EUROPEAN_CUPS) as EuropeanCup[]).filter((id) =>
    save.europe[id].includes(clubId),
  );
  const extra = season.fixtures
    .filter((fixture) => /-play(offs|out)$/.test(fixture.competition) && involves(fixture, clubId))
    .map((fixture) => fixture.competition);
  return [...invited, ...domestic, ...europe, ...new Set(extra)];
}

/** The competitions a club is in this season, by name. */
export function clubCompetitions(save: Save, clubId: string): string[] {
  const club = clubIn(save.clubStates, clubId);
  const season = seasonFor(save, playedThrough(save));
  return [
    ...(isAbroad(club) ? [] : [divisionName(club.country, club.division)]),
    ...cupIds(save, clubId, season).map((id) => season.names[id] ?? id),
  ];
}

/** People the player knows who belong to a club. */
export function peopleAtClub(save: Save, clubId: string): PersonRecord[] {
  return Object.values(save.people).filter((person) => person.clubId === clubId);
}

/** The week the last 16 of the European competitions starts. */
const LAST_16_WEEK = 29;

const involves = (fixture: Fixture, clubId: string) =>
  fixture.home === clubId || fixture.away === clubId;

/** How a club's run in a cup has gone: whether it is over, and in which round. */
function runIn(season: Season, id: string, clubId: string) {
  const own = season.fixtures.filter(
    (fixture) =>
      fixture.competition === id && involves(fixture, clubId) && season.results[fixture.id],
  );
  const lost = own.find(
    (fixture) => fixture.decider !== "none" && season.results[fixture.id]?.winner !== clubId,
  );
  const stage = (lost ?? own.at(-1))?.roundName.split(",")[0] ?? null;
  const phase = isEuropean(id) ? tableIn(season, id) : [];
  const place = phase.findIndex((row) => row.clubId === clubId) + 1;
  const phaseOver = isEuropean(id) && season.throughWeek >= lastPhaseWeek(season, id);
  return {
    own,
    stage,
    winner: season.winners[id] === clubId,
    lostFinal: lost?.roundName.startsWith("Final") ?? false,
    out: Boolean(lost) || (phaseOver && place > PHASE_PLAYOFF),
    outInPhase: phaseOver && place > PHASE_PLAYOFF,
    waitingForLast16: phaseOver && place <= PHASE_DIRECT,
  };
}

const lastPhaseWeek = (season: Season, id: string): number =>
  Math.max(
    ...season.fixtures
      .filter((fixture) => fixture.competition === id && fixture.roundName.startsWith("League"))
      .map((fixture) => fixture.week),
  );

export interface CompetitionRun {
  id: string;
  name: string;
  status: string;
  matches: { round: string; text: string }[];
  /** The league-phase table of a European competition. */
  table: StandingRow[] | null;
}

/** The player's club in each cup this season: how it has gone and what comes next. */
export function competitionRuns(save: Save): CompetitionRun[] {
  const week = playedThrough(save);
  const season = seasonFor(save, week);
  return cupIds(save, save.clubId, season).map((id) => {
    const run = runIn(season, id, save.clubId);
    const entry = season.entries[id]?.[save.clubId] ?? 0;
    const upcoming = season.fixtures.find(
      (fixture) =>
        fixture.competition === id && involves(fixture, save.clubId) && fixture.week > week,
    );
    const nextWeek = season.dates[id]?.find(
      (date) => date > week && date >= entry && !(run.waitingForLast16 && date < LAST_16_WEEK),
    );
    const status = run.winner
      ? "Winners"
      : run.lostFinal
        ? "Runners-up"
        : run.out
          ? "Knocked out"
          : upcoming
            ? `Next: week ${upcoming.week}`
            : nextWeek
              ? `${entry > week ? "You come in" : "Next round"}: week ${nextWeek}`
              : "Waiting for the next round";
    return {
      id,
      name: season.names[id] ?? id,
      status,
      matches: run.own.map((fixture) => ({
        round: fixture.roundName,
        text: scoreText(fixture, season.results[fixture.id] as MatchResult),
      })),
      table: isEuropean(id)
        ? tableIn(season, id).map((row, index) => ({
            ...row,
            club: getClub(row.clubId).name,
            isYou: row.clubId === save.clubId,
            zone:
              index < PHASE_DIRECT ? "champions" : index < PHASE_PLAYOFF ? "playoff" : "relegation",
          }))
        : null,
    };
  });
}

export interface SeasonSummary {
  season: string;
  divisionName: string;
  position: number;
  clubs: number;
  points: number;
  /** Each cup the club played in, with how it ended. */
  competitions: { id: string; name: string; result: string }[];
  movement: "Promoted" | "Relegated" | null;
  /** The club has dropped out of the leagues, so the player has to find another. */
  outside: boolean;
  /** Where the club plays in Europe next season, if anywhere. */
  nextEurope: string | null;
}

/** How the season went for the player's club. */
export function seasonSummary(save: Save): SeasonSummary {
  const season = seasonFor(save, SEASON_WEEKS);
  const club = clubIn(save.clubStates, save.clubId);
  const table = standings(season, homeCountry(club).id, club.division);
  const row = table.findIndex((entry) => entry.clubId === club.id);
  const next = nextWorld(season, save.clubStates, setupOf(save).seed);
  const cup = (Object.keys(EUROPEAN_CUPS) as EuropeanCup[]).find((id) =>
    next.europe[id].includes(club.id),
  );
  return {
    season: seasonLabel(save.startYear),
    divisionName: divisionName(club.country, club.division),
    position: row + 1,
    clubs: table.length,
    points: table[row]?.points ?? 0,
    competitions: cupIds(save, club.id, season).map((id) => {
      const run = runIn(season, id, club.id);
      return {
        id,
        name: season.names[id] ?? id,
        result: run.winner
          ? "Winners"
          : run.lostFinal
            ? "Runners-up"
            : run.outInPhase
              ? "Out in the league phase"
              : `Out in the ${run.stage ?? "first round"}`,
      };
    }),
    movement: next.promoted.includes(club.id)
      ? "Promoted"
      : next.relegated.includes(club.id)
        ? "Relegated"
        : null,
    outside: isOutside(next.clubs, ownClub(save)),
    nextEurope: cup ? EUROPEAN_CUPS[cup] : null,
  };
}

/** Who runs a club and wears its armband now. */
export function clubStaff(save: Save, clubId: string): { manager: string; captain: string } {
  return {
    manager: personAt(save, "coach", clubId).name,
    captain:
      clubId === save.clubId && isCaptain(save)
        ? save.player.name
        : personAt(save, "captain", clubId).name,
  };
}

/** What is familiar about an opponent: people the player knows there, or an old club. */
export function reunions(save: Save, opponentId: string): string[] {
  const people = peopleAtClub(save, opponentId)
    .filter((person) => person.metAt && person.status !== "retired")
    .slice(0, 2)
    .map((person) => `You face ${person.name}, ${whoIs(save, person)}.`);
  const oldClub =
    opponentId !== save.clubId && save.clubs.some((spell) => spell.clubId === opponentId);
  return [...(oldClub ? ["This is your old club."] : []), ...people];
}

/** A few notable results from around the world in the week just played. */
export function headlines(save: Save, week: number): string[] {
  if (week < 1) return [];
  const season = seasonFor(save, week);
  const rating = (id: string) => ratingIn(save.clubStates, id);
  const notable = fixturesInWeek(season, week)
    .filter((fixture) => !involves(fixture, save.clubId) && season.results[fixture.id])
    .map((fixture) => {
      const result = season.results[fixture.id] as MatchResult;
      const winner =
        result.home > result.away
          ? fixture.home
          : result.home < result.away
            ? fixture.away
            : (result.winner ?? null);
      const loser = winner === fixture.home ? fixture.away : fixture.home;
      const upset = winner ? rating(loser) - rating(winner) : 0;
      const margin = Math.abs(result.home - result.away);
      // Big clubs make bigger news.
      const fame = (rating(fixture.home) + rating(fixture.away)) / 4;
      const score = upset * 2 + margin * 3 + (result.penalties ? 4 : 0) + fame;
      return { fixture, result, upset, score };
    })
    .sort((a, b) => b.score - a.score || a.fixture.id.localeCompare(b.fixture.id))
    .slice(0, 4);
  return notable.map(({ fixture, result, upset }) => {
    const text = scoreText(fixture, result);
    const where = competitionName(season, fixture);
    return upset >= 8 ? `Upset in the ${where}: ${text}` : `${where}: ${text}`;
  });
}
