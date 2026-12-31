import { getTeam, isNation, nationOf } from "@/game/national/nations";
import { matchHeadline } from "@/game/sharing";
import type { Verdict } from "@/game/report";
import { nationalShirt, shirtOf } from "@/game/shirts";
import type { MatchReport, Save } from "@/game/state";
import { kitsFor } from "@/game/clubs/kits";
import { Badge, Kit } from "../ClubVisuals";
import { Numbers, Picture, WIDTH, Words } from "./Picture";

/** A match the player was in, and what he did in it. */
export function MatchPicture({
  save,
  match,
  verdict,
}: {
  save: Save;
  match: MatchReport;
  verdict: Verdict | null;
}) {
  const [home, away] = [getTeam(match.homeId), getTeam(match.awayId)];
  const kits = kitsFor(home, away);
  const clubs = [save.clubId, ...save.clubs.map(({ clubId }) => clubId)];
  const mine = [...clubs, nationOf(save.player.nationality).id];
  const atHome = mine.includes(match.homeId);
  const [team, worn] = atHome ? [home, kits.home] : [away, kits.away];
  // An old match can be from before the number of today, so only the club of now shows it.
  const number = isNation(team.id)
    ? nationalShirt(save.player.position)
    : team.id === save.clubId
      ? shirtOf(save)
      : undefined;
  const headline = matchHeadline(match, verdict);
  const [score = match.score] = /^\d+–\d+/.exec(match.score) ?? [];
  const decided = match.score.slice(score.length).replace(/[()]/g, "").trim();
  return (
    <Picture
      label={`${headline}. ${match.home} ${match.score} ${match.away}. ${save.player.name}: ${match.goals} goals, ${match.assists} assists.`}
      color={team.home.primary}
      top={`${match.competition} · ${match.round}`}
    >
      <Words y={222} size={96} tone="gold" weight={800}>
        {headline}
      </Words>
      <Kit club={team} worn={worn} number={number} size={330} x={(WIDTH - 330) / 2} y={270} />
      <Words y={760} size={52}>
        {save.player.name}
      </Words>
      <Badge club={home} size={150} x={120} y={820} />
      <Badge club={away} size={150} x={WIDTH - 270} y={820} />
      <Words y={935} size={130} room={460} weight={800}>
        {score}
      </Words>
      {decided ? (
        <Words y={990} size={34} room={440} tone="muted" weight={600}>
          {decided}
        </Words>
      ) : null}
      <Words x={195} y={1015} size={32} room={330} weight={600}>
        {home.name}
      </Words>
      <Words x={WIDTH - 195} y={1015} size={32} room={330} weight={600}>
        {away.name}
      </Words>
      <Numbers
        y={1070}
        of={[
          ["Goals", String(match.goals)],
          ["Assists", String(match.assists)],
          ...(match.rating === null ? [] : ([["Rating", match.rating.toFixed(1)]] as const)),
        ]}
      />
    </Picture>
  );
}
