import styles from "./ui.module.css";

const PATHS = {
  story: "M4 5h16v11H9l-5 4V5z",
  you: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 20c1.5-4 4.5-5 8-5s6.5 1 8 5",
  people:
    "M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM2.5 20c1-3.5 3.5-4.5 6.5-4.5s5.5 1 6.5 4.5M16 4.5a3.5 3.5 0 0 1 0 6.5M17.5 15.5c2 .5 3.3 2 4 4.5",
  club: "M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6l8-3z",
  mark: "M5 19h4v-4h4v-4h4V7h3M14 4h6v6",
  close: "M6 6l12 12M18 6L6 18",
  pause: "M9 5v14M15 5v14",
  play: "M8 5l11 7-11 7V5z",
  ball: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 8l3.8 2.8-1.45 4.45h-4.7L8.2 10.8 12 8zM12 8V3.2M15.8 10.8l4.6-1.5M14.35 15.25l2.85 3.9M9.65 15.25L6.8 19.15M8.2 10.8L3.6 9.3",
  "sub-on": "M12 20V5M6 11l6-6 6 6",
  "sub-off": "M12 4v15M6 13l6 6 6-6",
  arrow: "M4 12h15M13 6l6 6-6 6",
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
