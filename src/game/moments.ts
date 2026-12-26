import type { Risk, Tier } from "./dice";
import type { Duty } from "./pitch/aerial";
import type { Template } from "./pitch/generate";
import type { Attribute, Position } from "./player";

/**
 * Key moments of a match. During a match the player faces a few of them and chooses
 * how to play each one. The choice, the roll and the table below decide what happens,
 * so what the player does changes the score and their own numbers.
 *
 * Text can use {player}, {club}, {opponent}, {coach} and {captain}.
 */

export type MomentGroup = "GK" | "DEF" | "MID" | "ATT";
/** What kind of moment it is decides what each result means (see MOMENT_RESULTS). */
export type MomentKind = "attack" | "build" | "defend" | "save" | "penalty";

/** A good season's average rating. Those who defend are marked lower. */
export const GOOD_SEASON: Record<MomentGroup, number> = { GK: 6.1, DEF: 6.4, MID: 6.7, ATT: 6.8 };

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
  "goal" | "assist" | "chance" | "keep" | "lost" | "clear" | "beaten" | "concede";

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
  /** Set when the choice is a sliding tackle, which can be timed in 3D instead of rolled. */
  tackle?: true;
  /** Set when the choice is facing a shot, which can be done in 3D: where it comes from. */
  facing?: ShotFaced;
  /** Set when the choice is heading a cross at goal in 3D: where the ball is met. */
  header?: BallSpot;
  /** The same, hit first time with the foot. */
  finish?: BallSpot & { drops: boolean };
  /** Set when the choice is dealing with a cross into the player's own box in 3D. */
  aerial?: BallSpot & { duty: Duty };
}

/** Whether it is played in 3D from start to finish, rather than one choice of it. */
export const isWhole = ({ open, deadBall }: Moment): boolean =>
  open !== undefined || deadBall === true;

export const isPlayable = (option: MomentOption): boolean =>
  option.shotFrom !== undefined ||
  option.tackle === true ||
  option.facing !== undefined ||
  option.header !== undefined ||
  option.finish !== undefined ||
  option.aerial !== undefined;

/** Metres to the right of the goal's middle, seen by the shooter, and out from the line. */
export interface ShotSpot {
  right: number;
  out: number;
  /** A free kick: a wall stands ten yards away, and the side changes from one to the next. */
  wall?: true;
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

export interface Moment {
  id: string;
  group: MomentGroup;
  kind: MomentKind;
  title: string;
  text: string;
  options: [MomentOption, MomentOption, MomentOption];
  /**
   * Set when all of it can be played in 3D, choosing on the run: what kind of play it is.
   * The options are then its three acts, from safe to risky.
   */
  open?: Template;
  /** Set when all of it is one shot at a ball that is lying still. */
  deadBall?: true;
  /** Seldom comes up, unlike the rest. */
  rare?: true;
}

function option(
  id: string,
  risk: Risk,
  attribute: Attribute,
  label: string,
  [disaster, setback, success, triumph]: [string, string, string, string],
  shotFrom?: ShotSpot,
): MomentOption {
  const texts = { disaster, setback, success, triumph };
  return { id, label, risk, attribute, texts, ...(shotFrom && { shotFrom }) };
}

/** From the penalty spot. */
const PENALTY: ShotSpot = { right: 0, out: 11 };
const FREE_KICK: ShotSpot = { right: 4, out: 21, wall: true };

export const MOMENTS: readonly Moment[] = [
  // Attackers: winger, striker, attacking midfielder.
  {
    id: "through-ball",
    group: "ATT",
    kind: "attack",
    title: "Through on goal",
    text: "A pass splits the {opponent} defence and you are clear. A defender is chasing back, and a team-mate is running with you.",
    open: "clear",
    options: [
      option("square", "safe", "vision", "Square it to a team-mate", [
        "The pass is cut out and {opponent} are away on the break.",
        "Your team-mate is crowded out and the move fizzles.",
        "A neat square ball keeps the attack alive.",
        "You square it perfectly and your team-mate taps it in.",
      ]),
      option("place", "balanced", "technique", "Take a touch and place it", [
        "The touch is heavy and the keeper smothers it before you can shoot.",
        "The keeper gets a hand to it. Corner.",
        "A good shot, low and firm, and the keeper has to stretch to push it round the post.",
        "A calm finish into the corner. The away end erupts.",
      ]),
      option("round", "risky", "pace", "Send the defender the wrong way first", [
        "He does not buy it, and takes the ball off you as if you had handed it to him.",
        "You get past him, but the ball runs on to the keeper.",
        "He slides past you and you roll it in.",
        "One touch puts him on the grass, the next puts the ball in the corner.",
      ]),
    ],
  },
  {
    id: "on-the-break",
    group: "ATT",
    kind: "attack",
    title: "On the break",
    text: "{opponent} lose the ball with everyone forward. You run at the last two defenders with a team-mate on each side.",
    open: "break",
    options: [
      option("pass", "safe", "vision", "Pass to the free player", [
        "The pass is cut out and the chance is gone.",
        "You pass too early and {opponent} have time to get back.",
        "You find the free player and the attack goes on.",
        "You wait for the defender, pass, and your team-mate scores.",
      ]),
      option("shoot", "balanced", "technique", "Shoot before they close you down", [
        "The shot is blocked, with two team-mates waiting for a pass.",
        "The keeper sees it all the way.",
        "The keeper cannot hold your shot, and a defender gets there just before your team-mate.",
        "You shoot across the keeper and into the far corner.",
      ]),
      option("through", "risky", "vision", "Play the ball in behind", [
        "The last defender reads it all the way and steps in to take the ball.",
        "The pass is a moment late. Offside.",
        "The ball in behind splits them, and you score from the return.",
        "A perfect pass, a perfect return, and you roll it into an empty goal.",
      ]),
    ],
  },
  {
    id: "cross-in",
    group: "ATT",
    kind: "attack",
    title: "The cross",
    text: "The cross swings in and you are the one it is aimed at.",
    options: [
      {
        ...option("head-back", "safe", "strength", "Head it at goal", [
          "You miss it completely and a defender clears upfield.",
          "A weak header, and it runs out for a corner.",
          "A firm header that the keeper turns behind for a corner.",
          "The keeper can only push your header out, and a team-mate scores.",
        ]),
        header: { right: 0.6, out: 7.5 },
      },
      {
        ...option("volley", "balanced", "technique", "Let it drop and hit it first time", [
          "You scuff it, and it trickles through to the keeper.",
          "It flies over the crossbar.",
          "You meet it sweetly, and it takes the keeper's fingertips and the post to keep it out.",
          "A clean volley into the top corner.",
        ]),
        finish: { right: 0.4, out: 9.5, drops: true },
      },
      {
        ...option("near-post", "risky", "pace", "Get across your man at the near post", [
          "You go too soon, and the cross drops where you had been standing.",
          "He holds his ground and it comes off the back of his head.",
          "The smallest touch at the near post, and it is in.",
          "You get half a yard on him and glance it into the far corner.",
        ]),
        header: { right: 2.3, out: 5.2 },
      },
    ],
  },
  {
    id: "edge-of-box",
    group: "ATT",
    kind: "attack",
    title: "Space on the edge",
    text: "The ball falls to you twenty yards out and {coach} is screaming something from the touchline.",
    open: "edge",
    options: [
      option("recycle", "safe", "composure", "Recycle possession", [
        "A sloppy pass is intercepted and {opponent} counter.",
        "The pass is cut out, but you get it back.",
        "You keep the move ticking.",
        "A quick one-two ends with a team-mate scoring.",
      ]),
      option("drive", "balanced", "pace", "Drive at the defence", [
        "You run straight into a tackle and end up on the grass without the ball.",
        "You run into traffic and lose the ball.",
        "You pull the defenders out of shape and lay it off. Your team-mate shoots just over.",
        "You beat two and thump it past the keeper.",
      ]),
      option("shoot", "risky", "technique", "Hit it first time from distance", [
        "It hits the nearest defender and bounces away to safety.",
        "It sails into the stands.",
        "It curls into the corner. The keeper had no chance.",
        "A thunderbolt. The keeper never moved.",
      ]),
    ],
  },
  {
    id: "penalty",
    group: "ATT",
    kind: "penalty",
    title: "The penalty",
    text: "The referee points to the spot. {captain} picks up the ball, looks around and puts it in your hands.",
    deadBall: true,
    rare: true,
    options: [
      option(
        "side-foot",
        "safe",
        "composure",
        "Side-foot it low to one side",
        [
          "You put it too close to the keeper, who falls on it.",
          "The keeper goes the right way and holds on to it.",
          "Low, to his left. He gets a finger to it, and it goes in all the same.",
          "He goes one way and the ball goes the other. You are already walking back.",
        ],
        PENALTY,
      ),
      option(
        "hard",
        "balanced",
        "technique",
        "Hit it hard into the corner",
        [
          "Over the bar. You stand there with your hands on your hips.",
          "He guesses right and gets both hands to it.",
          "It goes in off the post. You had already closed your eyes.",
          "Into the side of the net. The keeper went the right way, and it made no difference.",
        ],
        PENALTY,
      ),
      option(
        "middle",
        "risky",
        "composure",
        "Wait for him to go, and roll it down the middle",
        [
          "He does not go anywhere. He picks it up and looks at you.",
          "He stays a moment too long, and it hits his legs.",
          "He dives, and you roll it into the space he left.",
          "He is on the ground before you touch it. You could have walked it in.",
        ],
        PENALTY,
      ),
    ],
  },
  // Midfielders: central and defensive.
  {
    id: "free-kick",
    group: "MID",
    kind: "attack",
    title: "The free kick",
    text: "A foul just outside the box. The referee walks the wall back ten yards and sprays his line. {captain} steps away from the ball and leaves it to you.",
    deadBall: true,
    rare: true,
    options: [
      option(
        "keeper-side",
        "safe",
        "technique",
        "Hit it round the outside, on target",
        [
          "It slides off your foot and rolls through to the keeper.",
          "On target, straight at the keeper. He throws it out quickly.",
          "The keeper pushes it behind, and your team has the corner.",
          "The keeper can only push it out, and a team-mate taps it in.",
        ],
        FREE_KICK,
      ),
      option(
        "over-wall",
        "balanced",
        "technique",
        "Lift it up and over the wall",
        [
          "Straight into the wall. They run out at you before you can hit it again.",
          "Over the wall and over the bar.",
          "Up, over and down, and the keeper tips it over. The corner is yours.",
          "Up and over the last man in the wall, and down under the bar. The keeper never moves.",
        ],
        FREE_KICK,
      ),
      option(
        "under-wall",
        "risky",
        "composure",
        "Hit it low, and trust them to jump",
        [
          "They do not jump. It hits somebody's shins.",
          "One of them stays down, and it comes back off his boots.",
          "Under the wall it goes. The keeper sees it late, gets a hand to it, and it still goes in.",
          "They jump and it goes under all of them. The keeper is still looking over the top.",
        ],
        FREE_KICK,
      ),
    ],
  },
  {
    id: "three-on-two",
    group: "MID",
    kind: "attack",
    title: "Three against two",
    text: "You win the ball and suddenly there is grass ahead of you. Two team-mates run with you, and {opponent} have only two defenders back.",
    open: "break",
    options: [
      option("pass", "safe", "vision", "Pass to the free player", [
        "The pass is behind your team-mate and the break is over.",
        "The pass is slow and {opponent} have time to get back.",
        "You find the free player and the attack goes on.",
        "You draw the defender, pass, and your team-mate scores.",
      ]),
      option("shoot", "balanced", "technique", "Shoot from distance", [
        "The shot hits the first defender and the break is over.",
        "You drag it wide with two team-mates waiting for the ball.",
        "It is hit well, and the keeper needs both hands to push it over.",
        "You hit it early, low and hard, and it is in before the keeper is down.",
      ]),
      option("through", "risky", "vision", "Play the ball in behind", [
        "It is cut out, and your whole team has to turn and run back.",
        "The flag goes up. Offside.",
        "The ball in behind is perfect, comes back across goal and you tap it in.",
        "One pass takes out the defence, and you arrive to finish the move yourself.",
      ]),
    ],
  },
  {
    id: "pass-lane",
    group: "MID",
    kind: "build",
    title: "The pass on",
    text: "You receive the ball under pressure in the middle of the pitch. {captain} is calling for it.",
    open: "midfield",
    options: [
      option("simple", "safe", "composure", "Play the simple pass", [
        "The pass is intercepted and {opponent} are suddenly in space.",
        "A scrappy pass, but it finds a shirt.",
        "A clean pass keeps the move going.",
        "A crisp pass opens the pitch for the whole team.",
      ]),
      option("switch", "balanced", "vision", "Switch play to the far side", [
        "The switch goes straight to an {opponent} full-back, who brings it out.",
        "Slightly overhit; it runs out of play.",
        "A great diagonal that puts the winger in.",
        "A perfect long pass, and your winger crosses for an easy goal.",
      ]),
      option("killer", "risky", "technique", "Try the killer ball through the lines", [
        "You pass it straight to an {opponent} midfielder. The crowd lets you know.",
        "It is a yard too long and runs out of play.",
        "The pass splits the defence and you set up a goal.",
        "You thread the pass, race on to the return and score.",
      ]),
    ],
  },
  {
    id: "second-ball",
    group: "MID",
    kind: "build",
    title: "Second ball",
    text: "A clearance drops and you get to it first. The {opponent} midfielders are on their way.",
    open: "second-ball",
    options: [
      option("safe-win", "safe", "strength", "Play it simple", [
        "You are outmuscled and the ball breaks to {opponent}, who counter.",
        "You get a foot in, but the ball runs loose.",
        "You win it and make a simple pass.",
        "You win it and set a team-mate through for a quick attack.",
      ]),
      option("carry", "balanced", "pace", "Take on the first man", [
        "You lose it as you turn, and have to chase back forty yards.",
        "You carry it a few yards, then lose it.",
        "You drive through the midfield and keep the ball.",
        "You surge forward and pass for a goal.",
      ]),
      option("first-time", "risky", "vision", "Look for the run in behind", [
        "Straight to a defender, and {opponent} come back at you with your team stretched.",
        "Too long. It runs through to the keeper.",
        "Your pass drops over the last defender, and the striker scores.",
        "You find the run, keep going, and get the ball back with the goal open. You do not miss.",
      ]),
    ],
  },
  {
    id: "late-run",
    group: "MID",
    kind: "build",
    title: "The late run",
    text: "Your team is attacking and the box is crowded. You see a gap and have to decide whether to run into it.",
    options: [
      option("hold", "safe", "composure", "Hold your position", [
        "The attack breaks down and you are caught out of position as {opponent} counter.",
        "Nothing comes of it. Safe, but quiet.",
        "You stay in shape and mop up a loose ball.",
        "You recycle it expertly and keep the pressure on.",
      ]),
      {
        ...option("arrive", "balanced", "pace", "Arrive late for the cut-back", [
          "The ball is cleared over your head, and you are out of place for the next attack.",
          "The ball does not come to you and the move breaks down.",
          "You pick up the cut-back and keep it alive.",
          "The cut-back falls to you and you lay it off for an easy finish.",
        ]),
        finish: { right: 0.5, out: 15, drops: false },
      },
      {
        ...option("burst", "risky", "vision", "Run beyond the strikers and hit it as it drops", [
          "You go far too soon, and the flag stops a move that was going somewhere.",
          "You are flagged offside and the move dies.",
          "You arrive perfectly and set up a team-mate for a goal.",
          "You arrive unmarked and slot it home.",
        ]),
        finish: { right: 1, out: 9, drops: true },
      },
    ],
  },
  {
    id: "loose-clearance",
    group: "MID",
    kind: "attack",
    title: "The loose clearance",
    text: "{opponent} only half clear a cross and the ball rolls out to you on the edge of the box.",
    open: "clearance",
    options: [
      option("lay-off", "safe", "vision", "Lay it off and keep them pinned back", [
        "The pass is short and {opponent} finally get out.",
        "The pass is blocked and the pressure eases.",
        "You find the full-back and the attack goes on.",
        "You find the full-back in space, and the next cross is headed in.",
      ]),
      option("second-cross", "balanced", "technique", "Slip it through to the runner", [
        "It hits a defender on the heel, and {opponent} are out.",
        "He was a step too far forward. Offside.",
        "It goes between two of them to a team-mate, who shoots against the bar.",
        "You slip it through, he cannot turn, and he sets it back for you to score.",
      ]),
      option("strike", "risky", "composure", "Strike it through the crowd", [
        "It hits the first shin, and {opponent} clear it upfield.",
        "It is charged down.",
        "It goes through a forest of legs and in.",
        "It leaves your boot like a train and the net bulges.",
      ]),
    ],
  },
  // Defenders: full-backs and centre-backs.
  {
    id: "one-on-one-defend",
    group: "DEF",
    kind: "defend",
    title: "Last man",
    text: "A long ball puts an {opponent} forward through. You are the last defender.",
    options: [
      option("jockey", "safe", "composure", "Stay on your feet and jockey him", [
        "He wrong-foots you and is through, but your keeper saves you.",
        "He gets a shot off, but the keeper saves.",
        "You stay with him until he runs out of room.",
        "You force him wide and take the ball away cleanly.",
      ]),
      {
        ...option("slide", "balanced", "strength", "Commit to a sliding tackle", [
          "You miss. He rounds the keeper too, and hits the post.",
          "You get a touch, but the ball runs loose for a corner.",
          "A perfectly timed tackle wins the ball.",
          "You win the ball, get up with it and play it forward. The whole back line is shouting your name.",
        ]),
        tackle: true,
      },
      option("step", "risky", "vision", "Step up to catch him offside", [
        "He is onside and through on goal, but puts it wide. You were lucky.",
        "He is level with you and the flag stays down. Your keeper has to save.",
        "The flag goes up and your team wins a free-kick.",
        "The flag goes up, and the quick free-kick starts a goal.",
      ]),
    ],
  },
  {
    id: "corner-attack",
    group: "DEF",
    kind: "attack",
    title: "Up for the corner",
    text: "A corner, and {coach} waves you forward. The ball comes over the first defender, straight to you.",
    options: [
      {
        ...option("flick-on", "safe", "technique", "Get a touch at the near post", [
          "You flick it straight out of play.",
          "It comes off the top of your head and somebody boots it away.",
          "A neat flick, and the ball stays in the box.",
          "Your flick finds a team-mate at the far post, and he taps it in.",
        ]),
        header: { right: 2, out: 5.4 },
      },
      {
        ...option("attack-corner", "balanced", "strength", "Attack the ball and head it at goal", [
          "You miss it completely, and have to sprint all the way back.",
          "You get under it and it goes over the bar.",
          "You beat your man to it, and only the bar keeps your header out.",
          "You rise above everyone and bury it.",
        ]),
        header: { right: -0.8, out: 6.8 },
      },
      {
        ...option("peel-off", "risky", "pace", "Peel off to the back post and volley it", [
          "You swing, miss and sit down. The keeper picks up the ball.",
          "The ball never reaches you, and you jog back.",
          "Nobody follows you, and you side-foot it in.",
          "You catch it on the full, into the roof of the net.",
        ]),
        finish: { right: -2.4, out: 7.5, drops: true },
      },
    ],
  },
  {
    id: "corner-defend",
    group: "DEF",
    kind: "defend",
    title: "The corner",
    text: "{opponent} have a corner. {coach} has told you to pick up their biggest header.",
    options: [
      {
        ...option("mark", "safe", "strength", "Stick tight to your man", [
          "You are a step behind. He wins the header and it hits the bar.",
          "He wins the header, but it goes wide.",
          "You stay with him and head it clear.",
          "You win the header outright and the ball is cleared far.",
        ]),
        aerial: { duty: "head", right: 0.6, out: 6.5 },
      },
      {
        ...option("attack-ball", "balanced", "strength", "Attack the ball", [
          "You miss it, and a team-mate has to clear it off the line.",
          "You get a touch, but it falls to a dangerous player.",
          "You win the header and clear the danger.",
          "You win the header so cleanly that it turns into a counter-attack.",
        ]),
        aerial: { duty: "head", right: 1.6, out: 8 },
      },
      {
        ...option("zone", "risky", "vision", "Drop off and defend the space", [
          "The ball drops into the space you left, and only a great save keeps it out.",
          "There is a scramble in the box before a team-mate hacks it away.",
          "You read the flick-on and clear it.",
          "You read it perfectly, intercept and start a break that ends in a goal.",
        ]),
        aerial: { duty: "head", right: -1.6, out: 5.5 },
      },
    ],
  },
  {
    id: "overlap",
    group: "DEF",
    kind: "build",
    title: "Joining the attack",
    text: "You have joined the attack, and the ball comes to you thirty yards out. {opponent} are dangerous on the counter if you lose it.",
    open: "overlap",
    options: [
      option("inside", "safe", "composure", "Play it inside and get back", [
        "The pass is short, and you have a long way to run back.",
        "A quiet pass, and you jog back to your place.",
        "You find a midfielder and your team keeps the ball.",
        "You pick a clean pass that helps the move.",
      ]),
      option("runner", "balanced", "vision", "Slide it in behind for the winger", [
        "It is cut out, and {opponent} attack the gap you left until a team-mate covers for you.",
        "A little too strong, and it runs out of play.",
        "The winger gets to it, and the move goes on.",
        "The winger is in, and he scores.",
      ]),
      option("shoot", "risky", "technique", "Shoot", [
        "You lose the ball, and the captain has to stop the break with a foul.",
        "A weak shot that is blocked.",
        "The keeper can only push your shot out, and a team-mate taps it in.",
        "You hit it cleanly and it flies in. A goal from the back line.",
      ]),
    ],
  },
  // Goalkeepers.
  {
    id: "one-on-one-gk",
    group: "GK",
    kind: "save",
    title: "One on one",
    text: "An {opponent} forward is through and bearing down on you.",
    options: [
      {
        ...option("hold-line", "safe", "composure", "Stay back and make yourself big", [
          "He slots it past you. You hold the line, but he beats you.",
          "He shoots, and it hits you but pops loose.",
          "You stay big and save well.",
          "You smother his shot and the crowd roars.",
        ]),
        // Placed, not blasted, so there is time to react.
        facing: { right: 1.5, out: 16, speed: 18, stands: 0 },
      },
      {
        ...option("close", "balanced", "pace", "Rush out and close the angle", [
          "He lifts it over you and scores.",
          "You get a hand to it, and it runs wide for a corner.",
          "You come out fast and block it.",
          "You block it, gather the loose ball and start a counter with one throw.",
        ]),
        facing: { right: 1, out: 13, speed: 16, stands: 4 },
      },
      {
        ...option("dive", "risky", "strength", "Dive at his feet", [
          "You miss and he scores into an empty net.",
          "You bring him down and he scores the penalty.",
          "You win the ball brilliantly.",
          "You win the ball cleanly, get up and calm everyone down with one look.",
        ]),
        facing: { right: 0.6, out: 10.5, speed: 13, stands: 5.5 },
      },
    ],
  },
  {
    id: "long-shot",
    group: "GK",
    kind: "save",
    title: "The long shot",
    text: "The ball drops to an {opponent} midfielder twenty-five yards out, and there is nobody near him.",
    options: [
      {
        ...option("behind-it", "safe", "strength", "Stay on your line and watch it all the way", [
          "It dips in front of you, squirms under your chest and goes in.",
          "It bounces off you, but a defender hacks it away.",
          "You take it in the chest and fall on it.",
          "You hold it as if it were nothing, and the whole back line breathes out.",
        ]),
        facing: { right: -2, out: 24, speed: 26, stands: 0 },
      },
      {
        ...option("set-dive", "balanced", "composure", "Come out two steps and set yourself", [
          "You go the wrong way and it goes in the other corner.",
          "You get fingertips to it, and it runs out for a corner.",
          "You read it early and push it round the post.",
          "You catch it in full flight, and even the away end claps.",
        ]),
        facing: { right: -2, out: 22, speed: 27, stands: 1.8 },
      },
      {
        ...option("off-line", "risky", "vision", "Creep off your line to cut the angle", [
          "He sees you off your line and lifts it over you.",
          "You are caught in two minds, and it drops in behind you.",
          "The angle is gone, and he hits it straight at you.",
          "You are on it before he can shoot, and your clearance has them running back.",
        ]),
        facing: { right: -1, out: 21, speed: 25, stands: 4.5 },
      },
    ],
  },
  {
    id: "cross-claim",
    group: "GK",
    kind: "save",
    title: "The high ball",
    text: "A cross is swung in and {opponent} players are crowding the six-yard box.",
    options: [
      {
        ...option("punch", "safe", "strength", "Punch it clear", [
          "You punch it straight to an {opponent} player, who scores.",
          "You miss the punch and it scrapes the post.",
          "You punch it clear.",
          "You clear it far upfield.",
        ]),
        aerial: { duty: "punch", right: 0.8, out: 6 },
      },
      {
        ...option("catch", "balanced", "technique", "Come and catch it", [
          "You flap at it and it drops into the net.",
          "You claim it but drop it, then recover.",
          "You catch it cleanly.",
          "You catch it above everyone and throw out quickly, with half their team out of position.",
        ]),
        aerial: { duty: "catch", right: 0.4, out: 5 },
      },
      option("stay-line", "risky", "vision", "Stay on your line and trust your defence", [
        "A free header goes in. Nobody was marking.",
        "A header hits the bar and the rebound goes in.",
        "You stay, and your defence clears.",
        "You shout one name, he heads it away, and the danger is over.",
      ]),
    ],
  },
  {
    id: "sweeper",
    group: "GK",
    kind: "save",
    title: "Behind the line",
    text: "The ball is played over the top. You come out of your box and get to it first, with their forward running at you and nobody behind.",
    open: "sweeper",
    options: [
      option("clear", "safe", "composure", "Hit it long", [
        "You mishit it and {opponent} pounce and score.",
        "You hit it out, but only for a throw-in.",
        "You clear it safely.",
        "You clear it perfectly and your side get out.",
      ]),
      option("control", "balanced", "technique", "Control it and pass", [
        "You lose control and {opponent} score into an empty goal.",
        "A nervous touch, but you recover.",
        "You control it calmly and pass to a defender.",
        "You control it and play a pinpoint pass through two lines.",
      ]),
      option("dribble", "risky", "pace", "Dribble past the forward", [
        "You are tackled, the forward scores and you are lucky not to be sent off.",
        "He nicks it away and slots into the empty goal.",
        "You dribble past him and the crowd cheers.",
        "You beat him and spray a pass to the wing. The whole ground gets up.",
      ]),
    ],
  },
];

export function momentsFor(group: MomentGroup): Moment[] {
  return MOMENTS.filter((moment) => moment.group === group);
}

export function getMoment(id: string): Moment | undefined {
  return MOMENTS.find((moment) => moment.id === id);
}
