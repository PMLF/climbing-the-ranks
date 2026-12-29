import type { Risk } from "./dice";
import { highBall, type Aerial, type Duty, type HighBall } from "./pitch/aerial";
import { serve } from "./pitch/finish";
import type { Meeting } from "./pitch/meeting";
import { layOffFinish, layOffOf, type LaidOff, type LayOff } from "./pitch/layoff";
import type { BallSpot, LayOffHow, MomentResult, ShotSpot } from "./moments";
import { BALL_RADIUS } from "./pitch/strike";
import type { Chance } from "./pitch/aim";
import { othersFor, type Loose } from "./pitch/rebound";
import type { Act, Ending, Skill } from "./pitch/open";
import { GOAL, type Flight, type Result } from "./pitch/ball";
import { headerFrom } from "./pitch/header";
import type { KeeperPlay } from "./pitch/dive";
import type { TackleResult, TackleStyle } from "./pitch/tackle";
import { clamp, type Vec } from "./pitch/vec";
import { freeKick } from "./pitch/wall";
import { lob } from "./pitch/lob";
import type { Rival } from "./opponent";
import type { Rng } from "./rng";
import { FREE, TIGHT, type CornerPlay, type CornerSkill } from "./pitch/corner";
import { isBehind, stopOf, type Stop, type Stopped, type StopStyle } from "./pitch/stop";

/**
 * Shots and tackles played in 3D during a match: how the player's attributes change them,
 * and what they are worth. How they work is in pitch/aim and pitch/tackle.
 */

/** How much each point of a roll's modifier steadies the shot. */
const PER_POINT = 0.12;

/** How far out the penalty spot is. */
const PENALTY = 11;

/** The same, with others about who go for it if it comes back. */
export function withOthers(chance: Chance, rng: Rng): Chance {
  const { spot, stands } = chance;
  // Nobody else is near when the ball is lifted over the keeper from far out.
  if (stands) return chance;
  const penalty = spot[0] === 0 && spot[2] === PENALTY;
  return { ...chance, others: othersFor(spot, penalty, rng) };
}

/** A shot from here, against a keeper this good. `rival` is from -1 to 1 all over this file. */
export const chanceFor = (from: ShotSpot, modifier: number, rival: Rival = 0): Chance => ({
  ...unguarded(from, modifier),
  keeper: rival,
});

function unguarded(from: ShotSpot, modifier: number): Chance {
  const spot: Vec = [from.right, BALL_RADIUS, from.out];
  const unsteady = clamp(1.9 - PER_POINT * modifier, 0.9, 2.4);
  if (from.wall) return freeKick(spot, unsteady);
  if (from.stands) return lob(spot, unsteady, from.stands);
  // Placed rather than blasted from the penalty spot, so the keeper has a chance.
  return { spot, unsteady, ...(from.out < 12 && { speed: 19 }) };
}

/** Where a free kick is given: never the same place twice, on either side. */
export const freeKickSpot = (rng: Rng): ShotSpot => ({
  right: anySide(rng) * around(4.5, 3.5, rng),
  out: around(21, 1.2, rng),
  wall: true,
});

const GOAL_RATING: Record<Risk, number> = { safe: 1.2, balanced: 1.3, risky: 1.5 };
const MISS_RATING: Record<Exclude<Result, "goal">, number> = {
  saved: 0,
  blocked: -0.2,
  post: -0.1,
  "off target": -0.4,
};

export function shotOutcome(
  { result }: Flight,
  risk: Risk,
): { result: MomentResult; rating: number } {
  if (result === "goal") return { result: "goal", rating: GOAL_RATING[risk] };
  return { result: "lost", rating: MISS_RATING[result] };
}

export interface Outcome {
  result: MomentResult;
  rating: number;
  text: string;
  detail: string;
}

/** What a loose ball adds to what the player did first. */
const SECOND_BALL = {
  scored: [
    "It comes back to you and you do not miss a second time.",
    "You are first to the loose ball, and you put it in.",
    "Everybody stops for a moment but you. The rebound goes in.",
  ],
  "followed up": [
    "You have followed it in from the flag. It drops in front of you, and you put it in.",
    "It comes all the way back out to you, and you send it back where it belongs. Goal.",
  ],
  "followed up, missed": [
    "It comes back out to you, and this time you shoot. It does not go in.",
    "You have followed it in from the flag, and you get your shot away. No more than that.",
  ],
  missed: [
    "It falls to you again, and the second one does not go in either.",
    "You get to the loose ball first, but there is no second chance after that one.",
  ],
  left: ["It comes back to you, and the chance goes."],
  "mate scored": [
    "A team-mate is first to the loose ball and puts it in.",
    "It falls to a team-mate, who only has to keep it down. Goal.",
  ],
  "mate missed": [
    "A team-mate gets to the loose ball, and cannot put it in.",
    "It falls to a team-mate, who snatches at it.",
  ],
  cleared: [
    "A defender gets to the loose ball and hacks it away.",
    "Three of you go for the loose ball. The defender gets there.",
  ],
} as const;

/** What a moment comes to once the ball that came back has been dealt with. */
export function withRebound(
  first: Outcome,
  loose: Loose | null,
  rng: Rng,
  fromFlag = false,
): Outcome {
  if (!loose) return first;
  const { rebound, second } = loose;
  const scored = second?.flight?.result === "goal";
  const adds = (what: keyof typeof SECOND_BALL, changed?: Partial<Outcome>): Outcome => ({
    ...first,
    ...changed,
    text: `${first.text} ${rng.pick(SECOND_BALL[what])}`,
    detail: `${first.detail} · Rebound`,
  });
  if (rebound.who === "marker") return adds("cleared");
  if (rebound.who === "mate") {
    if (!scored) return adds("mate missed");
    return adds("mate scored", { result: "team goal", rating: Math.max(first.rating, 0) + 0.3 });
  }
  if (!second) return adds("left");
  if (!scored) return adds(fromFlag ? "followed up, missed" : "missed");
  const told = fromFlag ? "followed up" : "scored";
  return adds(told, { result: "goal", rating: GOAL_RATING.balanced });
}

/** A good forward leaves less time, and a poor one more. */
const quicker = (rival: Rival): number => 1 - 0.18 * rival;

/** Nobody could act on a shorter moment than this, however good the forward. */
const LEAST_MOMENT = 0.105;
/** A moment to stop a shot is this much longer than one to jump. */
const STOPS_LONGER = 1.25;

/** How many seconds of each touch are good enough to win the ball, for a player's modifier. */
export const tackleWindow = (modifier: number, risk: Risk, rival: Rival = 0): number =>
  Math.max(
    LEAST_MOMENT,
    clamp(0.13 + 0.018 * modifier, 0.12, 0.26) * quicker(rival) * MOMENT_LONG[risk],
  );

export const TACKLE_OUTCOME: Record<
  TackleResult,
  {
    result: MomentResult;
    rating: number;
    note: string;
    texts: Record<TackleStyle, readonly string[]>;
  }
> = {
  won: {
    result: "clear",
    rating: 0.9,
    note: "Ball won",
    texts: {
      slide: [
        "You wait for the heavy touch, slide in and take the ball cleanly.",
        "A clean slide, ball first. He has to jump over you and keep running without it.",
      ],
      stand: [
        "You run beside him, wait, and take the ball off his toe standing up.",
        "He looks up for a moment, and in that moment you put your foot in. You run on with the ball.",
        "You stay on your feet, and he has nothing to jump over and nothing to run with.",
      ],
    },
  },
  loose: {
    result: "keep",
    rating: 0.1,
    note: "Loose ball",
    texts: {
      slide: [
        "You get a toe to it and the ball runs loose. A team-mate boots it away.",
        "You poke it off his foot, but only just. It runs out for a throw-in.",
      ],
      stand: [
        "You get a foot in, and the ball runs loose. A team-mate is there first.",
        "You poke it away from him, and it rolls out for a throw-in.",
      ],
    },
  },
  foul: {
    result: "keep",
    rating: -0.6,
    note: "Foul",
    texts: {
      slide: [
        "The ball is at his feet and you take the man. Free kick.",
        "You mistime it and bring him down. The whistle goes at once.",
      ],
      stand: [
        "You put your foot in and there is only a leg there. Free kick.",
        "He is quicker to the ball than you are, and you catch his ankle. The whistle goes.",
      ],
    },
  },
  beaten: {
    result: "beaten",
    rating: -1.1,
    note: "You were beaten",
    texts: {
      slide: [
        "You never go in. He reaches the box and shoots, and your keeper has to save.",
        "You run alongside him until it is too late. He shoots just wide.",
      ],
      stand: [
        "You wait for the right moment, and it goes by. He shoots, and your keeper saves.",
        "You run along beside him and never put a foot in. He shoots just over.",
      ],
    },
  },
};

/** The good moment is longer for what is safe, and shorter for what is not. */
const MOMENT_LONG: Record<Risk, number> = { safe: 1.2, balanced: 1, risky: 0.8 };
const jumpWindow = (modifier: number, risk: Risk, rival: Rival) =>
  Math.max(
    LEAST_MOMENT / STOPS_LONGER,
    clamp(0.1 + 0.012 * modifier, 0.09, 0.19) * quicker(rival) * MOMENT_LONG[risk],
  );

const anySide = (rng: Rng): 1 | -1 => (rng.chance(0.5) ? 1 : -1);
/** Never exactly the same place twice. */
const around = (value: number, by: number, rng: Rng) => value + (rng.next() * 2 - 1) * by;

/** A cross to head at goal, from either side. */
export function headerAt(at: BallSpot, modifier: number, rng: Rng, rival: Rival = 0): Meeting {
  const side = anySide(rng);
  const [right, out] = [side * around(at.right, 0.5, rng), around(at.out, 0.6, rng)];
  // Close to goal there is less of it to see.
  const tight = clamp(7.5 / out, 1, 1.7);
  return {
    by: "head",
    side,
    chance: {
      ...headerFrom(right, out, clamp(3 - 0.12 * modifier, 1.9, 3.5) * tight),
      keeper: rival,
    },
  };
}

/** A ball to hit first time, from either side. */
export function finishAt(
  at: BallSpot & { drops: boolean },
  modifier: number,
  rng: Rng,
  rival: Rival = 0,
): Meeting {
  const side = anySide(rng);
  const spot = { right: side * around(at.right, 0.6, rng), out: around(at.out, 0.8, rng) };
  const unsteady =
    clamp((at.drops ? 3.8 : 3.2) - PER_POINT * modifier, 2.3, 4.2) * clamp(spot.out / 13, 0.9, 1.1);
  const service = serve(spot, unsteady, {
    side,
    drops: at.drops,
    heading: around(0, 12, rng),
    phase: rng.next(),
  });
  return { by: "foot", service: { ...service, chance: { ...service.chance, keeper: rival } } };
}

/** The same, with others about: see `withOthers`. */
export const inACrowd = (meeting: Meeting, rng: Rng): Meeting =>
  meeting.by === "head"
    ? { ...meeting, chance: withOthers(meeting.chance, rng) }
    : {
        ...meeting,
        service: { ...meeting.service, chance: withOthers(meeting.service.chance, rng) },
      };

/** A cross to send on to a team-mate. */
export function layOffAt(
  { by, held, ...at }: BallSpot & LayOffHow,
  modifier: number,
  rng: Rng,
  rival: Rival = 0,
): LayOff {
  // Out to one side, where there is not much of the goal to see.
  const wide = {
    ...at,
    right: Math.sign(at.right || 1) * Math.max(Math.abs(at.right), held ? 0 : 4.6),
  };
  const meeting =
    by === "head"
      ? headerAt(wide, modifier, rng, rival)
      : finishAt({ ...wide, drops: false }, modifier, rng, rival);
  // From further out, he scores less often.
  const finish = layOffFinish(modifier, rival) * (held ? 0.8 : 1);
  return layOffOf(meeting, { finish, stray: clamp(1.15 - 0.06 * modifier, 0.5, 1.6) }, rng, held);
}

/** A team-mate's shot that the keeper had nothing to do with. */
const MATE_MISSED: Readonly<Partial<Record<Result, readonly string[]>>> = {
  post: [
    "You find him, he beats the keeper, and it comes back off the frame of the goal.",
    "The ball is perfect. His finish hits the woodwork, and you both hold your heads.",
  ],
  "off target": [
    "You put it where he wants it, and he puts it past the goal.",
    "He has time to pick a corner, and misses the goal. He raises a hand to you.",
  ],
};

/** What is told of a team-mate's shot: other words than usual if the keeper did not save it. */
export const mateTexts = (flight: Flight | null | undefined, usual: readonly string[]) =>
  (flight && MATE_MISSED[flight.result]) || usual;

/** A shot of the player's own, with somebody to pass to and a defender in front of him. */
export const BLOCKED = [
  "You go for goal yourself, and it hits the man in front of you. Your team-mate throws his arms up.",
  "There was a free man beside you. You shoot, and the defender gets his body in the way.",
] as const;

/** What is told of it. The texts must fit what is seen, with the head or with the foot. */
export const LAY_OFF_OUTCOME: Record<
  Exclude<LaidOff["result"], "goal" | "missed">,
  {
    result: MomentResult;
    rating: number;
    note: string;
    texts: Record<Meeting["by"], readonly string[]>;
  }
> = {
  assist: {
    result: "assist",
    rating: 1,
    note: "You set up a goal",
    texts: {
      head: [
        "You head it down into his path, and he hits it before it can bounce twice. Goal.",
        "Everybody looks at you, and you give it to somebody else. He scores.",
      ],
      foot: [
        "You lay it into his path, and he puts it in without breaking his stride.",
        "He is where you knew he would be, and you do not have to look. He scores.",
      ],
    },
  },
  "mate saved": {
    result: "chance",
    rating: 0.5,
    note: "Chance made",
    texts: {
      head: [
        "You head it down for him. He hits it well, and the keeper is there.",
        "The header is right on his foot. The shot is right at the keeper.",
      ],
      foot: [
        "You lay it off, he hits it first time, and the keeper saves.",
        "A good ball, a decent shot, a better save.",
      ],
    },
  },
  loose: {
    result: "keep",
    rating: 0,
    note: "Not quite",
    texts: {
      head: [
        "It comes off the side of your head and drops short of him. You win it back, further out.",
        "You do not get hold of it. It bounces around, and your team starts again.",
      ],
      foot: [
        "It comes off your shin and rolls short of him. You start again, further out.",
        "You do not catch it properly. A team-mate has to run back for it.",
      ],
    },
  },
};

/** A cross into the player's own box. */
export function aerialAt(
  at: BallSpot & { duty: Duty },
  modifier: number,
  rng: Rng,
  risk: Risk,
  rival: Rival = 0,
): HighBall {
  const side = anySide(rng);
  const spot = { right: side * around(at.right, 0.5, rng), out: around(at.out, 0.5, rng) };
  return highBall(at.duty, spot, side, jumpWindow(modifier, risk, rival) * 1.2);
}

/** A forward to stop near goal: about to shoot, or further out with his back to it. */
export function stopAt(
  style: StopStyle,
  modifier: number,
  rng: Rng,
  risk: Risk,
  rival: Rival = 0,
): Stop {
  const out = isBehind(style) ? around(22, 2.5, rng) : around(12.5, 1.5, rng);
  const spot = { right: around(0, 5, rng), out };
  return stopOf(style, spot, anySide(rng), jumpWindow(modifier, risk, rival) * STOPS_LONGER, rng);
}

type StopTold = { result: MomentResult; rating: number; note: string };
export const STOP_OUTCOME: Record<Stopped["result"], StopTold> = {
  won: { result: "clear", rating: 0.9, note: "Stopped him" },
  loose: { result: "keep", rating: 0.1, note: "Half stopped" },
  lost: { result: "beaten", rating: -0.9, note: "You were beaten" },
};

const BEHIND_LOST = [
  "He rolls you, and he is away. He shoots just over.",
  "He turns past you. Your keeper has to come out and block.",
  "He feels where you are and goes round the other side. The shot hits the side netting.",
];
const BEHIND_LOOSE = [
  "You get a toe to it. It runs loose, and a team-mate puts it in the stand.",
  "It comes off both of you and rolls out for a throw-in.",
];
const SHOT_LOOSE = [
  "It takes a piece of you on the way and loops over the bar. Corner.",
  "It comes off your shin and goes behind. Corner.",
];
/** What is told of each way of stopping him. The texts must fit what is seen. */
export const STOP_TEXTS: Record<StopStyle, Record<Stopped["result"], readonly string[]>> = {
  stand: {
    won: [
      "You stand up straight, hands behind your back, and it hits you full on.",
      "You are exactly where he wants to put it. It bounces all the way out of the box.",
    ],
    loose: SHOT_LOOSE,
    lost: [
      "You are not in the way of it. Your keeper is relieved to see it go past the post.",
      "He finds the space beside you, but not the goal.",
    ],
  },
  throw: {
    won: [
      "You throw yourself at it, and it hits your legs. You have never been so happy to be hit.",
      "Down you go, and the shot goes no further than your boot.",
    ],
    loose: SHOT_LOOSE,
    lost: [
      "You slide past and he shoots. It is not his day either.",
      "You are on the grass, and the ball is not coming your way. It does not go in.",
    ],
  },
  nick: {
    won: [
      "You take it off his foot as he pulls it back. He kicks the air.",
      "One step quicker than he is. He swings, and the ball is already yours.",
    ],
    loose: [
      "You get a toe to it, and it runs away from both of you.",
      "You poke it off him. It rolls loose, and somebody hacks it away.",
    ],
    lost: [
      "You are a step late, and he gets his shot away. It does not go in.",
      "You go for it and it is gone. His shot misses, and you breathe again.",
    ],
  },
  stay: {
    won: [
      "You wait and wait, and when he turns, your foot is there.",
      "He tries to turn. That is all you were waiting for.",
    ],
    loose: BEHIND_LOOSE,
    lost: BEHIND_LOST,
  },
  round: {
    won: [
      "You go round him before he knows it and take the ball off his toe.",
      "He has the ball under his foot, and then you have it.",
    ],
    loose: BEHIND_LOOSE,
    lost: BEHIND_LOST,
  },
  front: {
    won: [
      "You step in front of him and take it in your stride.",
      "The pass is for him. You get there first and keep going.",
    ],
    loose: BEHIND_LOOSE,
    lost: BEHIND_LOST,
  },
};

export const cornerSkill = (
  modifiers: Readonly<Record<"balanced" | "risky", number>>,
  rival: Rival = 0,
): CornerSkill => ({
  room: clamp(1.55 - 0.04 * modifiers.balanced + 0.1 * rival, TIGHT + 0.1, FREE - 0.1),
  stray: clamp(1.7 - 0.09 * modifiers.balanced, 0.7, 2.4),
  finish: clamp(0.4 + 0.02 * modifiers.balanced - 0.08 * rival, 0.2, 0.65),
  // It happens a few times in a career, even to those who are very good at it.
  direct: clamp(0.07 + 0.012 * modifiers.risky - 0.03 * rival, 0.03, 0.2),
  unsteady: clamp(1.5 - PER_POINT * modifiers.balanced, 0.8, 2),
  keeper: rival,
});

export const CORNER_OUTCOME: Record<
  CornerPlay["ending"],
  { result: MomentResult; rating: number; note: string; texts: readonly string[] }
> = {
  kept: {
    result: "keep",
    rating: 0.4,
    note: "Kept the ball",
    texts: [
      "You play it short, get it back, and the ball stays at their end.",
      "Short, and nobody has come out with him. They cannot get out for two minutes.",
    ],
  },
  lost: {
    result: "lost",
    rating: -0.6,
    note: "Possession lost",
    texts: [
      "You play it short to a man with somebody on his back. They break away with it.",
      "He had company. The ball is gone, and you run all the way back.",
    ],
  },
  assist: {
    result: "assist",
    rating: 1.2,
    note: "You set up a goal",
    texts: [
      "He loses his man, and you find him. The header is in before the keeper moves.",
      "You put it on his forehead, and he does the rest.",
    ],
  },
  "mate saved": {
    result: "chance",
    rating: 0.6,
    note: "Chance made",
    texts: [
      "You find the free man. His header goes straight at the keeper.",
      "A free header, and the keeper gets to it.",
    ],
  },
  cleared: {
    result: "lost",
    rating: -0.4,
    note: "Headed away",
    texts: [
      "A defender gets up first and heads it away.",
      "It goes to a head, but it is one of theirs.",
    ],
  },
  goal: {
    result: "goal",
    rating: 1.6,
    note: "Straight in",
    texts: [
      "It swings, it dips, and it goes in at the far post. You look round to see whether it counts. It counts.",
      "Straight from the corner, over everybody. The keeper is still turning round.",
    ],
  },
  saved: {
    result: "lost",
    rating: -0.1,
    note: "Caught",
    texts: [
      "The keeper picks it out of the air like an apple.",
      "The keeper sees it coming and catches it.",
    ],
  },
  wide: {
    result: "lost",
    rating: -0.4,
    note: "Over the bar",
    texts: [
      "It goes over everybody, and then over the bar.",
      "It lands on the roof of the net. Somebody cheers by mistake.",
    ],
  },
};

export const AERIAL_OUTCOME: Record<
  "defender" | "keeper",
  Record<
    Aerial["result"],
    { result: MomentResult; rating: number; note: string; texts: readonly string[] }
  >
> = {
  defender: {
    won: {
      result: "clear",
      rating: 0.8,
      note: "Headed clear",
      texts: [
        "You get up first and head it halfway to the centre circle.",
        "You meet it at full stretch and the danger is gone.",
        "He leans on you, and you win it all the same.",
      ],
    },
    loose: {
      result: "keep",
      rating: 0,
      note: "Half cleared",
      texts: [
        "You get something on it, and a team-mate has to boot it away.",
        "It comes off the side of your head and drops in the box. Your keeper falls on it.",
      ],
    },
    lost: {
      result: "beaten",
      rating: -0.9,
      note: "You lost your man",
      texts: [
        "He gets there before you and heads it wide. You were lucky.",
        "You mistime it, and his header goes past the post. Your keeper has something to say about it.",
      ],
    },
  },
  keeper: {
    won: {
      result: "clear",
      rating: 0.8,
      note: "Claimed",
      texts: [
        "You come through the crowd and the ball is yours.",
        "You shout, everyone gets out of the way, and you deal with it.",
        "You are above all of them. Nothing in it for the forward.",
      ],
    },
    loose: {
      result: "keep",
      rating: -0.2,
      note: "Not held",
      texts: [
        "You get to it but not cleanly, and a defender hacks it away.",
        "It slips out of your gloves. You fall on it before anybody else does.",
      ],
    },
    lost: {
      result: "concede",
      rating: -0.8,
      note: "They scored",
      texts: [
        "You come for it and do not get there. He heads it into the empty goal.",
        "You are in no man's land, and he only has to nod it in.",
      ],
    },
  },
};

/** One line for the match report, about a ball hit first time. */
export function tellFinish(flight: Flight, rng: Rng): string {
  const [x] = flight.crossing;
  const where =
    Math.abs(x) < 0.8 ? "down the middle" : `to the keeper's ${x < 0 ? "right" : "left"}`;
  if (flight.result !== "goal") return tellShot(flight, rng);
  return rng.pick([
    `You hit it first time, ${where}, and it is in.`,
    `No touch, no doubt. First time, ${where}. Goal.`,
    "You arrive at the same moment as the ball, and the net does the rest.",
  ]);
}

/** One line for the match report, about a header. */
export function tellHeader(flight: Flight, rng: Rng): string {
  const [x, y] = flight.crossing;
  const side = x < 0 ? "left" : "right";
  const where = Math.abs(x) < 0.8 ? "down the middle" : `towards the ${side} post`;
  if (flight.result === "goal") {
    return rng.pick([
      `You climb highest and head it in, ${where}.`,
      `Perfect jump, firm header, ${where}. You have scored.`,
    ]);
  }
  if (flight.result === "saved") {
    return `A good header, ${where}, but the keeper gets to it.`;
  }
  if (flight.result === "post") return "It beats the keeper and comes back off the frame.";
  return y > GOAL.height
    ? "Your header goes over the bar."
    : `Your header goes wide on the ${side}.`;
}

/** What a player can do in open play, from the modifiers of what each thing asks for. */
/** Better defenders get to more passes and are harder to go past. Never beyond the worst there is, so every play can come off. */
export const skillFor = (
  modifiers: Readonly<Record<Act["kind"], number>>,
  rival: Rival = 0,
): Skill => {
  const scores = (from: number) => clamp(from + 0.02 * modifiers.pass - 0.08 * rival, 0.1, 0.75);
  return {
    unsteady: clamp(1.5 - PER_POINT * modifiers.shoot, 0.8, 2),
    stray: clamp(0.95 - 0.06 * modifiers.pass, 0.35, 1.3),
    reach: clamp(0.92 - 0.025 * modifiers.pass + 0.08 * rival, 0.65, 1.05),
    past: clamp(0.5 + 0.035 * modifiers.carry - 0.12 * rival, 0.35, 0.85),
    keeper: rival,
    finish: { safe: scores(0.28), balanced: scores(0.42), risky: scores(0.52) },
  };
};

type Told = { result: MomentResult; note: string; texts: readonly string[] };

/** How much more a success is worth, and a failure costs, the bigger the risk. */
const STAKES: Record<Risk, number> = { safe: 0.7, balanced: 1, risky: 1.3 };

const OPEN_RATING: Record<Exclude<Ending, "goal" | "missed">, number> = {
  kept: 0.5,
  past: 0.7,
  assist: 1.1,
  "mate saved": 0.6,
  "cut out": -0.5,
  offside: -0.3,
  astray: -0.4,
  tackled: -0.6,
};

/** Worth more, for better and for worse, the bigger the risk. */
export const staked = (rating: number, risk: Risk): number =>
  Math.round(rating * STAKES[risk] * 10) / 10;

/** A shot is told and rated as any other. */
export const openRating = (ending: Exclude<Ending, "goal" | "missed">, risk: Risk): number =>
  staked(OPEN_RATING[ending], risk);

export const OPEN_OUTCOME: Record<Exclude<Ending, "goal" | "missed">, Told> = {
  kept: {
    result: "keep",
    note: "Pass completed",
    texts: [
      "You wait for the lane to open and find your team-mate. The attack goes on.",
      "A clean pass, played at the right moment, and your team keeps the ball.",
      "You look up, see the gap and use it.",
      "Your pass takes two of them out of the game.",
    ],
  },
  past: {
    result: "keep",
    note: "Past the defender",
    texts: [
      "You wait for him to commit, push the ball past him and are gone.",
      "He goes for the ball, and it is not there any more. You carry it on.",
      "A drop of the shoulder, and there is grass in front of you.",
    ],
  },
  assist: {
    result: "assist",
    note: "You set up a goal",
    texts: [
      "Your pass is right in the stride of a team-mate, who shoots low into the corner.",
      "You let the ball go at the right moment and a team-mate scores.",
      "One pass and he is in front of goal. He does not miss.",
    ],
  },
  "mate saved": {
    result: "chance",
    note: "Chance made",
    texts: [
      "Your pass puts a team-mate clear, but the keeper saves the shot.",
      "A lovely pass, and only the keeper stops it becoming a goal.",
      "He gets the ball where he wants it and hits it straight at the keeper.",
    ],
  },
  "cut out": {
    result: "lost",
    note: "Pass cut out",
    texts: [
      "A defender is standing in the way of it, and steps in to take the ball.",
      "You do not see him until the ball has left your foot. Cut out.",
      "The gap closes as you play it, and the pass goes no further than his boot.",
    ],
  },
  offside: {
    result: "lost",
    note: "Offside",
    texts: [
      "The pass is a moment too late. The flag goes up.",
      "Your team-mate is already behind the defence when you play it. Offside.",
    ],
  },
  astray: {
    result: "lost",
    note: "Pass astray",
    texts: [
      "You play it into space, and the space is all it finds.",
      "Nobody is running where you put it. The ball rolls on without anybody.",
      "It is a good idea that only you had. Their ball.",
    ],
  },
  tackled: {
    result: "lost",
    note: "Tackled",
    texts: [
      "You wait too long and the defender takes the ball off you.",
      "You are still making up your mind when the tackle comes in.",
      "He reads it, steps across and comes away with the ball.",
    ],
  },
};

/** What it means when it is the goalkeeper who has the ball and nobody behind him. */
export const KEEPER_OUTCOME: Record<"kept" | "past" | "cut out" | "astray" | "tackled", Told> = {
  kept: {
    result: "clear",
    note: "Played out",
    texts: [
      "You look up, take your time and find a shirt. As if you did this every day.",
      "The forward runs at you, and the ball is gone before he gets there.",
    ],
  },
  past: {
    result: "clear",
    note: "Past the forward",
    texts: [
      "You roll it to one side and he goes running past. The whole ground breathes out.",
      "One touch and he is on the wrong side of you. The bench has its head in its hands.",
    ],
  },
  "cut out": {
    result: "lost",
    note: "Pass cut out",
    texts: [
      "It goes straight to one of theirs. He shoots from distance, and it drifts wide.",
      "It is cut out, and you run back as fast as you ever have. He hits the outside of the post.",
    ],
  },
  astray: {
    result: "lost",
    note: "Pass astray",
    texts: [
      "It goes to nobody and runs out of play. You hurry back before they take the throw.",
      "You hit it into an empty part of the pitch. You are back in goal before they are there.",
    ],
  },
  tackled: {
    result: "concede",
    note: "They scored",
    texts: [
      "You wait too long. He takes it off you and rolls it into the empty goal.",
      "He gets a foot in, and there is nobody behind you.",
    ],
  },
};

/** How well a keeper reads a shot, for a player's modifier: less is better. */
export const blurFor = (modifier: number, { right, out }: ShotSpot): number =>
  clamp(0.9 - 0.055 * modifier, 0.55, 1.3) *
  // Nobody can tell where a penalty is going until it is on its way.
  (right === 0 && out === PENALTY ? 1.45 : 1);

export function saveOutcome(
  { saved }: KeeperPlay,
  risk: Risk,
): {
  result: MomentResult;
  rating: number;
  note: string;
} {
  return saved
    ? { result: "clear", rating: staked(0.8, risk), note: "Saved" }
    : { result: "concede", rating: -0.7, note: "They scored" };
}

/** One line for the match report, about a shot the player faced in goal. */
export function tellSave({ saved, flight }: KeeperPlay, moved: boolean, rng: Rng): string {
  const [x, y] = flight.crossing;
  const wide = Math.abs(x) > 2 ? "in the corner" : "to the side";
  const where = `${y < 0.8 ? "low" : y < 1.5 ? "waist-high" : "high"} ${wide}`;
  if (saved) {
    return rng.pick([
      `You throw yourself at it, ${where}, and keep it out.`,
      `Full stretch, ${where}, and you get your gloves to it.`,
    ]);
  }
  if (!moved) return `It is past you before you move, ${where}.`;
  return rng.pick([
    `You dive, but it goes in ${where}.`,
    `He puts it ${where}, and you cannot get there.`,
  ]);
}

/** One line for the match report. */
export function tellShot({ result, crossing: [x, y] }: Flight, rng: Rng): string {
  const side = x < 0 ? "left" : "right";
  const height = y < 0.8 ? "low" : y < 1.7 ? "waist-high" : "high";
  const where =
    Math.abs(x) < 0.8
      ? `${height} down the middle`
      : Math.abs(x) > 2.4
        ? `${height} into the ${side} corner`
        : `${height} to the ${side}`;
  if (result === "goal") {
    return rng.pick([
      `You put it ${where}. It is in.`,
      `You strike it ${where} and the keeper cannot reach it.`,
      `${where[0]!.toUpperCase()}${where.slice(1)}, and the net moves. You have scored.`,
    ]);
  }
  if (result === "saved") {
    return rng.pick([
      `You hit it ${where}, but the keeper gets there.`,
      `The keeper reads it and saves, ${where}.`,
    ]);
  }
  if (result === "blocked") {
    return rng.pick([
      "It hits the wall and comes back out.",
      "The wall jumps and gets in the way of it.",
    ]);
  }
  if (result === "post") {
    return y > GOAL.height
      ? "It clips the top of the bar and goes behind."
      : `It beats the keeper and hits the ${side} post.`;
  }
  return y > GOAL.height + 0.1
    ? rng.pick(["You lean back and it goes over the bar.", "It climbs and climbs, over the bar."])
    : `You drag it wide of the ${side} post.`;
}
