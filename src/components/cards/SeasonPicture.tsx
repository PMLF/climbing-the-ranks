import { cabinet } from "@/game/honours";
import { shirtOf } from "@/game/shirts";
import type { Save } from "@/game/state";
import type { SeasonSummary } from "@/game/views";
import { getClub } from "@/game/world";
import { Kit } from "../ClubVisuals";
import { ordinal } from "../ordinal";
import { PrizeIcon } from "../Prize";
import { EDGE, Numbers, Picture, WIDTH, Words } from "./Picture";

/** Prizes that have a line of their own. The rest are counted. */
const LINES = 4;

/** A season that is over, in one picture. */
export function SeasonPicture({ save, summary }: { save: Save; summary: SeasonSummary }) {
  const club = getClub(save.clubId);
  const won = cabinet(save.trophies.filter(({ season }) => season === summary.season));
  const place = `${summary.position}${ordinal(summary.position)}`;
  const { stats } = save;
  const lines = won.length > LINES ? LINES - 1 : LINES;
  const more = won.length - lines;
  const right = EDGE + 370;
  const room = WIDTH - EDGE - right;
  return (
    <Picture
      label={`${save.player.name}, ${club.name}, season ${summary.season}: ${place} in the ${summary.divisionName}, ${stats.goals} goals, ${won.length} honours.`}
      color={club.home.primary}
      top={`Season ${summary.season}`}
    >
      <Words y={206} size={84} weight={800}>
        {save.player.name}
      </Words>
      <Words y={268} size={42} tone="muted" weight={600}>
        {club.name}
      </Words>
      <Kit club={club} number={shirtOf(save)} size={300} x={EDGE} y={340} />
      <Words x={right} y={470} size={150} room={room} anchor="start" weight={800}>
        {place}
      </Words>
      <Words x={right} y={536} size={38} room={room} anchor="start" weight={600}>
        {summary.divisionName}
      </Words>
      {summary.movement ? (
        <Words x={right} y={606} size={48} room={room} anchor="start" tone="gold" weight={800}>
          {summary.movement}
        </Words>
      ) : null}
      <Numbers
        y={760}
        of={[
          ["Matches", String(stats.appearances)],
          ["Goals", String(stats.goals)],
          ["Assists", String(stats.assists)],
          ["Rating", stats.rated > 0 ? (stats.ratingTotal / stats.rated).toFixed(2) : "–"],
        ]}
      />
      {won.slice(0, lines).map(({ key, prize, text }, index) => (
        <g key={key}>
          <PrizeIcon prize={prize} size={60} x={EDGE} y={966 + index * 72} />
          <Words
            x={EDGE + 84}
            y={1008 + index * 72}
            size={34}
            room={WIDTH - 2 * EDGE - 84}
            anchor="start"
            weight={600}
          >
            {text}
          </Words>
        </g>
      ))}
      {more > 0 ? (
        <Words x={EDGE + 84} y={1008 + lines * 72} size={34} anchor="start" tone="muted">
          {`and ${more} more`}
        </Words>
      ) : null}
    </Picture>
  );
}
