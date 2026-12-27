import type { Aim, Chance } from "./aim";
import type { Skeleton } from "./body";
import {
  BEST_SWING,
  decideFinish,
  finisherPose,
  servedFrom,
  SERVICE_TIME,
  serviceAt,
  type Service,
} from "./finish";
import {
  BEST,
  CROSS_TIME,
  crossAt,
  crossedFrom,
  decideHeader,
  headerPose,
  type Header,
} from "./header";
import type { Rng } from "../rng";
import { hipsOf } from "./posed";
import { among, follow, type Followed, type Tried } from "./rebound";
import { placeOf, spotOf } from "./runners";
import type { Vec } from "./vec";

/**
 * A ball that comes in from the side and is sent at goal first time, with the head or with
 * the foot. Time 0 is when it gets to where it can be met.
 */
export type Meeting =
  { by: "head"; chance: Chance; side: 1 | -1 } | { by: "foot"; service: Service };

/** The same questions, whichever part of the body it is. */
export interface Way {
  chance: Chance;
  side: 1 | -1;
  /** From the ball being played in to it getting there. */
  travels: number;
  /** When it stops for the player to choose where it goes. */
  holds: number;
  servedFrom: Vec;
  ballAt: (time: number) => Vec;
  decide: (aim: Aim, rng: Rng) => Header;
  /** Where the player's own coordinates start, and how far they are turned. */
  place: { at: Vec; turn: number };
  pose: (time: number, play: Header | null, ball: Vec) => Skeleton;
  /** How far from the goal line the player is. */
  out: (time: number, pose: Skeleton) => number;
}

export function wayOfMeeting(meeting: Meeting): Way {
  if (meeting.by === "foot") {
    const { service } = meeting;
    const { chance, line, side } = service;
    return {
      chance,
      side,
      travels: SERVICE_TIME,
      holds: BEST_SWING,
      servedFrom: servedFrom(service),
      ballAt: (time) => serviceAt(time, service),
      decide: (aim, rng) => decideFinish(aim, service, rng),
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
    holds: BEST,
    servedFrom: crossedFrom(chance, side),
    ballAt: (time) => crossAt(time, chance, side),
    decide: (aim, rng) => decideHeader(aim, chance, rng),
    // Movements are worked out towards +z; here the goal is the other way.
    place: { at: [spot[0], 0, spot[2]], turn: Math.PI },
    pose: (time, play, ball) =>
      headerPose(time, play, [spot[0] - ball[0], ball[1], spot[2] - ball[2]]),
    out: (_, pose) => spot[2] - pose.pelvis[2],
  };
}

/** The whole of it: sent at goal, and what comes back. */
export function meet(way: Way, { first, again }: Tried<Aim>, rng: Rng): Followed<Header> {
  const play = way.decide(first, rng);
  const { chance, place } = way;
  if (!play.flight || !chance.others) return { play, loose: null };
  const { spot } = chance;
  const where = among(chance.others, (time) => hipsOf(place, way.pose(time, play, spot)));
  return { play, loose: follow(play.flight, where, chance, again, rng) };
}
