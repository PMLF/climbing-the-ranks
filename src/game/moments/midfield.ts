import type { Moment, ShotSpot } from "./index";
import { option } from "./option";

const FREE_KICK: ShotSpot = { right: 4, out: 21, wall: true };

/** Midfielders: central and defensive. */
export const MIDFIELD: readonly Moment[] = [
  {
    id: "free-kick",
    group: "MID",
    kind: "attack",
    title: "The free kick",
    openings: [
      "A foul just outside the box. The referee walks the wall back ten yards and sprays his line. Your team-mates leave the ball to you without being asked.",
      "You are brought down just outside the box. The wall is still arguing about where it should stand.",
      "Twenty yards and a bit. A team-mate stands over the ball next to you, for show. Everybody in the ground knows whose it is.",
      "A free kick from the place where you stay behind after every training. The wall shuffles into line.",
    ],
    asSecond: [
      "A free kick just outside the box. The man who takes these is on the bench, with ice on his ankle. {captain} steps away from the ball and leaves it to you.",
      "Twenty yards out, and the usual taker is not on the pitch. Two of you stand over the ball, and the other one says: “Yours.”",
      "The regular taker is out today, so it is your free kick. The wall is not sure who you are, and you can see it asking.",
    ],
    deadBall: true,
    takes: "freeKicks",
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
    openings: [
      "You win the ball and suddenly there is grass ahead of you. Two team-mates run with you, and {opponent} have only two defenders back.",
      "You read the pass, step in front of it, and there is nobody between you and their last two. Two of yours are already running.",
      "{opponent} lose it in midfield with both full-backs gone. You carry it forward, with a runner on each side.",
      "One touch takes you past their midfield. Two defenders are backing off, and two team-mates are shouting for it.",
    ],
    open: "break",
    options: [
      option("pass", "safe", "vision", "Pass to the free player", [
        "The pass is behind your team-mate and the break is over.",
        "The pass is slow and {opponent} have time to get back.",
        "The free man has it, and your team keeps coming.",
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
    openings: [
      "You receive the ball under pressure in the middle of the pitch. {captain} is calling for it.",
      "The ball comes to you with a man at your back. Everything in front of you is moving, {captain} as well.",
      "You drop between two of them and ask for the ball. You get it, and one of them with it.",
      "{opponent} are pressing high. You have the ball, a second and a half, and three shirts to choose from.",
      "It is one of those spells where nobody can keep hold of the ball. Now you have it.",
    ],
    open: "midfield",
    options: [
      option("simple", "safe", "composure", "Play the simple pass", [
        "The pass is intercepted and {opponent} are suddenly in space.",
        "A scrappy pass, but it finds a shirt.",
        "A clean pass keeps the move going.",
        "A crisp pass opens the pitch for the whole team.",
      ]),
      option("switch", "balanced", "vision", "Switch play to the far side", [
        "The switch goes straight to the {opponent} full-back, who brings it out.",
        "Slightly overhit; it runs out of play.",
        "A great diagonal that puts the winger in.",
        "A perfect long pass, and your winger crosses for an easy goal.",
      ]),
      option("killer", "risky", "technique", "Try the killer ball through the lines", [
        "You pass it straight to the nearest {opponent} midfielder. The crowd lets you know.",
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
    openings: [
      "A clearance drops and you get to it first. The {opponent} midfielders are on their way.",
      "Their keeper goes long, two men jump, and the ball falls to you.",
      "It bounces around midfield like something that nobody wants. You want it, and you get there first.",
      "A header drops at your feet. The first {opponent} midfielder is already on his way.",
    ],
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
    openings: [
      "Your team is attacking and the box is crowded. You see a gap and have to decide whether to run into it.",
      "The ball goes wide, and the defenders all turn to look at it. Nobody is looking at you.",
      "Your winger has it by the line. There is a hole in the middle of their box as big as a car.",
      "Everybody is in the box apart from you. The edge of it is yours, unless you want more than that.",
    ],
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
    openings: [
      "{opponent} only half clear a cross and the ball rolls out to you on the edge of the box.",
      "A header goes up instead of out, and comes down in front of you on the edge of the box.",
      "The keeper punches it, but not far enough. It bounces once on its way to you.",
      "Everyone in their box has a go at clearing it. The last one kicks it to you.",
    ],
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
  {
    id: "in-front",
    group: "MID",
    kind: "defend",
    title: "In front of the back four",
    openings: [
      "{opponent} break through the middle, and you are the only one between the ball and your defence.",
      "You lost sight of him for a second. Now he is running at your centre-backs with the ball, and you are next to him.",
      "A loose pass, and their midfielder is away. You are the one who can catch him.",
    ],
    options: [
      {
        ...option("slow-him", "safe", "composure", "Get goal side and slow him down", [
          "He goes past you as if you were a gate, and shoots at your keeper.",
          "You slow him down, and he finds a pass all the same. It comes to nothing.",
          "You get goal side, he looks for help, and the danger is gone.",
          "You get goal side, he hesitates, and you take it off him standing up.",
        ]),
        tackle: "stand",
      },
      {
        ...option("slide-in", "balanced", "strength", "Slide in", [
          "You slide, he hops, and his shot hits the post.",
          "You get there at the same time, and it runs out for a throw-in.",
          "You take the ball and leave him standing.",
          "You take the ball, get up, and your team is running the other way.",
        ]),
        tackle: "slide",
      },
      {
        ...option("read-it", "risky", "vision", "Let him come, and read the pass", [
          "He does not pass. He shoots, and your keeper gets you out of it.",
          "You guess the wrong side, and only a block at the end keeps it out.",
          "You step into the lane, and the pass hits you on the foot.",
          "You take the pass off his toe, play it forward at once, and your striker scores.",
        ]),
        stop: "front",
      },
    ],
  },
  {
    id: "win-it-back",
    group: "MID",
    kind: "defend",
    title: "Win it back",
    openings: [
      "You give the ball away, and you have about four seconds to do something about it before {coach} does.",
      "Your pass is cut out. Their man is still looking down at the ball.",
      "They have just won it, and for a moment they are all facing the wrong way.",
    ],
    options: [
      option("into-shape", "safe", "composure", "Get back into shape", [
        "You turn your back for a second, and the quick pass goes past you. Your keeper saves.",
        "You get back. So do they, all the way to your box, before it goes out for a goal kick.",
        "You get back, the lines close, and they go backwards.",
        "You get back so quickly that they pass it to where you are standing.",
      ]),
      {
        ...option("straight-back", "balanced", "strength", "Go straight back at him", [
          "He turns you, and there is a hole where you had been. The shot goes over.",
          "You clatter into him. Free kick, and a talk with the referee.",
          "You get it back before he has looked up.",
          "You get it back, and their whole midfield is behind you.",
        ]),
        tackle: "slide",
      },
      option("all-press", "risky", "vision", "Send everybody forward to press", [
        "One pass beats all of you. The shot comes back off the bar.",
        "They play through the first of you and the second. Your keeper has to come out.",
        "They panic, and put it out for a throw-in near their own corner flag.",
        "They panic, their keeper kicks it to you, and two passes later your striker scores.",
      ]),
    ],
  },
  {
    id: "corner-taker",
    group: "MID",
    kind: "build",
    title: "The corner is yours",
    corner: true,
    openings: [
      "You put the ball down by the flag. Somebody behind the boards has an opinion about your shorts.",
      "The wind is blowing towards the goal, and you have a corner.",
      "A corner. In the box they are all pulling at each other, and waiting for you.",
    ],
    options: [
      option("short", "safe", "composure", "Play it short", [
        "You play it short to a man who was not looking, and they run away with it.",
        "Short, back, short, back. It ends with your own keeper.",
        "You play it short, get it back, and the ball stays at their end.",
        "You play it short, get it back with a better angle, and they cannot get out for two minutes.",
      ]),
      option("whip-it", "balanced", "technique", "Whip it in to the near post", [
        "It does not get past the first man, and they are off.",
        "It goes out on the other side without touching anybody.",
        "It goes in hard and low. There is a scramble, and another corner.",
        "It meets your centre-back at full speed. He hardly has to move, and it is headed in.",
      ]),
      option("direct", "risky", "vision", "Go straight for goal", [
        "It goes into the side of the net. Somebody cheers by mistake.",
        "The keeper picks it out of the air like an apple.",
        "The keeper gets both hands to it and drops it, and your striker taps it in.",
        "It swings, it dips, and it goes in at the far post. You look round to see whether it counts. It counts.",
      ]),
    ],
  },
  {
    id: "dropping-ball",
    group: "MID",
    kind: "attack",
    title: "Out of the sky",
    openings: [
      "Their clearance goes straight up. It is coming down on the edge of the box, and you are underneath.",
      "The corner is headed out, high, to where you are standing.",
      "The keeper punches it. You have time to watch it come, which is not always a good thing.",
    ],
    options: [
      option("kill-it", "safe", "technique", "Kill it, and start again", [
        "It bounces off your foot and starts their counter-attack instead.",
        "You kill it at the second try, with somebody already on you. Throw-in to you.",
        "You take it down as if it were nothing, and play it wide.",
        "You take it down, they rush out at you, and you slip it past them to your striker, who scores.",
      ]),
      {
        ...option("guide", "balanced", "composure", "Side-foot it back at goal", [
          "You get it on the shin, and it goes out for a throw-in.",
          "You side-foot it into the keeper's arms.",
          "It is going into the corner, until the keeper's left hand gets there.",
          "No power, only direction. It goes past nine people and in.",
        ]),
        finish: { right: 0.8, out: 14.5, drops: true },
      },
      {
        ...option("smash", "risky", "strength", "Hit it as it drops", [
          "You hit it with everything you have. It is still going up.",
          "You hit the ground first, and then the ball, a little.",
          "You hit it as it drops, it swerves, and the keeper helps it in.",
          "You do not see it go in. You only see that the keeper does not move.",
        ]),
        finish: { right: -0.5, out: 16.5, drops: true },
      },
    ],
  },
  {
    id: "nobody-saw",
    group: "MID",
    kind: "attack",
    title: "Nobody has seen you",
    openings: [
      "The cross is on its way, the defenders have their men, and nobody has you.",
      "You started running at the halfway line. The cross arrives at the same time as you do.",
      "The strikers pull the centre-backs apart, and the cross drops into the gap.",
    ],
    options: [
      {
        ...option("head-down", "safe", "vision", "Head it down for somebody else", [
          "You head it down to the keeper.",
          "You head it down, and there is a scramble with no winner. Corner.",
          "You head it down, and it stays in the box.",
          "You head it down, and your striker taps it in.",
        ]),
        layOff: { by: "head", right: 0.8, out: 8 },
      },
      {
        ...option("head-it", "balanced", "strength", "Head it at goal", [
          "You mistime the jump, and the ball hits you on the ear.",
          "It is on target, and much too soft.",
          "You head it into the corner, and the keeper gets there.",
          "Full speed, full forehead, top corner.",
        ]),
        header: { right: 0, out: 8 },
      },
      {
        ...option("in-front-of-all", "risky", "pace", "Meet it at the near post", [
          "You get in front of everybody, the ball included.",
          "You get a touch, and it goes across the whole goal and out.",
          "You get there first, and it flies in off your forehead.",
          "You come from nowhere, or so they say on the radio, and it is in.",
        ]),
        header: { right: 2, out: 5.8 },
      },
    ],
  },
  {
    id: "quick-one",
    group: "MID",
    kind: "build",
    title: "They are not looking",
    openings: [
      "A foul in the middle. Two of them are still talking to the referee, and a team-mate has tapped the ball to you.",
      "Free kick. Somebody is being given a bottle of water, and you already have the ball, and nobody has noticed.",
      "Free kick. Everybody has turned round to walk back, and your team-mate rolls it to you.",
    ],
    open: "quick",
    options: [
      option("wait", "safe", "composure", "Slow it down and put everyone in place", [
        "You wait. The long ball goes straight to their keeper, who starts a break with it.",
        "You wait, and so do they. Nothing comes of it.",
        "You wait, play it short, and your team has the ball in their half.",
        "You wait until they have lost interest, and find your full-back with nobody near him.",
      ]),
      option("down-the-side", "balanced", "vision", "Play it quickly down the side", [
        "You play it quickly, to one of theirs.",
        "You play it quickly, to a man who is tying his laces.",
        "You play it quickly, the winger is away, and they have to kick it out.",
        "You play it quickly, the winger is away, and his cross is headed in.",
      ]),
      option("striker-now", "risky", "technique", "Look for the striker straight away", [
        "It hits the nearest of them on the back.",
        "Nobody had told your striker.",
        "One pass, and your striker is alone with the keeper. He scores.",
        "You play it, keep running, and get it back in front of an open goal. It is in before they have finished talking.",
      ]),
    ],
  },
  {
    id: "back-to-help",
    group: "MID",
    kind: "defend",
    title: "Back to help",
    openings: [
      "Everybody back. {coach} holds up your number, and then the number of the man you have to mark.",
      "Their free kick is coming in from the side, and you are on the penalty spot.",
      "You are back to help. The cross is coming, and the man next to you is a head taller.",
    ],
    options: [
      {
        ...option("goal-side", "safe", "strength", "Stay goal side of him", [
          "He gets away from you at the last moment and heads it against the post.",
          "He wins it, and heads it into the ground and over.",
          "You stay on the right side of him and get it away.",
          "You get up above him, which surprises you both.",
        ]),
        aerial: { duty: "head", right: 0.4, out: 7 },
      },
      {
        ...option("meet-it", "balanced", "strength", "Go and meet it", [
          "You go to meet it, and it goes over you. Your keeper gets a hand to it.",
          "You get half of it. It comes back in, and out again.",
          "You meet it first, and it goes out to the wing.",
          "You meet it first, and it lands with your striker at the halfway line.",
        ]),
        aerial: { duty: "head", right: 1.4, out: 8 },
      },
      option("second-one", "risky", "vision", "Wait at the edge for the second ball", [
        "You wait, your man does not, and your keeper makes the save of the match.",
        "It falls to one of them, not to you. The shot goes past the post.",
        "It drops out to you, and you get it away.",
        "It drops out to you, and you are off. Forty yards later you give it to your striker, who scores.",
      ]),
    ],
  },
];
