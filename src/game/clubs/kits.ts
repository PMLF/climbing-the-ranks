/**
 * What a team wears. A kit is written as "primary secondary pattern shorts [socks]", and socks
 * with hoops as "black/white".
 */

export const KIT_PATTERNS = [
  "solid",
  "stripes",
  "hoops",
  "halves",
  "quarters",
  "sash",
  "sleeves",
  "centre",
  "band",
] as const;
export type KitPattern = (typeof KIT_PATTERNS)[number];

export interface Kit {
  primary: string;
  secondary: string;
  pattern: KitPattern;
  shorts: string;
  socks: string;
  /** The second colour of socks with hoops. */
  sockHoops?: string;
}

const COLOURS: Record<string, string> = {
  red: "#c8102e",
  garnet: "#a4123f",
  claret: "#7a1f3d",
  maroon: "#7f1d1d",
  blue: "#0b4ea2",
  royal: "#1d5fbf",
  navy: "#10264d",
  sky: "#6cb4ee",
  white: "#ffffff",
  cream: "#f3ead0",
  silver: "#c9ced3",
  grey: "#64748b",
  black: "#111111",
  green: "#1b7f3b",
  forest: "#0f4d2a",
  mint: "#9fe0c4",
  lime: "#b6e04a",
  teal: "#0f766e",
  yellow: "#f5c400",
  gold: "#d4a017",
  orange: "#f26a1b",
  purple: "#5b2a86",
  pink: "#f29bb7",
};

const isPattern = (word: string | undefined): word is KitPattern =>
  (KIT_PATTERNS as readonly (string | undefined)[]).includes(word);

export function kit(text: string): Kit {
  const [first, second, pattern, short, sock] = text.trim().split(/\s+/);
  const colour = (word: string | undefined): string => {
    const found = COLOURS[word ?? ""];
    if (!found) throw new Error(`Unknown colour "${word}" in kit "${text}"`);
    return found;
  };
  if (!isPattern(pattern)) throw new Error(`Unknown pattern in kit "${text}"`);
  const [plain, hoops] = (sock ?? first ?? "").split("/");
  return {
    primary: colour(first),
    secondary: colour(second),
    pattern,
    shorts: colour(short),
    socks: colour(plain),
    ...(hoops ? { sockHoops: colour(hoops) } : {}),
  };
}

const channels = (hex: string) => [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16));

/** How different two colours look, roughly: 0 is the same. */
export function difference(one: string, other: string): number {
  const [a, b] = [channels(one), channels(other)];
  return Math.hypot(...a.map((value, i) => value - b[i]!));
}

/** Two shirts closer than this are hard to tell apart. */
export const CLASH = 130;

/** The colours a shirt is mostly made of. */
const mainColours = ({ primary, secondary, pattern }: Kit): string[] =>
  ["stripes", "hoops", "halves", "quarters"].includes(pattern) ? [primary, secondary] : [primary];

/** Whether any main colour of one shirt could be taken for one of the other. */
const alike = (one: Kit, other: Kit): boolean =>
  mainColours(one).some((a) => mainColours(other).some((b) => difference(a, b) <= CLASH));

const PLAIN: readonly Kit[] = [kit("white black solid white"), kit("black white solid black")];

/**
 * What both teams wear. The home side plays in its own colours. The visitors do too when
 * nobody could mix the teams up, and otherwise change to their away kit.
 */
export function kitsFor(
  home: { home: Kit },
  away: { home: Kit; away: Kit },
): { home: Kit; away: Kit } {
  const choices = [away.home, away.away];
  const worn =
    choices.find((choice) => !alike(home.home, choice)) ??
    [away.away, away.home, ...PLAIN].find(
      (choice) => difference(home.home.primary, choice.primary) > CLASH,
    )!;
  return { home: home.home, away: worn };
}
