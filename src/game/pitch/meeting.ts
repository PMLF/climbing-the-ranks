import type { Chance } from "./aim";
import type { Skeleton } from "./body";
import {
  decideFinish,
  finisherPose,
  LAST_SWING,
  servedFrom,
  SERVICE_TIME,
  serviceAt,
  swingTiming,
  type Service,
} from "./finish";
import {
  CROSS_TIME,
  crossAt,
  crossedFrom,
  decideHeader,
  headerPose,
  LAST_JUMP,
  leapTiming,
  type Header,
  type Leap,
} from "./header";
import type { Rng } from "../rng";
import { placeOf, spotOf } from "./runners";
import type { Vec } from "./vec";

/**
 * A ball that comes in from the side and is sent at goal first time, with the head or with
 * the foot. Time 0 is when it gets to where it can be met.
 */
export type Meeting =
  | { by: "head"; chance: Chance; side: 1 | -1; window: number }
  | { by: "foot"; service: Service; window: number };

/** The same questions, whichever part of the body it is. */
export interface Way {
  chance: Chance;
  side: 1 | -1;
  /** From the ball being played in to it getting there. */
  travels: number;
  lastCall: number;
  servedFrom: Vec;
  ballAt: (time: number) => Vec;
  /** How good acting now would be: 1 meets it cleanly. */
  timing: (time: number) => number;
  decide: (leap: Leap | null, rng: Rng) => Header;
  /** Where the player's own coordinates start, and how far they are turned. */
  place: { at: Vec; turn: number };
  pose: (time: number, play: Header | null, ball: Vec) => Skeleton;
  /** How far from the goal line the player is. */
  out: (time: number, pose: Skeleton) => number;
}

export function wayOfMeeting(meeting: Meeting): Way {
  const { window } = meeting;
  if (meeting.by === "foot") {
    const { service } = meeting;
    const { chance, line, side } = service;
    return {
      chance,
      side,
      travels: SERVICE_TIME,
      lastCall: LAST_SWING,
      servedFrom: servedFrom(service),
      ballAt: (time) => serviceAt(time, service),
      timing: (time) => swingTiming(time, window),
      decide: (leap, rng) => decideFinish(leap, window, service, rng),
      place: placeOf(line),
      pose: (time, play) => finisherPose(time, service, play),
      out: (time) => spotOf(line, Math.min(time, 0.3))[2],
    };
  }
  const { chance, side } = meeting;
  const { spot } = chance;
  return {
    chance,
    side,
    travels: CROSS_TIME,
    lastCall: LAST_JUMP,
    servedFrom: crossedFrom(chance, side),
    ballAt: (time) => crossAt(time, chance, side),
    timing: (time) => leapTiming(time, window),
    decide: (leap, rng) => decideHeader(leap, window, chance, rng),
    // Movements are worked out towards +z; here the goal is the other way.
    place: { at: [spot[0], 0, spot[2]], turn: Math.PI },
    pose: (time, play, ball) =>
      headerPose(time, play, [spot[0] - ball[0], ball[1], spot[2] - ball[2]]),
    out: (_, pose) => spot[2] - pose.pelvis[2],
  };
}
