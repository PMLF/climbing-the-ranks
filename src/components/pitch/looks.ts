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

interface Kit {
  primary: string;
  secondary: string;
}

function clothes({ primary, secondary }: Kit): Pick<Look, "shirt" | "trim" | "shorts" | "socks"> {
  return { shirt: primary, trim: secondary, shorts: secondary, socks: primary };
}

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
  fans: readonly string[];
}

export const PRACTICE_CAST: Cast = {
  player: HOME_LOOK,
  number: 9,
  mate: { ...HOME_LOOK, skin: "#8a5a3c", hair: "#17120f" },
  keeper: KEEPER_LOOK,
  goalie: { ...KEEPER_LOOK, skin: HOME_LOOK.skin, hair: HOME_LOOK.hair },
  forward: {
    ...HOME_LOOK,
    ...clothes({ primary: "#c8102e", secondary: "#ffffff" }),
    skin: "#8a5a3c",
    hair: "#17120f",
  },
  fans: ["#1f7d52", "#aeb8b1", "#2c4a3b", "#66756c", "#a08f62"],
};

const channels = (hex: string) => [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16));

/** How different two colours look, roughly: 0 is the same. */
export const difference = (one: string, other: string): number => {
  const [a, b] = [channels(one), channels(other)];
  return Math.hypot(...a.map((value, i) => value - b[i]!));
};

/** Goalkeepers wear a colour of their own when their club's would clash. */
const KEEPER_SHIRTS = ["#e0b13a", "#e8622c", "#8a4fc4"] as const;
const CLASH = 130;
const WHITE: Kit = { primary: "#ffffff", secondary: "#1b1f1d" };
const BLACK: Kit = { primary: "#1b1f1d", secondary: "#ffffff" };

/** The player in goal: a colour nobody else on the pitch wears. */
function goalieIn(forward: string): Look {
  const shirt = KEEPER_SHIRTS.find((color) => difference(color, forward) > CLASH)!;
  const worn = { shirt, trim: shirt, socks: shirt };
  return { ...KEEPER_LOOK, ...worn, skin: HOME_LOOK.skin, hair: HOME_LOOK.hair };
}

/** The player's club against another one. `faces` picks how the opponent looks. */
export function castFor(own: Kit, other: Kit, number: number, faces: number): Cast {
  // Also not the colour of the grass, or of the dark stand behind the goal.
  const behind = [own.primary, SCENERY.grass[1], SCENERY.stand];
  const clear = (shirt: string) => behind.every((color) => difference(shirt, color) > CLASH);
  const shirt = [other.primary, other.secondary, ...KEEPER_SHIRTS].find(clear) ?? KEEPER_SHIRTS[0];
  const skin = SCENERY.faces[faces % SCENERY.faces.length]!;
  // Two clubs in the same colour: the other one turns its kit around, or plays in white.
  const away = [other, { primary: other.secondary, secondary: other.primary }, WHITE, BLACK].find(
    (kit) => difference(kit.primary, own.primary) > CLASH,
  )!;
  return {
    player: { ...HOME_LOOK, ...clothes(own) },
    number,
    mate: { ...HOME_LOOK, ...clothes(own), skin: "#8a5a3c", hair: "#17120f" },
    forward: { ...KEEPER_LOOK, gloves: undefined, ...clothes(away), skin },
    keeper: {
      ...KEEPER_LOOK,
      shirt,
      trim: shirt,
      socks: shirt,
      skin,
    },
    goalie: goalieIn(away.primary),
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
  net: "#c5cec8",
  stand: "#1c2a24",
  roof: "#17221f",
  lamp: "#f6fbe9",
  boards: ["#20402f", "#e0a72e"],
  faces: ["#a87f63", "#6b4a35", "#8f6748", "#b88f74"],
  ball: "#f7f8f5",
  ballPatch: "#1d2422",
  aim: "#c4ff8a",
} as const;
