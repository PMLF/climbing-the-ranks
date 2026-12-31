import { POSITION_GROUP } from "@/game/moments";
import { rivalry } from "@/game/sharing";
import { shirtOf } from "@/game/shirts";
import type { Save } from "@/game/state";
import { getClub } from "@/game/world";
import { Kit } from "../ClubVisuals";
import { EDGE, Picture, WIDTH, Words } from "./Picture";
import styles from "./cards.module.css";

/** The player and his career rival, side by side. */
export function RivalPicture({ save, career }: { save: Save; career: boolean }) {
  const both = rivalry(save, career);
  if (!both) return null;
  const { person, you, his, overall, higherUp, duels, whole } = both;
  const [ours, theirs] = [getClub(save.clubId), getClub(both.hisClub)];
  const scorer = !["GK", "DEF"].includes(POSITION_GROUP[save.player.position]);
  const rows = [
    ...(whole ? [] : [{ label: "Overall", you: overall.you, his: overall.his }]),
    { label: "Matches", you: you.appearances, his: his.appearances },
    ...(scorer ? [{ label: "Goals", you: you.goals, his: his.goals }] : []),
    { label: "Seasons higher up", ...higherUp },
    { label: "Won when they met", you: duels.won, his: duels.lost },
  ];
  const [left, right] = [270, WIDTH - 270];
  return (
    <Picture
      label={`${save.player.name} and ${person.name}: ${rows.map((row) => `${row.label} ${row.you} and ${row.his}`).join(", ")}.`}
      color={ours.home.primary}
      top={whole ? "Two careers" : "This season"}
    >
      <Kit club={ours} number={shirtOf(save)} size={260} x={left - 130} y={160} />
      <Kit club={theirs} size={260} x={right - 130} y={160} />
      <Words y={360} size={72} tone="gold" weight={800}>
        v
      </Words>
      {(
        [
          [left, save.player.name, ours.name],
          [right, person.name, theirs.name],
        ] as const
      ).map(([x, name, club]) => (
        <g key={x}>
          <Words x={x} y={560} size={46} room={440} weight={800}>
            {name}
          </Words>
          <Words x={x} y={608} size={32} room={440} tone="muted" weight={600}>
            {club}
          </Words>
        </g>
      ))}
      {rows.map((row, index) => {
        const y = 660 + index * 116;
        const tone = (mine: number, other: number) => (mine > other ? "gold" : "text");
        return (
          <g key={row.label}>
            <rect
              className={styles.panel}
              x={EDGE}
              y={y}
              width={WIDTH - 2 * EDGE}
              height={98}
              rx={24}
            />
            <Words
              x={190}
              y={y + 69}
              size={60}
              room={200}
              tone={tone(row.you, row.his)}
              weight={800}
            >
              {String(row.you)}
            </Words>
            <Words y={y + 62} size={36} room={500} tone="muted" weight={600}>
              {row.label}
            </Words>
            <Words
              x={WIDTH - 190}
              y={y + 69}
              size={60}
              room={200}
              tone={tone(row.his, row.you)}
              weight={800}
            >
              {String(row.his)}
            </Words>
          </g>
        );
      })}
    </Picture>
  );
}
