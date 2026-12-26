import type { Moment, ShotSpot } from "./index";
import { option } from "./option";

/** From the penalty spot. */
const PENALTY: ShotSpot = { right: 0, out: 11 };

/** Attackers: winger, striker, attacking midfielder. */
export const ATTACK: readonly Moment[] = [
  {
    id: "through-ball",
    group: "ATT",
    kind: "attack",
    title: "Through on goal",
    openings: [
      "A pass splits the {opponent} defence and you are clear. A defender is chasing back, and a team-mate is running with you.",
      "The ball comes through the legs of the {opponent} centre-back, and you are already running. A team-mate is at your shoulder.",
      "Their line steps up a second too late. You are behind it with the ball, and you can hear somebody breathing at your back.",
      "{captain} looks up once and plays it over the top. It drops in front of you, with the keeper ahead and a defender on his way back.",
      "A clearance turns into a pass. You are through before anybody in the ground has understood it, apart from the man who is chasing you.",
    ],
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
    openings: [
      "{opponent} lose the ball with everyone forward. You run at the last two defenders with a team-mate on each side.",
      "Their corner comes to nothing, and suddenly there is half a pitch in front of you. Two of them are back, and you have a team-mate on either side.",
      "{opponent} have sent everybody up. You take the ball past the first man and look up: two defenders, and help on both sides.",
      "The pass that should have hurt you goes straight to your feet. You turn, and there are only two of them left.",
      "Somebody shouts “Go!”, and you do not need telling. You have the ball, and company on both sides.",
    ],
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
    openings: [
      "The cross swings in and you are the one it is aimed at.",
      "The full-back looks up, sees you, and swings it in.",
      "A deep cross comes over, and hangs long enough for you to think about it.",
      "The ball is out wide, the box is full, and the cross is coming to you.",
      "Their clearance comes straight back in from the wing, and you have half a yard.",
    ],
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
    openings: [
      "The ball falls to you twenty yards out and {coach} is screaming something from the touchline.",
      "The ball breaks to you outside the box. A defender is coming out, and he is in a hurry.",
      "The ball is laid back to you on the edge. For one second nobody is near.",
      "You take it on the turn twenty yards out, and the stand behind the goal gets to its feet.",
      "The ball comes loose from a tackle and rolls to you, with the goal in front and a defender in between.",
    ],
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
    openings: [
      "The referee points to the spot. Nobody looks around to see whose it is. The ball is already on its way to you.",
      "A hand, up there where no hand should be. Penalty. You take the ball from {captain}, and neither of you says a word.",
      "You have hit about a hundred of these in training this month. The referee points to the spot, and you go and fetch the ball.",
      "Penalty. Their keeper walks out to you and says something about your boots. You have not heard him.",
    ],
    asSecond: [
      "The referee points to the spot. {captain} picks up the ball, looks around for the usual man and remembers that he has gone off. He puts it in your hands.",
      "Penalty. The first name on the list is in the stand today, in a coat. The second is yours.",
      "You were the one who was brought down, and you get up with the ball under your arm. The usual taker is off the pitch. {captain} asks only once whether you are sure.",
    ],
    deadBall: true,
    takes: "penalties",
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
  {
    id: "shoot-out",
    group: "ATT",
    kind: "penalty",
    title: "Your kick",
    openings: [
      "Your turn. It is a long walk from the halfway line, and you had never noticed how loud your own boots are.",
      "{captain} pats you on the back and says nothing. You pick the ball up off the grass and carry it to the spot.",
      "Your name is next. The keeper is jumping up and down on his line, and the goal looks smaller than it did all night.",
    ],
    shootOut: {
      won: [
        "If this goes in, it is over. You put the ball down, and somewhere behind you they are already holding on to each other.",
        "Score, and you have won it. The whole ground knows, and it has gone quiet to tell you so.",
        "One kick to win it. Your team-mates are in a line on the halfway line, and one of them cannot look.",
      ],
      lost: [
        "You have to score. If you do not, it is over. The walk takes as long as a season.",
        "Miss, and you are out. You try to think about something else, and there is nothing else.",
        "It all hangs on this one. {captain} shouts something that you do not hear, and you nod.",
      ],
    },
    deadBall: true,
    options: [
      option(
        "same-side",
        "safe",
        "composure",
        "Pick your side early and pass it in",
        [
          "You change your mind in the last step, and the keeper has it in his arms.",
          "You pick your side. So does he, and it is the same one.",
          "Low into the side you had picked on the walk. You breathe out for the first time in a minute.",
          "You send him the wrong way and pass it in. On the walk back your legs belong to you again.",
        ],
        PENALTY,
      ),
      option(
        "full-power",
        "balanced",
        "technique",
        "Hit it as hard as you can",
        [
          "It goes over, and it keeps going. Nobody says a word.",
          "It comes back off the underside of the bar, and not on the right side of the line.",
          "He gets a hand to it, and it takes the hand with it into the net.",
          "It is in before he has finished deciding. The net is still moving when you turn round.",
        ],
        PENALTY,
      ),
      option(
        "chip-it",
        "risky",
        "composure",
        "Chip it softly where he was standing",
        [
          "He has not moved. He catches it, and that picture will be everywhere tomorrow.",
          "You get too much under it, and it lands on the roof of the net.",
          "He goes, and it floats in so slowly that he has time to watch it from the ground.",
          "He dives, it drops in over his feet, and half the ground laughs out loud. You do not dare to.",
        ],
        PENALTY,
      ),
    ],
  },
  {
    id: "rebound",
    group: "ATT",
    kind: "attack",
    title: "The rebound",
    openings: [
      "A shot from the edge, and their keeper can only push it out. You are the first to move.",
      "The ball comes back off the post, and for a moment nobody knows whose it is.",
      "Their keeper drops it. He looks at his gloves, and you look at the ball.",
    ],
    options: [
      {
        ...option("pull-back", "safe", "vision", "Pull it back for a team-mate", [
          "You pull it back to nobody, and {opponent} run out with it.",
          "It is blocked, and comes out to your own midfield.",
          "You keep your head, lay it back, and the attack starts again.",
          "You look up when nobody else would, and your team-mate taps it in.",
        ]),
        layOff: { by: "foot", right: 1.8, out: 8 },
      },
      {
        ...option("guide-it", "balanced", "technique", "Side-foot it back where it came from", [
          "You hit it with your shin, and it goes out for a throw-in.",
          "The keeper gets up faster than you had thought, and smothers it.",
          "You hit it well, and a defender on the line gets his knee in the way.",
          "You guide it in before he is back on his feet.",
        ]),
        finish: { right: 1.4, out: 8.5, drops: false },
      },
      {
        ...option("dive-in", "risky", "pace", "Throw yourself at it, head first", [
          "You and the defender arrive together, and the ball goes the other way.",
          "You get there a moment late, and head the air.",
          "You put your head where others put their boots, and it is in.",
          "A dive, a touch, a net. You hear it before you see it.",
        ]),
        header: { right: 0.6, out: 5.8 },
      },
    ],
  },
  {
    id: "cut-back",
    group: "ATT",
    kind: "attack",
    title: "The cut-back",
    openings: [
      "Your full-back gets to the line and pulls it back. It is coming to you, and the whole defence is running the wrong way.",
      "It comes low across the box, behind the defenders and in front of you.",
      "The winger beats his man, looks up, and rolls it towards the penalty spot. You are on your way there.",
    ],
    options: [
      {
        ...option("stop-it", "safe", "composure", "Lay it back for somebody arriving", [
          "You lay it back to nobody, and {opponent} are gone.",
          "It is a yard behind him. You keep it, by the corner flag.",
          "You lay it back, he turns away from the crowd, and you start again.",
          "Three of them come to you, and you lay it back to the one they left. He scores.",
        ]),
        layOff: { by: "foot", right: 1.4, out: 11 },
      },
      {
        ...option("first-time", "balanced", "technique", "Side-foot it first time", [
          "You look up too early, and the ball goes under your boot.",
          "Straight at the keeper, who says thank you.",
          "You hit it low and true, and the keeper saves with his foot.",
          "First time, along the grass, into the corner. It looked simple.",
        ]),
        finish: { right: 0.4, out: 11.5, drops: false },
      },
      {
        ...option(
          "let-it-run",
          "risky",
          "technique",
          "Let it run, and hit it with the other foot",
          [
            "You let it run. It runs to a defender.",
            "It is not your better foot, and now everybody knows.",
            "The defender slides past the place where you should have been, and you put it in.",
            "You let it run across you, he falls for the first idea, and you finish with the second.",
          ],
        ),
        finish: { right: -1.6, out: 13, drops: false },
      },
    ],
  },
  {
    id: "hold-up",
    group: "ATT",
    kind: "attack",
    title: "Back to goal",
    openings: [
      "The ball is played in to your feet, with a centre-back against your back. You can feel him thinking.",
      "A long, hard pass in to your feet. Their defender has hold of your shirt, and the referee is looking at something else.",
      "You ask for it short, outside the box, and you get it, together with a knee in the back of your leg.",
    ],
    positions: ["ST", "CAM"],
    options: [
      {
        ...option("lay-back", "safe", "strength", "Hold him off and lay it back", [
          "He gets a foot round you and comes away with it.",
          "You keep it, but only by falling over it. Free kick to you, a long way out.",
          "You hold him off and lay it back, and your team moves up.",
          "You hold off two of them, lay it back, and your team-mate scores with his first touch.",
        ]),
        layOff: { by: "foot", right: 1.5, out: 12.5, held: true },
      },
      {
        ...option("roll-him", "balanced", "technique", "Roll him and shoot", [
          "He was waiting for it. You turn into his chest.",
          "You get round him and drag it wide.",
          "You roll him and shoot, and the keeper gets his fingertips to it.",
          "You lean one way, go the other, and hit it before he has turned round. It is in.",
        ]),
        shotFrom: { right: -1.5, out: 17 },
      },
      option("flick", "risky", "vision", "Flick it round the corner and run", [
        "The flick goes to their other centre-back, who has never had an easier ball.",
        "The idea was good. The flick was not.",
        "You flick it, run past him, get it back and finish low.",
        "One touch to the winger, one touch back, and you lift it over the keeper as if you had all day.",
      ]),
    ],
  },
  {
    id: "their-mistake",
    group: "ATT",
    kind: "attack",
    title: "Their mistake",
    openings: [
      "Their centre-back plays it back without looking. You had been hoping for that for an hour.",
      "You press a man who does not like to be pressed. He gives you the ball, and there is only the keeper in front.",
      "A bad touch by their last defender, and it is yours. He is already running after you.",
    ],
    open: "clear",
    options: [
      option("square", "safe", "vision", "Square it to a team-mate", [
        "You hurry it, and the pass goes behind him and out to their full-back.",
        "Your team-mate has not moved as fast as you have. The moment is gone.",
        "You wait, play it square, and the pressure stays on.",
        "You draw the keeper out and square it, and your team-mate scores without breaking stride.",
      ]),
      option("shoot-early", "balanced", "technique", "Shoot before he gets back", [
        "You snatch at it, and it goes out nearer to the corner flag.",
        "The keeper has come out quickly, and it hits his chest.",
        "You hit it early, and he has to stretch to turn it round the post.",
        "You do not give him time to be sorry. Low, and in.",
      ]),
      option("past-him", "risky", "pace", "Take it past the man who lost it", [
        "He wants it back more than you want to keep it, and he gets it.",
        "You get past him, and push it too far.",
        "He slides in, angry with himself. You step over him and put it in.",
        "You send him one way and the keeper the other, and walk it in.",
      ]),
    ],
  },
  {
    id: "wing-duel",
    group: "ATT",
    kind: "attack",
    title: "One on one out wide",
    openings: [
      "You have the ball by the touchline, and their full-back in front of you. He has been breathing hard for ten minutes.",
      "The switch of play finds you with all the grass in the world and one defender.",
      "Their full-back shows you the outside. He has been doing it all match.",
    ],
    open: "wing",
    positions: ["LW", "RW"],
    options: [
      option("turn-back", "safe", "composure", "Stop, turn, and give it back", [
        "You turn into the man who had come back to help him, and he is away.",
        "A safe pass, and a groan from the stand.",
        "You turn away from him, play it inside, and the attack goes on.",
        "You turn back, he switches off, and you slip it through to a team-mate, who scores.",
      ]),
      option("outside", "balanced", "pace", "Go down the outside and cross", [
        "You cross it over everybody, and very nearly over the stand.",
        "It hits the first man. It always hits the first man.",
        "You get half a yard and hang it at the far post. There is a header, and the keeper claws it out.",
        "You mean it as a cross. It drifts over the keeper and in. Nobody needs to know.",
      ]),
      option("cut-inside", "risky", "technique", "Cut inside and curl it", [
        "You cut inside, into two more of them.",
        "You cut inside and curl it, a long way over.",
        "Inside, one touch, and round the keeper into the far corner.",
        "He knows that you will cut inside. Everybody knows. It goes in all the same.",
      ]),
    ],
  },
  {
    id: "far-post",
    group: "ATT",
    kind: "attack",
    title: "The far post",
    openings: [
      "A deep cross goes over the keeper, over the centre-backs, over everybody, towards you.",
      "You drift off your man to the far post. The cross is long, but not too long for you.",
      "Everybody has gone to the near post. You have not.",
    ],
    options: [
      {
        ...option("back-across", "safe", "strength", "Head it back across goal", [
          "You head it back across, and over the heads of everyone.",
          "You head it back, and a defender gets in the way. Throw-in to you, high up the pitch.",
          "You head it back into the middle, and it stays in there.",
          "You head it back across goal, and your team-mate taps it in from a yard.",
        ]),
        layOff: { by: "head", right: -2.6, out: 6 },
      },
      {
        ...option("down", "balanced", "strength", "Head it down, at goal", [
          "You jump at the same time as your own full-back.",
          "You get up well, and head it into the side of the net.",
          "Down, as they teach it, and it bounces up on to the bar.",
          "Down and in, past a keeper who is still on his way across.",
        ]),
        header: { right: -1.8, out: 6 },
      },
      {
        ...option("volley-it", "risky", "technique", "Take it on the volley", [
          "You swing at it, and it goes out for a throw-in.",
          "You get hold of it, and it goes past the wrong side of the post.",
          "You volley it into the ground, and it bounces up into the roof of the net.",
          "You hit it as it drops, across the keeper. You will be asked about that one for years.",
        ]),
        finish: { right: -2, out: 9, drops: true },
      },
    ],
  },
  {
    id: "off-his-line",
    group: "ATT",
    kind: "attack",
    title: "He is off his line",
    openings: [
      "Their keeper has come to the edge of his box to shout at somebody. You have the ball, a long way out, and you have seen him.",
      "A long clearance lands at your feet, and their keeper is nowhere near his goal.",
      "Their keeper has been up to help with a throw-in, and he is walking back. You have the ball.",
    ],
    options: [
      option("leave-it", "safe", "composure", "Play it simple and forget it", [
        "You are still thinking about it when somebody takes the ball off you.",
        "A safe pass. {coach} has both hands on his head.",
        "You play it wide, and the attack is still on.",
        "You pretend, they all run back to the line, and you roll it to a free man, who scores.",
      ]),
      {
        ...option("closer", "balanced", "pace", "Get closer first", [
          "You get closer, and so do three of them.",
          "By the time you shoot he is back, and it is an easy one.",
          "You carry it to the edge and shoot. He is still running backwards when he tips it over.",
          "You get to the edge, look once, and put it where he is not.",
        ]),
        shotFrom: { right: 0.5, out: 20 },
      },
      {
        ...option("lift-it", "risky", "technique", "Lift it from where you are", [
          "It goes along the ground. Nobody is sure what you were trying to do.",
          "It has the height, and it has the length, and it lands on the roof of the net.",
          "It goes up, and up, and he runs, and it drops in behind him.",
          "He turns round in time to watch. First the ground goes quiet, and then it does not.",
        ]),
        shotFrom: { right: 1.5, out: 38, stands: 9 },
      },
    ],
  },
  {
    id: "our-corner",
    group: "ATT",
    kind: "attack",
    title: "The corner",
    openings: [
      "A corner for you. The plan on the board says near post, and the near post is you.",
      "Two of them have come to stand next to you. Somebody has told them about you.",
      "A corner. {captain} holds up two fingers. Nobody can remember what two fingers means, but the ball is coming to you.",
    ],
    options: [
      {
        ...option("flick-it-on", "safe", "technique", "Flick it on", [
          "You flick it over the bar.",
          "It comes off your shoulder, and you have another corner.",
          "A flick, a scramble, and it is still in there.",
          "Your flick drops behind everybody, and your team-mate taps it in.",
        ]),
        layOff: { by: "head", right: 2.4, out: 5.8 },
      },
      {
        ...option("middle-of-it", "balanced", "strength", "Attack it in the middle", [
          "You and your own centre-back go for the same ball, and he is bigger.",
          "You get above it, and put it wide.",
          "A proper header, and a man on the line puts his thigh in the way.",
          "You meet it in front of everybody, and it is in before they have turned.",
        ]),
        header: { right: -0.5, out: 7 },
      },
      {
        ...option("wait-outside", "risky", "vision", "Drop out to the edge and wait", [
          "It never comes out to you, and their break goes past you.",
          "It comes out to you at knee height. You miss it.",
          "It comes out, you hit it through all of them, and it goes in off somebody's heel.",
          "It drops out of the sky, you do not let it land, and the net nearly comes off.",
        ]),
        finish: { right: 0.6, out: 16, drops: true },
      },
    ],
  },
];
