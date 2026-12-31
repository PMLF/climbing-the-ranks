import type { ReactNode } from "react";
import { SITE_URL } from "@/lib/site";
import styles from "./cards.module.css";

/**
 * A picture to share, as tall as phones and feeds like them. It is a drawing with its own size, so
 * what is seen before sharing is what is shared: see `pictureOf`.
 */
export const WIDTH = 1080;
export const HEIGHT = 1350;
/** Everything stays this far from the sides. */
export const EDGE = 72;
const ROOM = WIDTH - 2 * EDGE;

/** How wide a letter is, on average and on the safe side, next to how tall it is. */
const LETTER = 0.6;

/** Words on one line, smaller if they have to be. `x` and `y` are where they start or stand. */
export function Words({
  children,
  x = WIDTH / 2,
  y,
  size,
  room = ROOM,
  anchor = "middle",
  tone = "text",
  weight = 700,
}: {
  children: string;
  x?: number;
  y: number;
  size: number;
  /** The widest they may be. */
  room?: number;
  anchor?: "start" | "middle" | "end";
  tone?: "text" | "muted" | "gold";
  weight?: number;
}) {
  const fits = Math.min(size, room / (LETTER * Math.max(1, children.length)));
  return (
    <text
      x={x}
      y={y}
      className={styles[tone]}
      textAnchor={anchor}
      fontFamily="system-ui, sans-serif"
      fontWeight={weight}
      fontSize={Math.round(fits)}
    >
      {children}
    </text>
  );
}

/** Numbers in a row, each with what it is under it. */
export function Numbers({ y, of }: { y: number; of: readonly (readonly [string, string])[] }) {
  const gap = 20;
  const wide = (ROOM - gap * (of.length - 1)) / of.length;
  return of.map(([label, value], index) => {
    const left = EDGE + index * (wide + gap);
    return (
      <g key={label}>
        <rect className={styles.panel} x={left} y={y} width={wide} height={170} rx={24} />
        <Words x={left + wide / 2} y={y + 92} size={76} room={wide - 24} weight={800}>
          {value}
        </Words>
        <Words x={left + wide / 2} y={y + 140} size={30} room={wide - 24} tone="muted" weight={600}>
          {label}
        </Words>
      </g>
    );
  });
}

export function Picture({
  label,
  color,
  top,
  children,
}: {
  /** The same in words, for those who cannot see it. */
  label: string;
  /** Of the club it is about. */
  color: string;
  /** Small, over everything. */
  top: string;
  children: ReactNode;
}) {
  const stripes = Array.from({ length: 7 }, (_, index) => index * 340 - 520);
  return (
    <svg
      className={styles.picture}
      viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
      width={WIDTH}
      height={HEIGHT}
      role="img"
      aria-label={label}
    >
      <rect className={styles.back} width={WIDTH} height={HEIGHT} />
      {stripes.map((x) => (
        <polygon
          key={x}
          className={styles.stripe}
          points={`${x + 420},0 ${x + 590},0 ${x + 170},${HEIGHT} ${x},${HEIGHT}`}
        />
      ))}
      <rect width={WIDTH} height={20} fill={color} />
      <Words y={104} size={36} tone="muted" weight={600}>
        {top}
      </Words>
      {children}
      <Words x={EDGE} y={HEIGHT - 52} size={34} room={420} anchor="start" weight={800}>
        Climbing the Ranks
      </Words>
      <Words
        x={WIDTH - EDGE}
        y={HEIGHT - 52}
        size={28}
        room={500}
        anchor="end"
        tone="muted"
        weight={500}
      >
        {SITE_URL.replace(/^https?:\/\//, "")}
      </Words>
    </svg>
  );
}
