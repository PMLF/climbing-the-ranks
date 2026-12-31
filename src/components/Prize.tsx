import type { Prize } from "@/game/honours";
import styles from "./ui.module.css";

/** Drawn on 48 by 48: what is gold, what is a darker gold, and what it stands on. */
const DRAWN: Record<Prize, { gold: string; shade?: string; base?: string }> = {
  trophy: {
    gold: "M14 6h20v10c0 8-4 13-8 14v5h-4v-5c-4-1-8-6-8-14V6z",
    shade:
      "M14 9H7v4c0 6 3 9 8 10l-1-3c-3-1-4-3-4-7v-1h4V9zM34 9h7v4c0 6-3 9-8 10l1-3c3-1 4-3 4-7v-1h-4V9z",
    base: "M17 35h14v3h2v5H15v-5h2z",
  },
  ball: {
    gold: "M24 33a14 14 0 1 0 0-28 14 14 0 0 0 0 28z",
    shade:
      "M24 13.5l5.6 4.1-2.1 6.6h-7l-2.1-6.6L24 13.5zM24 5l3.6 1-3.6 2.8L20.4 6 24 5zM37.4 15l.6 4-2.6 1.6-.9-4.3 2.9-1.3zM10.6 15l-.6 4 2.6 1.6.9-4.3-2.9-1.3zM32.5 27.4l-.6 3-3.9 2-.2-3.2 4.7-1.8zM15.5 27.4l.6 3 3.9 2 .2-3.2-4.7-1.8z",
    base: "M18 34h12l2 4v5H16v-5z",
  },
  boot: {
    gold: "M7 9c4 3 9 3 12-1 3 8 9 11 17 13 6 1.5 8 5 6 9H7c-2-7-2-14 0-21z",
    shade: "M7 30h35v3H7zM22 13l5-2M25 16l5-2M28.5 18.5l5-2",
    base: "M15 36h18v7H15z",
  },
  star: {
    gold: "M24 14a14 14 0 1 1 0 28 14 14 0 0 1 0-28z",
    shade: "M24 19l2.7 5.5 6 .9-4.350 4.2 1 6L24 32.7l-5.350 2.9 1-6-4.350-4.2 6-.9L24 19z",
    base: "M14 4h7l4 9-5 2zM34 4h-7l-4 9 5 2z",
  },
  promotion: {
    gold: "M24 4l17 16h-9l-8-7.5L16 20H7L24 4z",
    shade: "M24 17l17 16h-9l-8-7.5L16 33H7l17-16z",
    base: "M24 30l12 12h-8l-4-4-4 4h-8l12-12z",
  },
};

/** A picture of what was won, decorative: its name is always next to it. */
export function PrizeIcon({
  prize,
  size = 24,
  ...at
}: {
  prize: Prize;
  size?: number;
  /** Inside another picture. */
  x?: number;
  y?: number;
}) {
  const { gold, shade, base } = DRAWN[prize];
  return (
    <svg
      {...at}
      className={styles.prize}
      data-prize={prize}
      width={size}
      height={size}
      viewBox="0 0 48 48"
      aria-hidden="true"
      focusable="false"
    >
      {base ? <path className={styles.prizeBase} d={base} /> : null}
      <path className={styles.prizeGold} d={gold} />
      {shade ? <path className={styles.prizeShade} d={shade} /> : null}
    </svg>
  );
}
