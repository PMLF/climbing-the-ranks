import styles from "./ui.module.css";

const PATHS = {
  story: "M4 5h16v11H9l-5 4V5z",
  you: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 20c1.5-4 4.5-5 8-5s6.5 1 8 5",
  people:
    "M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM2.5 20c1-3.5 3.5-4.5 6.5-4.5s5.5 1 6.5 4.5M16 4.5a3.5 3.5 0 0 1 0 6.5M17.5 15.5c2 .5 3.3 2 4 4.5",
  club: "M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6l8-3z",
  mark: "M5 19h4v-4h4v-4h4V7h3M14 4h6v6",
  help: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM9.4 9.6a2.6 2.6 0 1 1 3.9 2.3c-.9.5-1.3 1-1.3 2M12 16.8v.1",
  call: "M6.5 3.5l3 4.5-2 2.2c1.2 2.6 3.2 4.6 5.8 5.8l2.2-2 4.5 3-1.5 3.5C11 21 3 13 3 5l3.5-1.5zM15 3.5l5 5M20 3.5l-5 5",
  message: "M4 5h16v11H9l-5 4V5zM8.5 10.5v.1M12 10.5v.1M15.5 10.5v.1",
  note: "M6 3h9l4 4v14H6V3zM15 3v4h4M9 12h7M9 16h5",
  sight:
    "M2.5 12C5 7.5 8.2 5.5 12 5.5s7 2 9.5 6.5c-2.5 4.5-5.7 6.5-9.5 6.5S5 16.5 2.5 12zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z",
  chapter: "M5 5l8 7-8 7V5zM18 5v14",
  close: "M6 6l12 12M18 6L6 18",
  pause: "M9 5v14M15 5v14",
  sound: "M4 9.5v5h3.5L12 18.5v-13L7.5 9.5H4zM15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11",
  silence: "M4 9.5v5h3.5L12 18.5v-13L7.5 9.5H4zM16 9.5l5 5M21 9.5l-5 5",
  share: "M12 15V4M8 7.5l4-4 4 4M6 11H5v9h14v-9h-1",
  challenge: "M6 21V4M6 5h11l-2.5 3.5L17 12H6",
  download: "M12 4v11M7 10.5l5 5 5-5M5 20h14",
  play: "M8 5l11 7-11 7V5z",
  ball: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 8l3.8 2.8-1.45 4.45h-4.7L8.2 10.8 12 8zM12 8V3.2M15.8 10.8l4.6-1.5M14.35 15.25l2.85 3.9M9.65 15.25L6.8 19.15M8.2 10.8L3.6 9.3",
  "sub-on": "M12 20V5M6 11l6-6 6 6",
  "sub-off": "M12 4v15M6 13l6 6 6-6",
  arrow: "M4 12h15M13 6l6 6-6 6",
  up: "M6 14l6-6 6 6",
  even: "M6 12h12",
  energy: "M13 3L5 14h6l-1 7 8-11h-6l1-7z",
  star: "M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.9-5.2-2.8-5.2 2.8 1-5.9L3.5 9.7l5.9-.8L12 3.5z",
  injury: "M9.5 4h5v5.5H20v5h-5.5V20h-5v-5.5H4v-5h5.5V4z",
  training: "M3 10v4M6 7v10M18 7v10M21 10v4M6 12h12",
  clock: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7v5l3.5 2",
  happy: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM8 14c1 1.8 2.4 2.6 4 2.6s3-.8 4-2.6M9 9v.8M15 9v.8",
  neutral: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM8.5 15h7M9 9v.8M15 9v.8",
  unhappy:
    "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM8 16.4c1-1.8 2.4-2.6 4-2.6s3 .8 4 2.6M9 9v.8M15 9v.8",
} as const;

/** A simple line icon, decorative: it is always next to a word or a labelled button. */
export function Icon({ name, size = 18 }: { name: keyof typeof PATHS; size?: number }) {
  return (
    <svg
      className={styles.icon}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <path d={PATHS[name]} />
    </svg>
  );
}

/** Three bars, as on a phone's signal: how much is being asked for. The word stands beside it. */
export function Level({ of }: { of: 1 | 2 | 3 }) {
  return (
    <svg className={styles.icon} width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
      {[1, 2, 3].map((bar) => (
        <rect
          key={bar}
          className={bar <= of ? undefined : styles.levelOff}
          x={bar * 5 - 4}
          y={15 - bar * 4.5}
          width="3.5"
          height={bar * 4.5}
          rx="1"
          fill="currentColor"
        />
      ))}
    </svg>
  );
}

const MATCH_LABELS = {
  goal: "Goal",
  yellow: "Yellow card",
  red: "Red card",
  "sub-on": "Substitution, coming on",
  "sub-off": "Substitution, going off",
} as const;

/** What happened, as a picture with the words for anyone who cannot see it. */
export function MatchIcon({ kind }: { kind: keyof typeof MATCH_LABELS }) {
  return (
    <span
      className={`${styles.matchIcon} ${styles[`icon_${kind.replace("-", "_")}`]}`}
      title={MATCH_LABELS[kind]}
    >
      {kind === "yellow" || kind === "red" ? (
        <span className={styles.cardShape} aria-hidden="true" />
      ) : (
        <Icon name={kind === "goal" ? "ball" : kind} size={16} />
      )}
      <span className={styles.visuallyHidden}>{MATCH_LABELS[kind]}:</span>
    </span>
  );
}
