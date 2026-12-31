import { RANKED } from "@/game/ranking";
import { careerClubs, careerTotals, prizeCounts } from "@/game/sharing";
import { nationOf } from "@/game/national/nations";
import type { Save } from "@/game/state";
import { getClub } from "@/game/world";
import { Badge } from "../ClubVisuals";
import { ordinal } from "../ordinal";
import { PrizeIcon } from "../Prize";
import { EDGE, Numbers, Picture, WIDTH, Words } from "./Picture";

/** Clubs that have a line of their own. */
const LINES = 6;

/** The whole career, for the day it ends. */
export function CareerPicture({ save }: { save: Save }) {
  const totals = careerTotals(save);
  const all = careerClubs(save);
  // The clubs that mattered most, in the order he was there.
  const kept = [...all].sort((a, b) => b.appearances - a.appearances).slice(0, LINES);
  const clubs = all.filter((club) => kept.includes(club));
  const prizes = prizeCounts(save.trophies);
  const { best } = save.world;
  const { caps } = save.national;
  const seasons = save.history.length;
  const step = (WIDTH - 2 * EDGE) / Math.max(1, prizes.length);
  return (
    <Picture
      label={`The career of ${save.player.name}: ${seasons} seasons, ${totals.appearances} matches, ${totals.goals} goals, ${save.trophies.length} honours.`}
      color={getClub(kept[0]?.clubId ?? save.clubId).home.primary}
      top={`${seasons} ${seasons === 1 ? "season" : "seasons"} · retired at ${save.player.age}`}
    >
      <Words y={206} size={84} weight={800}>
        {save.player.name}
      </Words>
      {best !== null && best <= RANKED ? (
        <Words y={274} size={42} tone="gold">
          {`${best}${ordinal(best)} best player in the world`}
        </Words>
      ) : null}
      {clubs.map(({ clubId, appearances, goals }, index) => {
        const y = 320 + index * 82;
        return (
          <g key={clubId}>
            <Badge club={getClub(clubId)} size={66} x={EDGE} y={y} />
            <Words x={EDGE + 90} y={y + 46} size={38} room={480} anchor="start" weight={700}>
              {getClub(clubId).name}
            </Words>
            <Words
              x={WIDTH - EDGE}
              y={y + 46}
              size={34}
              room={340}
              anchor="end"
              tone="muted"
              weight={600}
            >
              {`${appearances} ${appearances === 1 ? "match" : "matches"} · ${goals} ${goals === 1 ? "goal" : "goals"}`}
            </Words>
          </g>
        );
      })}
      <Numbers
        y={850}
        of={[
          ["Matches", String(totals.appearances)],
          ["Goals", String(totals.goals)],
          ["Assists", String(totals.assists)],
          ...(caps > 0
            ? ([[`Caps, ${nationOf(save.player.nationality).name}`, String(caps)]] as const)
            : []),
        ]}
      />
      {prizes.map(({ prize, count }, index) => {
        const middle = EDGE + step * (index + 0.5);
        return (
          <g key={prize}>
            <PrizeIcon prize={prize} size={120} x={middle - 110} y={1070} />
            <Words x={middle + 24} y={1154} size={64} room={120} anchor="start" weight={800}>
              {`×${count}`}
            </Words>
          </g>
        );
      })}
    </Picture>
  );
}
