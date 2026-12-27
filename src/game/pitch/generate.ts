import type { Risk } from "../dice";
import type { Rng } from "../rng";
import { WIND_UP } from "./kick";
import {
  comesOff,
  isOffside,
  meets,
  SETTLES,
  shotFrom,
  type Act,
  type OpenPlay,
  type Runner,
  type Skill,
} from "./open";
import { spotOf, wayOf, type Line } from "./runners";
import { add, clamp, mix, scale, type Vec } from "./vec";

/**
 * Makes up a different attack every time. Where everybody is and where they run is drawn at
 * random, and then the play is tried out before anyone sees it: there must be a way to win it
 * even for a poor player, nobody may run through anybody else, and all of it must be in the
 * picture. A play that fails is thrown away and another one drawn.
 */

export const TEMPLATES = [
  "break",
  "midfield",
  "second-ball",
  "edge",
  "clear",
  "clearance",
  "overlap",
  "sweeper",
  "play-out",
  "quick",
  "wing",
] as const;
export type Template = (typeof TEMPLATES)[number];

interface Shape {
  /** How far out it begins. */
  out: readonly [number, number];
  /** How far to the side, whichever side it is. */
  wide: readonly [number, number];
  acts: Readonly<Record<Risk, Act>>;
  /** Where the team-mates are, from the player: to the side, and ahead. */
  mates: Readonly<Record<string, Place>>;
  /** Other defenders, between the player and the goal. */
  spare: number;
}

interface Place {
  side: readonly [number, number];
  ahead: readonly [number, number];
  /** Runs at full speed, behind the defence if he can. */
  runs?: true;
}

const pass = (to: string, how: { finish?: true } = {}): Act => ({
  kind: "pass",
  to,
  finish: how.finish ?? false,
});
const near: Place = { side: [3.6, 5.6], ahead: [0.5, 3.5] };
const wing: Place = { side: [6, 8.5], ahead: [7, 11] };
const beyond: Place = { side: [2.5, 7], ahead: [4, 8], runs: true };

const SHAPES: Readonly<Record<Template, Shape>> = {
  // On the break: a team-mate on one side, and one running in behind on the other.
  break: {
    out: [26, 30],
    wide: [0, 5],
    acts: {
      safe: pass("mate", { finish: true }),
      balanced: { kind: "shoot" },
      risky: pass("runner", { finish: true }),
    },
    mates: {
      mate: { side: [4, 5.6], ahead: [2, 4], runs: true },
      runner: { ...beyond, ahead: [0.5, 3] },
    },
    spare: 0,
  },
  // Under pressure in midfield: short, long or through the lines.
  midfield: {
    out: [33, 38],
    wide: [0, 8],
    acts: {
      safe: pass("mate"),
      balanced: pass("winger"),
      risky: pass("runner", { finish: true }),
    },
    mates: { mate: near, winger: wing, runner: beyond },
    spare: 1,
  },
  "second-ball": {
    out: [32, 38],
    wide: [0, 8],
    acts: {
      safe: pass("mate"),
      balanced: { kind: "carry" },
      risky: pass("runner", { finish: true }),
    },
    mates: { mate: near, runner: beyond },
    spare: 1,
  },
  // Outside the box with a defender coming.
  edge: {
    out: [23, 26],
    wide: [0, 5],
    acts: {
      safe: pass("mate"),
      balanced: { kind: "carry" },
      risky: { kind: "shoot" },
    },
    mates: { mate: near },
    spare: 1,
  },
  // Behind the defence already, with one of them chasing back.
  clear: {
    out: [23, 26],
    wide: [0, 4],
    acts: {
      safe: pass("mate", { finish: true }),
      balanced: { kind: "shoot" },
      risky: { kind: "carry" },
    },
    mates: { mate: { side: [3.8, 5.8], ahead: [-0.5, 1.5], runs: true } },
    spare: 0,
  },
  clearance: {
    out: [23, 26],
    wide: [0, 6],
    acts: {
      safe: pass("mate"),
      balanced: pass("runner", { finish: true }),
      risky: { kind: "shoot" },
    },
    mates: { mate: near, runner: { side: [3.5, 7], ahead: [3, 6], runs: true } },
    spare: 1,
  },
  // A full-back who has come forward.
  overlap: {
    out: [23, 27],
    wide: [5, 9],
    acts: {
      safe: pass("mate"),
      balanced: pass("runner", { finish: true }),
      risky: { kind: "shoot" },
    },
    mates: { mate: near, runner: { side: [4, 8], ahead: [3, 6.5], runs: true } },
    spare: 1,
  },
  // The goalkeeper out of his box, with the whole pitch ahead.
  sweeper: {
    out: [66, 70],
    wide: [0, 10],
    acts: {
      safe: pass("winger"),
      balanced: pass("mate"),
      risky: { kind: "carry" },
    },
    mates: { mate: near, winger: wing },
    spare: 0,
  },
  // A defender on the ball in his own half, with their forwards coming.
  "play-out": {
    out: [58, 64],
    wide: [0, 12],
    acts: {
      safe: pass("mate"),
      balanced: pass("winger"),
      risky: { kind: "carry" },
    },
    mates: { mate: near, winger: wing },
    spare: 1,
  },
  // A free kick tapped to the player while the others are still walking back.
  quick: {
    out: [34, 39],
    wide: [2, 10],
    acts: {
      safe: pass("mate"),
      balanced: pass("winger"),
      risky: pass("runner", { finish: true }),
    },
    mates: { mate: near, winger: wing, runner: beyond },
    spare: 0,
  },
  // Out wide with the full-back in front: back, across, or inside and shoot.
  wing: {
    out: [24, 27],
    wide: [6, 9.5],
    acts: {
      safe: pass("mate"),
      balanced: pass("runner", { finish: true }),
      risky: { kind: "carry" },
    },
    mates: { mate: near, runner: { side: [4, 8], ahead: [3, 6.5], runs: true } },
    spare: 1,
  },
};

/** The worst player there is. Whatever comes off for this one comes off for anybody. */
export const WORST: Skill = {
  unsteady: 2,
  stray: 1.3,
  reach: 1.05,
  past: 0.35,
  finish: { safe: 0.1, balanced: 0.2, risky: 0.3 },
};

/** How often a pass meant for each has to get there, and no more, for the worst player. */
const WORKS: Record<Risk, readonly [number, number]> = {
  safe: [0.88, 1],
  balanced: [0.6, 0.97],
  risky: [0.4, 0.8],
};
/** Now and then the one who runs in behind has gone too soon, and it is there to be seen. */
const TOO_SOON = 0.15;

/** Goes at finding a place for one defender. */
const GOES = 12;

const ALL: readonly Risk[] = ["safe", "balanced", "risky"];

/** One go at a play. Null as soon as something about it is wrong: the cheap checks come first. */
function draw(shape: Shape, rng: Rng): OpenPlay | null {
  const between = (low: number, high: number) => low + rng.next() * (high - low);
  const within = ([low, high]: readonly [number, number]) => between(low, high);
  const sign = (): 1 | -1 => (rng.chance(0.5) ? 1 : -1);

  const side = sign();
  const out = within(shape.out);
  const x = side * within(shape.wide);
  const player: Line = {
    x,
    z: out,
    // Towards the goal rather than straight ahead when out on the wing.
    heading: clamp(-x * 1.5 + between(-4, 4), -14, 14),
    rate: between(0.84, 1),
    phase: 0,
    stretch: 1,
  };
  const runners: Record<string, Runner> = { player: { line: player, ours: true } };

  // Team-mates, one on each side as they come.
  let where = sign();
  const pressed: 1 | -1 = sign();
  for (const [name, place] of Object.entries(shape.mates)) {
    const line: Line = {
      x: x + where * within(place.side),
      z: out - within(place.ahead),
      heading: place.runs ? -where * between(0, 12) : between(-8, 8),
      rate: place.runs ? between(1, 1.25) : between(0.85, 1.05),
      phase: rng.next(),
      stretch: place.runs ? 1 : between(0.6, 0.85),
    };
    runners[name] = { line, ours: true };
    where = where === 1 ? -1 : 1;
  }

  // The one who closes the player down, coming from ahead on one side.
  const holds = between(1, 1.6);
  const tackled = holds + WIND_UP + between(0.45, 1);
  const slant = pressed * between(8, 30);
  const stretch = 0.8;
  const caught = add(spotOf(player, tackled), [pressed, 0, -1.4]);
  const back = scale(wayOf({ ...player, heading: 180 - slant, rate: 1, stretch }), -tackled);
  const from = add(caught, back);
  runners.closer = {
    ours: false,
    line: { x: from[0], z: from[2], heading: 180 - slant, rate: 1, phase: rng.next(), stretch },
  };

  // For each pass, a defender who crosses its path: that is what opens and closes it.
  const draft: OpenPlay = {
    runners,
    acts: shape.acts,
    pressed,
    holds,
    tackled,
  };
  if (!keepsApart(draft) || !inThePicture(draft) || !shotsMakeSense(draft)) return null;

  const passes = ALL.filter((risk) => shape.acts[risk].kind === "pass");
  const tooSoon = rng.chance(TOO_SOON);
  let count = 0;
  const defend = (across: Vec, time: number, retreat: number) => {
    const line: Line = {
      x: 0,
      z: 0,
      heading: between(-35, 35),
      rate: between(0.85, 1.05),
      phase: rng.next(),
      stretch: retreat,
    };
    const start = add(across, scale(wayOf(line), -time));
    count += 1;
    runners[`defender${count}`] = { ours: false, line: { ...line, x: start[0], z: start[2] } };
  };
  for (const risk of passes) {
    // A few goes at each of them is much quicker than starting all over.
    let placed = false;
    const { to } = shape.acts[risk] as Act & { kind: "pass" };
    const target = meets(draft, to);
    const time = holds + WIND_UP;
    for (let go = 0; go < GOES && !placed; go++) {
      // Near the way of it, on one side or the other, and never on it.
      const start = spotOf(player, time);
      const [x, , z] = mix(start, [target.x, 0, target.z], between(0.45, 0.9));
      const off = sign() * between(1.2, risk === "safe" ? 4 : 2.6);
      defend([x + off, 0, z + between(-1.2, 1.2)], time + 0.4, between(0.5, 0.85));
      placed = keepsApart(draft) && fits(draft, risk, tooSoon);
      if (!placed) {
        delete runners[`defender${count}`];
        count -= 1;
      }
    }
    if (!placed) return null;
  }
  for (let i = 0; i < shape.spare; i++) {
    defend([x + between(-6, 6), 0, out - between(9, 13)], 0, between(0.5, 0.8));
  }
  return draft;
}

/** Nobody runs through anybody. The defender who comes for the ball may get close. */
function keepsApart(play: OpenPlay): boolean {
  const all = Object.entries(play.runners);
  const { tackled } = play;
  for (let time = -0.9; time <= tackled + 1.4; time += 0.25) {
    const spots = all.map(([name, { line }]) => [name, spotOf(line, time)] as const);
    for (let i = 0; i < spots.length; i++) {
      for (let j = i + 1; j < spots.length; j++) {
        const [[one, a], [other, b]] = [spots[i]!, spots[j]!];
        const pressing = one === "player" && other === "closer";
        const room = pressing ? (time < tackled - 0.5 ? 1 : 0) : 0.95;
        if (Math.hypot(a[0] - b[0], a[2] - b[2]) < room) return false;
      }
    }
  }
  return true;
}

/** How far behind the player the camera is, and how much of the width it sees on a phone. */
const BEHIND = 10;
const SEES = 0.44;
/** The camera stands behind the player and a little nearer the middle: this much of the way out. */
export const ASIDE_OF = 0.9;

/** Whoever the player may choose is in the picture when it stops. */
function inThePicture(play: OpenPlay): boolean {
  const [px, , pz] = spotOf(play.runners.player!.line, play.holds);
  return Object.entries(play.runners).every(([name, { line, ours }]) => {
    if (!ours || name === "player") return true;
    const target = meets(play, name);
    return [target, { x: spotOf(line, play.holds)[0], z: spotOf(line, play.holds)[2] }].every(
      ({ x, z }) => Math.abs(x - px * ASIDE_OF) < SEES * (pz - z + BEHIND),
    );
  });
}

/** Any shot there could be is from a place one shoots from. */
function shotsMakeSense(play: OpenPlay): boolean {
  return ALL.every((risk) => {
    const act = play.acts[risk];
    if (act.kind === "shoot") {
      const [x, , z] = shotFrom(play, WORST).spot;
      return z > 9 && z < 27 && Math.abs(x) < z * 0.75;
    }
    if (act.kind === "carry" || !act.finish) return true;
    const { line } = play.runners[act.to]!;
    const [x, , z] = spotOf(line, play.holds + WIND_UP + 0.9 + SETTLES);
    return z > 5.5 && z < 25 && Math.abs(x) < Math.max(5, z * 0.7);
  });
}

/** Whether a pass is as hard as it is meant to be. */
function fits(play: OpenPlay, risk: Risk, tooSoon: boolean): boolean {
  const act = play.acts[risk];
  if (act.kind !== "pass") return true;
  const off = isOffside(play, act.to, play.holds + WIND_UP);
  if (risk === "risky" && tooSoon) return off;
  const works = comesOff(play, meets(play, act.to), WORST);
  const [least, most] = WORKS[risk];
  return !off && works >= least && works <= most;
}

/** Whether a play can be shown to anybody: the safe way is open, and so is another. */
export const isSound = (play: OpenPlay): boolean =>
  keepsApart(play) &&
  inThePicture(play) &&
  shotsMakeSense(play) &&
  fits(play, "safe", false) &&
  fits(play, "balanced", false) &&
  (fits(play, "risky", false) || fits(play, "risky", true));

const TRIES = 20_000;

/** A new play, and how many were thrown away first. */
export function generateOpen(template: Template, rng: Rng): { play: OpenPlay; thrown: number } {
  const shape = SHAPES[template];
  for (let thrown = 0; thrown < TRIES; thrown++) {
    const play = draw(shape, rng);
    // Those placed first may have been closed down by those placed later.
    if (play && isSound(play)) return { play, thrown };
  }
  throw new Error(`No sound play for ${template}`);
}

export const openPlay = (template: Template, rng: Rng): OpenPlay =>
  generateOpen(template, rng).play;

/** Any play for practice. It is at one goal, so without the one that starts at the other. */
export const practicePlay = (rng: Rng): OpenPlay =>
  openPlay(rng.pick(TEMPLATES.filter((template) => template !== "sweeper")), rng);
