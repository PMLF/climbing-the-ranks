import type { TackleStyle } from "../pitch/tackle";
import type { Risk, Tier } from "../dice";
import type { Duty } from "../pitch/aerial";
import type { StopStyle } from "../pitch/stop";
import type { Template } from "../pitch/generate";
import type { Attribute, Position } from "../player";
import { ATTACK } from "./attack";
import { DEFENCE } from "./defence";
import { KEEPER } from "./keeper";
import { MIDFIELD } from "./midfield";

/**
 * Key moments of a match. During a match the player faces a few of them and chooses
 * how to play each one. The choice, the roll and the table below decide what happens,
 * so what the player does changes the score and their own numbers.
 *
 * Text can use {player}, {club}, {opponent}, {coach} and {captain}.
 */

export type MomentGroup = "GK" | "DEF" | "MID" | "ATT";
/** What kind of moment it is decides what each result means (see MOMENT_RESULTS). */
export type MomentKind = "attack" | "build" | "defend" | "save" | "penalty" | "their-penalty";

/** A good season's average rating. Those who defend are marked lower. */
export const GOOD_SEASON: Record<MomentGroup, number> = { GK: 6.4, DEF: 6.5, MID: 6.8, ATT: 6.8 };

export const POSITION_GROUP: Record<Position, MomentGroup> = {
  GK: "GK",
  RB: "DEF",
  CB: "DEF",
  LB: "DEF",
  CDM: "MID",
  CM: "MID",
  CAM: "ATT",
  LW: "ATT",
  RW: "ATT",
  ST: "ATT",
};

export type MomentResult =
  "goal" | "assist" | "team goal" | "chance" | "keep" | "lost" | "clear" | "beaten" | "concede";

/**
 * What happens, and how the player's match rating changes, for each kind, risk and roll.
 * Only a goalkeeper's mistake is a goal for the other side: anyone else's costs rating.
 * Goalkeepers do not set up goals, and defenders only when they take a risk.
 */
export const MOMENT_RESULTS: Record<
  MomentKind,
  Record<Risk, Record<Tier, { result: MomentResult; rating: number }>>
> = {
  attack: {
    safe: {
      disaster: { result: "lost", rating: -0.5 },
      setback: { result: "keep", rating: 0 },
      success: { result: "keep", rating: 0.3 },
      triumph: { result: "assist", rating: 0.9 },
    },
    balanced: {
      disaster: { result: "lost", rating: -0.9 },
      setback: { result: "lost", rating: -0.3 },
      success: { result: "chance", rating: 0.7 },
      triumph: { result: "goal", rating: 1.3 },
    },
    risky: {
      disaster: { result: "lost", rating: -1.2 },
      setback: { result: "lost", rating: -0.5 },
      success: { result: "goal", rating: 1.3 },
      triumph: { result: "goal", rating: 1.8 },
    },
  },
  // Most penalties go in, and missing one is remembered.
  penalty: {
    safe: {
      disaster: { result: "lost", rating: -1.0 },
      setback: { result: "lost", rating: -0.7 },
      success: { result: "goal", rating: 0.9 },
      triumph: { result: "goal", rating: 1.1 },
    },
    balanced: {
      disaster: { result: "lost", rating: -1.1 },
      setback: { result: "lost", rating: -0.7 },
      success: { result: "goal", rating: 1.0 },
      triumph: { result: "goal", rating: 1.2 },
    },
    risky: {
      disaster: { result: "lost", rating: -1.4 },
      setback: { result: "lost", rating: -0.9 },
      success: { result: "goal", rating: 1.2 },
      triumph: { result: "goal", rating: 1.4 },
    },
  },
  // Most of them go in past a goalkeeper too, and nobody blames him for it.
  "their-penalty": {
    safe: {
      disaster: { result: "concede", rating: -0.2 },
      setback: { result: "concede", rating: -0.1 },
      success: { result: "concede", rating: 0 },
      triumph: { result: "clear", rating: 0.7 },
    },
    balanced: {
      disaster: { result: "concede", rating: -0.3 },
      setback: { result: "concede", rating: -0.1 },
      success: { result: "concede", rating: 0 },
      triumph: { result: "clear", rating: 0.9 },
    },
    risky: {
      disaster: { result: "concede", rating: -0.4 },
      setback: { result: "concede", rating: -0.2 },
      success: { result: "clear", rating: 0.9 },
      triumph: { result: "clear", rating: 1.1 },
    },
  },
  build: {
    safe: {
      disaster: { result: "lost", rating: -0.4 },
      setback: { result: "keep", rating: -0.1 },
      success: { result: "keep", rating: 0.3 },
      triumph: { result: "keep", rating: 0.6 },
    },
    balanced: {
      disaster: { result: "lost", rating: -0.7 },
      setback: { result: "lost", rating: -0.3 },
      success: { result: "keep", rating: 0.6 },
      triumph: { result: "assist", rating: 1.0 },
    },
    risky: {
      disaster: { result: "lost", rating: -1.1 },
      setback: { result: "lost", rating: -0.5 },
      success: { result: "assist", rating: 1.1 },
      triumph: { result: "goal", rating: 1.6 },
    },
  },
  defend: {
    safe: {
      disaster: { result: "beaten", rating: -1.0 },
      setback: { result: "keep", rating: -0.2 },
      success: { result: "clear", rating: 0.4 },
      triumph: { result: "clear", rating: 0.7 },
    },
    balanced: {
      disaster: { result: "beaten", rating: -1.2 },
      setback: { result: "keep", rating: -0.3 },
      success: { result: "clear", rating: 0.7 },
      triumph: { result: "clear", rating: 1.1 },
    },
    risky: {
      disaster: { result: "beaten", rating: -1.6 },
      setback: { result: "beaten", rating: -0.9 },
      success: { result: "clear", rating: 1.0 },
      triumph: { result: "assist", rating: 1.5 },
    },
  },
  save: {
    safe: {
      disaster: { result: "concede", rating: -1.0 },
      setback: { result: "keep", rating: -0.2 },
      success: { result: "clear", rating: 0.4 },
      triumph: { result: "clear", rating: 0.7 },
    },
    balanced: {
      disaster: { result: "concede", rating: -1.2 },
      setback: { result: "keep", rating: -0.3 },
      success: { result: "clear", rating: 0.7 },
      triumph: { result: "clear", rating: 1.1 },
    },
    risky: {
      disaster: { result: "concede", rating: -1.6 },
      setback: { result: "concede", rating: -0.9 },
      success: { result: "clear", rating: 1.0 },
      triumph: { result: "clear", rating: 1.5 },
    },
  },
};

export interface MomentOption {
  id: string;
  label: string;
  risk: Risk;
  attribute: Attribute;
  /** Texts for disaster, setback, success and triumph. They must fit the result table. */
  texts: Record<Tier, string>;
  /** Set when the choice is a shot at goal, which can be taken in 3D instead of rolled. */
  shotFrom?: ShotSpot;
  /** Set when the choice is a tackle, which can be timed in 3D instead of rolled. */
  tackle?: TackleStyle;
  /** Set when the choice is facing a shot, which can be done in 3D: where it comes from. */
  facing?: ShotFaced;
  /** Set when the choice is heading a cross at goal in 3D: where the ball is met. */
  header?: BallSpot;
  /** The same, hit first time with the foot. */
  finish?: BallSpot & { drops: boolean };
  /** Set when the choice is dealing with a cross into the player's own box in 3D. */
  aerial?: BallSpot & { duty: Duty };
  /** Set when the choice is sending a cross on to a team-mate in 3D: where it is met. */
  layOff?: BallSpot & LayOffHow;
  /** Set when the choice is stopping a forward near goal in 3D, and how. */
  stop?: StopStyle;
}

export interface LayOffHow {
  by: "head" | "foot";
  /** Played in from midfield, with a defender against the player's back. */
  held?: true;
}

/** Whether it is played in 3D from start to finish, rather than one choice of it. */
export const isWhole = ({ open, deadBall, corner }: Moment): boolean =>
  open !== undefined || deadBall === true || corner === true;

export const isPlayable = (option: MomentOption): boolean =>
  option.shotFrom !== undefined ||
  option.tackle !== undefined ||
  option.facing !== undefined ||
  option.header !== undefined ||
  option.finish !== undefined ||
  option.aerial !== undefined ||
  option.stop !== undefined ||
  option.layOff !== undefined;

/** Metres to the right of the goal's middle, seen by the shooter, and out from the line. */
export interface ShotSpot {
  right: number;
  out: number;
  /** A free kick: a wall stands ten yards away, and the side changes from one to the next. */
  wall?: true;
  /** Over a keeper who is this far off the line. */
  stands?: number;
}

/** A shot the player faces. */
export interface ShotFaced extends ShotSpot {
  /** How hard it is hit, in metres per second. */
  speed: number;
  /** How far off the line the keeper comes. */
  stands: number;
}

/** Where a cross is met. `right` is towards the side it comes from, which can be either. */
export type BallSpot = ShotSpot;

export type SetPiece = "penalties" | "freeKicks";

export interface Moment {
  id: string;
  group: MomentGroup;
  kind: MomentKind;
  title: string;
  /** Ways of telling how it begins. */
  openings: readonly string[];
  options: [MomentOption, MomentOption, MomentOption];
  /**
   * Set when all of it can be played in 3D, choosing on the run: what kind of play it is.
   * The options are then its three acts, from safe to risky.
   */
  open?: Template;
  /** Set when all of it is one shot at a ball that is lying still. */
  deadBall?: true;
  /** Set when all of it is a corner to take: who to look for is chosen in the run-up. */
  corner?: true;
  /** Only for some of the group: a centre-back is seldom out on the wing. */
  positions?: readonly Position[];
  /**
   * Only for whoever takes them at the club, from any position but goal. It comes up as often
   * as in life, and not in turn like the rest.
   */
  takes?: SetPiece;
  /** Only in a shoot-out, with other words for a kick that can win it or lose it. */
  shootOut?: Record<"won" | "lost", readonly string[]>;
  /** Ways of telling how it begins for the second in line, when the first is not there. */
  asSecond?: readonly string[];
}

export const MOMENTS: readonly Moment[] = [...ATTACK, ...MIDFIELD, ...DEFENCE, ...KEEPER];

export function momentsFor(position: Position): Moment[] {
  return MOMENTS.filter(
    ({ group, positions, takes, shootOut }) =>
      !takes &&
      !shootOut &&
      group === POSITION_GROUP[position] &&
      (positions?.includes(position) ?? true),
  );
}

export const setPiece = (piece: SetPiece): Moment => MOMENTS.find(({ takes }) => takes === piece)!;

export function getMoment(id: string): Moment | undefined {
  return MOMENTS.find((moment) => moment.id === id);
}
