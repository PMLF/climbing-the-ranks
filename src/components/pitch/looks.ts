import { CLASH, difference, type Kit } from "@/game/clubs/kits";
import type { Look } from "./Figure";

/** Everything drawn on the 3D pitch gets its colour here. */
export const HOME_LOOK: Look = {
  shirt: "#1f9d63",
  trim: "#f2f5f0",
  shorts: "#f2f5f0",
  socks: "#1f9d63",
  skin: "#e0a77e",
  hair: "#4a2f1c",
  boots: "#f0b429",
};

export const KEEPER_LOOK: Look = {
  shirt: "#e0b13a",
  trim: "#e0b13a",
  shorts: "#1b1f1d",
  socks: "#e0b13a",
  skin: "#8a5a3c",
  hair: "#17120f",
  boots: "#15181a",
  gloves: "#f2f5f0",
};

type Clothes = Pick<Look, "shirt" | "trim" | "shorts" | "socks" | "sockHoops" | "pattern">;

const clothes = ({ primary, secondary, shorts, socks, sockHoops, pattern }: Kit): Clothes => ({
  shirt: primary,
  trim: secondary,
  shorts,
  socks,
  sockHoops,
  pattern,
});

/** Who is on the pitch, what they wear and whose supporters are behind the goal. */
export interface Cast {
  player: Look;
  number: number;
  /** Another player of the same team. */
  mate: Look;
  keeper: Look;
  /** The player, when the player is the goalkeeper. */
  goalie: Look;
  /** An outfield player of the other team. */
  forward: Look;
  /** The colours in the stands. None at practice, where nobody is watching. */
  fans: readonly string[];
}

/** Goalkeepers wear a colour of their own when their club's would clash. */
const KEEPER_SHIRTS = ["#e0b13a", "#e8622c", "#8a4fc4"] as const;

/** The training vest of a side, over the shirts of the club. */
const BIBS = { orange: "#f07a1f", yellow: "#f3e04a" } as const;

/** Practice is one half of the squad against the other. */
export const PRACTICE_CAST: Cast = {
  player: { ...HOME_LOOK, bib: BIBS.orange },
  number: 9,
  mate: { ...HOME_LOOK, skin: "#8a5a3c", hair: "#17120f", bib: BIBS.orange },
  keeper: {
    ...KEEPER_LOOK,
    shirt: KEEPER_SHIRTS[2],
    trim: KEEPER_SHIRTS[2],
    socks: KEEPER_SHIRTS[2],
  },
  goalie: {
    ...KEEPER_LOOK,
    shirt: KEEPER_SHIRTS[2],
    trim: KEEPER_SHIRTS[2],
    socks: KEEPER_SHIRTS[2],
    skin: HOME_LOOK.skin,
    hair: HOME_LOOK.hair,
  },
  forward: { ...HOME_LOOK, skin: "#8a5a3c", hair: "#17120f", bib: BIBS.yellow },
  fans: [],
};

/** The player in goal: a colour nobody else on the pitch wears. */
function goalieIn(forward: string): Look {
  const shirt = KEEPER_SHIRTS.find((color) => difference(color, forward) > CLASH)!;
  const worn = { shirt, trim: shirt, socks: shirt };
  return { ...KEEPER_LOOK, ...worn, skin: HOME_LOOK.skin, hair: HOME_LOOK.hair };
}

/** The player's club against another one, in what they wear. `faces` picks how the opponent looks. */
export function castFor(own: Kit, other: Kit, number: number, faces: number): Cast {
  // Also not the colour of the grass, or of the dark stand behind the goal.
  const behind = [own.primary, SCENERY.grass[1], SCENERY.stand];
  const clear = (shirt: string) => behind.every((color) => difference(shirt, color) > CLASH);
  const shirt = [other.primary, other.secondary, ...KEEPER_SHIRTS].find(clear) ?? KEEPER_SHIRTS[0];
  const skin = SCENERY.faces[faces % SCENERY.faces.length]!;
  return {
    player: { ...HOME_LOOK, ...clothes(own) },
    number,
    mate: { ...HOME_LOOK, ...clothes(own), skin: "#8a5a3c", hair: "#17120f" },
    forward: { ...KEEPER_LOOK, gloves: undefined, ...clothes(other), skin },
    keeper: {
      ...KEEPER_LOOK,
      shirt,
      trim: shirt,
      socks: shirt,
      skin,
    },
    goalie: goalieIn(other.primary),
    fans: [own.primary, own.secondary, own.primary, "#66756c", "#aeb8b1"],
  };
}

export const SCENERY = {
  sky: "#22343a",
  light: "#fbfff4",
  skyLight: "#cfe6ee",
  groundLight: "#24402f",
  grass: ["#2b7543", "#37874f"],
  line: "#e6ede8",
  frame: "#f4f6f4",
  flag: "#e0a72e",
  net: "#c5cec8",
  stand: "#1c2a24",
  roof: "#17221f",
  lamp: "#f6fbe9",
  boards: ["#20402f", "#e0a72e"],
  faces: ["#a87f63", "#6b4a35", "#8f6748", "#b88f74"],
  ball: "#f7f8f5",
  ballPatch: "#1d2422",
  aim: "#c4ff8a",
  /** The right moment. */
  now: "#ffffff",
} as const;

/** What is won, and what it is won on. */
export const PRIZES = {
  gold: "#f0bd3a",
  /** So that gold is never as dark as what is behind it. */
  glow: "#6b4608",
  dark: "#8f6414",
  wood: "#2a1d16",
  steps: "#eef2ef",
  stand: "#16302a",
  confetti: ["#f0bd3a", "#f7f8f5"],
} as const;

/** The rest of a team, who do not all look the same. */
export const teamOf = (mate: Look, size: number): Look[] =>
  Array.from({ length: size }, (_, i) => ({
    ...mate,
    skin: SCENERY.faces[i % SCENERY.faces.length]!,
    hair: i % 3 === 1 ? HOME_LOOK.hair : mate.hair,
  }));
