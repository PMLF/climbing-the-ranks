import { CUP_WEEKS, SEASON_WEEKS, seasonLabel } from "./calendar";
import {
  CHAMPIONS_CUP,
  EUROPA_CUP,
  buildTable,
  fixturesInWeek,
  type Fixture,
  type MatchResult,
  type Season,
  type TableRow,
} from "./competitions";
import { describePerson } from "./characters";
import { getTeam } from "./national/nations";
import { nextWorld, tableOf, zonesFor, type Zone } from "./season";
import { personAt } from "./staff";
import { competitionName, seasonFor, setupOf } from "./seasonData";
import type { PersonRecord, Save } from "./state";
import { clubIn, divisionName, getClub, type CountryId } from "./world";

/** Read-only questions the screens ask about a career. */

export function scoreText(fixture: Fixture, result: MatchResult): string {
  const home = getTeam(fixture.home).name;
  const away = getTeam(fixture.away).name;
  const pens = result.penalties
    ? ` (${result.penalties.home}–${result.penalties.away} on penalties)`
    : "";
  return `${home} ${result.home}–${result.away} ${away}${pens}`;
}

/** The last week that has been played. */
export function playedThrough(save: Save): number {
  // Away with the national team, the club's week is already over.
  const over = save.phase === "result" || save.national.camp !== null;
  const week = over ? save.week : save.week - 1;
  return Math.max(0, Math.min(SEASON_WEEKS, week));
}

export type StandingRow = TableRow & { club: string; isYou: boolean; zone: Zone };

export function tableFor(
  save: Save,
  country: CountryId,
  division: 1 | 2,
): { name: string; rows: StandingRow[] } {
  const season = seasonFor(save, playedThrough(save));
  const rows = tableOf(season, save.clubStates, country, division);
  const zones = zonesFor(
    rows.map((row) => row.clubId),
    division,
    season.winners[`cup-${country}`] ?? null,
  );
  return {
    name: divisionName(country, division),
    rows: rows.map((row, index) => ({
      ...row,
      club: getClub(row.clubId).name,
      isYou: row.clubId === save.clubId,
      zone: zones[index] ?? null,
    })),
  };
}

export function leagueTable(save: Save): { name: string; rows: StandingRow[] } {
  const club = clubIn(save.clubStates, save.clubId);
  return tableFor(save, club.country, club.division);
}

/** Where a club stands in its league right now. */
export function clubStanding(
  save: Save,
  clubId: string,
): { division: string; position: number; clubs: number; played: number; points: number } {
  const club = clubIn(save.clubStates, clubId);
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

/** The ids of the competitions a club plays in this season, apart from its league. */
function cupIds(save: Save, clubId: string): string[] {
  const { country } = getClub(clubId);
  const superCups = Object.entries(save.superCups)
    .filter(([, clubs]) => clubs.includes(clubId))
    .map(([id]) => id);
  const europe = save.europe.champions.includes(clubId)
    ? [CHAMPIONS_CUP]
    : save.europe.europa.includes(clubId)
      ? [EUROPA_CUP]
      : [];
  return [...superCups, `cup-${country}`, ...europe];
}

/** The competitions a club is in this season, by name. */
export function clubCompetitions(save: Save, clubId: string): string[] {
  const club = clubIn(save.clubStates, clubId);
  const season = seasonFor(save, 0);
  return [
    divisionName(club.country, club.division),
    ...cupIds(save, clubId).map((id) => season.names[id] ?? id),
  ];
}

/** People the player knows who belong to a club. */
export function peopleAtClub(save: Save, clubId: string): PersonRecord[] {
  return Object.values(save.people).filter((person) => person.clubId === clubId);
}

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
  const phase = season.fixtures.filter((fixture) => fixture.competition === id);
  const knockoutsDrawn = phase.some((fixture) => fixture.roundName.startsWith("Play-off"));
  const inKnockouts = phase.some(
    (fixture) => fixture.decider !== "none" && involves(fixture, clubId),
  );
  const semiDirect = phase.some(
    (fixture) => fixture.roundName.startsWith("Semi-final") && involves(fixture, clubId),
  );
  const european = id === CHAMPIONS_CUP || id === EUROPA_CUP;
  // In Europe, finishing seventh or eighth means no knockout tie at all.
  const outInPhase = european && knockoutsDrawn && !inKnockouts && !semiDirect && !lost;
  const topTwoWaiting =
    european &&
    outInPhase &&
    buildTable(
      [
        ...new Set(
          phase.filter((f) => f.roundName.startsWith("League")).flatMap((f) => [f.home, f.away]),
        ),
      ],
      phase.filter((f) => f.roundName.startsWith("League")),
      season.results,
    )
      .slice(0, 2)
      .some((row) => row.clubId === clubId);
  return {
    own,
    stage,
    winner: season.winners[id] === clubId,
    lostFinal: lost?.roundName === "Final",
    out: Boolean(lost) || (outInPhase && !topTwoWaiting),
    outInPhase: outInPhase && !topTwoWaiting,
  };
}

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
  return cupIds(save, save.clubId).map((id) => {
    const run = runIn(season, id, save.clubId);
    const european = id === CHAMPIONS_CUP || id === EUROPA_CUP;
    const upcoming = season.fixtures.find(
      (fixture) =>
        fixture.competition === id && involves(fixture, save.clubId) && fixture.week > week,
    );
    const nextCupWeek = id.startsWith("cup-") ? CUP_WEEKS.find((w) => w > week) : undefined;
    const status = run.winner
      ? "Winners"
      : run.lostFinal
        ? "Runners-up"
        : run.out
          ? "Knocked out"
          : upcoming
            ? `Next: week ${upcoming.week}`
            : nextCupWeek
              ? `Next round: week ${nextCupWeek}`
              : "Waiting for the next round";
    const phase = season.fixtures.filter(
      (fixture) => fixture.competition === id && fixture.roundName.startsWith("League phase"),
    );
    const entrants = id === CHAMPIONS_CUP ? save.europe.champions : save.europe.europa;
    return {
      id,
      name: season.names[id] ?? id,
      status,
      matches: run.own.map((fixture) => ({
        round: fixture.roundName,
        text: scoreText(fixture, season.results[fixture.id] as MatchResult),
      })),
      table: european
        ? buildTable(entrants, phase, season.results).map((row, index) => ({
            ...row,
            club: getClub(row.clubId).name,
            isYou: row.clubId === save.clubId,
            zone: index < 2 ? "champions" : index < 6 ? "europa" : "relegation",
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
  /** Where the club plays in Europe next season, if anywhere. */
  nextEurope: string | null;
}

/** How the season went for the player's club. */
export function seasonSummary(save: Save): SeasonSummary {
  const season = seasonFor(save, SEASON_WEEKS);
  const club = clubIn(save.clubStates, save.clubId);
  const table = tableOf(season, save.clubStates, club.country, club.division);
  const row = table.findIndex((entry) => entry.clubId === club.id);
  const next = nextWorld(season, save.clubStates, setupOf(save).seed);
  return {
    season: seasonLabel(save.startYear),
    divisionName: divisionName(club.country, club.division),
    position: row + 1,
    clubs: table.length,
    points: table[row]?.points ?? 0,
    competitions: cupIds(save, club.id).map((id) => {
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
    nextEurope: next.europe.champions.includes(club.id)
      ? "Champions Cup"
      : next.europe.europa.includes(club.id)
        ? "Europa Cup"
        : null,
  };
}

/** Who runs a club and wears its armband now. */
export function clubStaff(save: Save, clubId: string): { manager: string; captain: string } {
  return {
    manager: personAt(save, "coach", clubId).name,
    captain: personAt(save, "captain", clubId).name,
  };
}

/** What is familiar about an opponent: people the player knows there, or an old club. */
export function reunions(save: Save, opponentId: string): string[] {
  const people = peopleAtClub(save, opponentId)
    .filter((person) => person.metAt && person.status !== "retired")
    .slice(0, 2)
    .map((person) => `You face ${person.name}, ${describePerson(person, save.clubId)}.`);
  const oldClub =
    opponentId !== save.clubId && save.clubs.some((spell) => spell.clubId === opponentId);
  return [...(oldClub ? ["This is your old club."] : []), ...people];
}

/** A few notable results from around the world in the week just played. */
export function headlines(save: Save, week: number): string[] {
  if (week < 1) return [];
  const season = seasonFor(save, week);
  const rating = (id: string) => save.clubStates[id]?.rating ?? 50;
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
