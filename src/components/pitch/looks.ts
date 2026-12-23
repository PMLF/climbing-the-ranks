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
  boards: ["#14804f", "#e8ece9", "#20402f", "#e0a72e"],
  crowd: ["#1f7d52", "#aeb8b1", "#2c4a3b", "#66756c", "#a08f62"],
  faces: ["#a87f63", "#6b4a35", "#8f6748", "#b88f74"],
  ball: "#f7f8f5",
  ballPatch: "#1d2422",
  aim: "#c4ff8a",
} as const;
