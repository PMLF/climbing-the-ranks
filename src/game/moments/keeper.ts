import type { Moment } from "./index";
import { option } from "./option";

/** Goalkeepers. */
export const KEEPER: readonly Moment[] = [
  {
    id: "one-on-one-gk",
    group: "GK",
    kind: "save",
    title: "One on one",
    openings: [
      "The {opponent} forward is through and bearing down on you.",
      "Your defence is standing there with one arm up. The flag is not. He is through, and you are what is left.",
      "One pass takes out four of yours, and their forward is alone with you and the ball.",
      "He takes it past the last man and looks up. You are the first thing he sees.",
    ],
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
    openings: [
      "The ball drops to the {opponent} midfielder twenty-five yards out, and there is nobody near him.",
      "Nobody closes him down. He looks at the ball, then at you, and pulls his leg back.",
      "A corner is cleared to a man outside the box, who has been waiting for exactly that.",
      "He tried it earlier, and it went into the stand. He is going to try it again.",
    ],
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
    openings: [
      "A cross is swung in and {opponent} players are crowding the six-yard box.",
      "The winger gets past your full-back and sends it high into the middle. There are shirts all round you.",
      "It hangs in the wind, and everybody looks at it, and then at you.",
      "A free kick from the side is swung in towards your six-yard box. Somebody is standing on your foot.",
    ],
    options: [
      {
        ...option("punch", "safe", "strength", "Punch it clear", [
          "You punch it straight to the nearest {opponent} player, who scores.",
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
    openings: [
      "The ball is played over the top. You come out of your box and get to it first, with their forward running at you and nobody behind.",
      "Your back line is up at halfway. The long ball drops behind it, and you are the nearest.",
      "You see it before they do, and you are out of your box and on the ball. Now what? He is coming.",
      "The pass is too long for their forward and too short for your goal kick. You come out and get it, with him on his way.",
    ],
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
  {
    id: "free-kick-faced",
    group: "GK",
    kind: "save",
    title: "The free kick",
    openings: [
      "A free kick, twenty yards out, touched to one side. The wall has broken, and he is shooting.",
      "They play the free kick short, one of them stops it, and the other one is already swinging.",
      "It is laid off to the man who takes everything for them. You have seen the videos.",
    ],
    options: [
      {
        ...option("cover-middle", "safe", "strength", "Cover the middle", [
          "It goes round you and in. You had the middle covered.",
          "You get something behind it, and it is hacked off the line.",
          "It comes to you, and you hold it.",
          "It comes to you, you hold it, and you throw it out before they have turned round.",
        ]),
        facing: { right: 3, out: 22, speed: 25, stands: 0 },
      },
      {
        ...option("step-across", "balanced", "composure", "Take a step to the far side", [
          "You step to the far side, and it goes in at the near one.",
          "You get a hand to it, and it hits the bar and goes over.",
          "You step across and push it round the post.",
          "You step across and catch it, and you look as if you had known.",
        ]),
        facing: { right: 3, out: 21, speed: 25, stands: 1.5 },
      },
      {
        ...option("go-early", "risky", "vision", "Guess, and go early", [
          "You go early, and he puts it where you were.",
          "You go the right way, but not far enough. In off the post.",
          "You go before he has hit it, and you are there when it arrives.",
          "You guess, you fly, and you get it with the wrong hand. They will show that one again.",
        ]),
        facing: { right: 3.4, out: 20, speed: 28.5, stands: 0.8 },
      },
    ],
  },
  {
    id: "close-in",
    group: "GK",
    kind: "save",
    title: "From close in",
    openings: [
      "The cross is headed down, and their striker is in front of you with the ball.",
      "It bounces off two of your own, and lands in front of the man you were hoping had gone home.",
      "A scramble, a leg, another leg, and suddenly one of them has it and is looking at you.",
    ],
    options: [
      {
        ...option("stand-up", "safe", "composure", "Stand up and make him beat you", [
          "He beats you.",
          "It hits you on the knee and stays in front of you. You fall on it.",
          "You stand, he shoots, it hits you. That is the whole job.",
          "You stand, he shoots, and you hold it. He looks at you for a while.",
        ]),
        facing: { right: 0.8, out: 11.5, speed: 13.5, stands: 0.6 },
      },
      {
        ...option("spread", "balanced", "strength", "Spread yourself", [
          "You spread yourself, and it goes between your legs.",
          "It comes off your foot, and a defender kicks it away.",
          "You spread yourself, and he has nothing to aim at.",
          "A leg, from nowhere. Their whole bench had already got up.",
        ]),
        facing: { right: 0.8, out: 11, speed: 13.5, stands: 3 },
      },
      {
        ...option("at-his-feet", "risky", "pace", "Go for his feet", [
          "You go for his feet. He has already shot.",
          "You get there, and the ball squeezes under you and in.",
          "You take it off his boot.",
          "You take it off his boot, get up, and the crowd makes a noise that it usually keeps for goals.",
        ]),
        facing: { right: 0.5, out: 10, speed: 13, stands: 5 },
      },
    ],
  },
  {
    id: "their-kick",
    group: "GK",
    kind: "their-penalty",
    title: "Their kick",
    openings: [
      "He puts the ball down, picks it up and puts it down again. You tap both posts and wait.",
      "The next one walks up. He looks at one corner for a moment too long, and you cannot tell if he wanted you to see it.",
      "You take your time going back to the line. The referee tells you to hurry, and you ask him to say it again.",
    ],
    shootOut: {
      // Seen from the one who takes it: scoring wins it for them, or missing loses it.
      won: [
        "If this goes in, you are out. He knows it too, and he is not looking at you.",
        "Stop this one, or it is over. Behind the goal somebody has started to pray out loud.",
        "This is to stay in it. You stretch your arms until the goal feels a little smaller.",
      ],
      lost: [
        "Save this and you have won. He wipes his hands on his shirt, twice.",
        "One save and it is finished. The halfway line is full of people who trust you.",
        "He has to score. You have to be in the way. You have the easier job, you tell yourself.",
      ],
    },
    options: [
      {
        ...option("wait-late", "safe", "vision", "Stay up as long as you can", [
          "You are still waiting when it hits the net.",
          "You wait, you see it, and it is too well placed.",
          "You read it and get close, and close is not enough.",
          "You wait until he has to choose, and you are there before the ball.",
        ]),
        facing: { right: 0, out: 11, speed: 22, stands: 0 },
      },
      {
        ...option("trust-the-notes", "balanced", "composure", "Trust what you know about him", [
          "The notes said left. It goes right, and hard.",
          "The right side, a foot too low.",
          "You get fingertips to it, and it goes in off the post.",
          "The notes said left. It goes left, and you are already lying on it.",
        ]),
        facing: { right: 0, out: 11, speed: 24.5, stands: 0 },
      },
      {
        ...option("talk-to-him", "risky", "charisma", "Say something to him, and take a step out", [
          "He laughs, waits for you to finish, and rolls it into the other corner.",
          "You talk too long, and you are still on the wrong foot when he shoots.",
          "He looks up at the wrong moment. He hits it at you, and you push it over.",
          "He asks you what you said. Then he shoots, and you are holding the ball.",
        ]),
        facing: { right: 0, out: 11, speed: 27, stands: 0.6 },
      },
    ],
  },
  {
    id: "their-corner",
    group: "GK",
    kind: "save",
    title: "Their corner",
    openings: [
      "Their corner swings in towards your goal, with nine people between you and the ball.",
      "They have put one of theirs right in front of you. He is facing you, not the ball.",
      "The corner is coming in with the wind behind it.",
    ],
    options: [
      {
        ...option("fist", "safe", "strength", "Get a fist to it", [
          "You get a fist to somebody's head, and the ball goes in.",
          "It comes off your knuckles, straight up, and it is kicked away.",
          "You get a fist to it, and it goes out to the wing.",
          "You get both fists to it, and it goes further than some people can kick it.",
        ]),
        aerial: { duty: "punch", right: 1, out: 5.8 },
      },
      {
        ...option("take-it", "balanced", "technique", "Come and take it", [
          "You come, you stop, and you are nowhere. He heads it in.",
          "You take it, somebody takes you, and it comes loose. Free kick to you.",
          "You take it above all of them.",
          "You take it above all of them, run to the edge of your box, and throw it forty yards.",
        ]),
        aerial: { duty: "catch", right: 0.6, out: 5 },
      },
      option("leave-line", "risky", "vision", "Stay at home, and move your men", [
        "You move the wrong one. A free header, and it is in.",
        "They win it, and you only get your fingers to it. It goes in off the post.",
        "The man you moved is the man who heads it out.",
        "The man you moved heads it out, and you had known it from their first step.",
      ]),
    ],
  },
  {
    id: "rolled-back",
    group: "GK",
    kind: "save",
    title: "Rolled back",
    openings: [
      "Their winger gets to the line and rolls it back, and somebody is running on to it.",
      "The pass goes behind your whole defence. You have to turn, and he has only to hit it.",
      "Everybody has gone towards the near post, you included. The ball has not.",
    ],
    options: [
      {
        ...option("back-to-the-middle", "safe", "composure", "Get back to the middle", [
          "You get back to the middle, and it goes in at the side.",
          "You get back, it hits your legs, and it is kicked clear.",
          "You get back in time, and he hits it at you.",
          "You get back in time, and catch it with your chest and both arms. You stay down for a while. It is nice down there.",
        ]),
        facing: { right: -1, out: 14, speed: 18, stands: 0 },
      },
      {
        ...option("off-and-set", "balanced", "strength", "One step out, and set yourself", [
          "You are still moving when he hits it, and it goes in under you.",
          "You get a glove to it, and it rolls along the line until somebody kicks it.",
          "One step, both feet down, and you push it over.",
          "One step, both feet down, one hand. He was already running to the corner flag.",
        ]),
        facing: { right: -1, out: 14, speed: 19, stands: 1.8 },
      },
      {
        ...option("charge", "risky", "pace", "Charge out at him", [
          "You charge out, he waits, and rolls it in.",
          "You get close enough to hear him laugh. It goes in.",
          "You are on him before he can lift his head.",
          "You are on him so quickly that he passes it to you.",
        ]),
        facing: { right: -0.8, out: 12, speed: 15, stands: 4.5 },
      },
    ],
  },
  {
    id: "tight-angle",
    group: "GK",
    kind: "save",
    title: "From the side",
    openings: [
      "He is through, but not in the middle. The angle is tight, and he is running out of pitch.",
      "He goes round the last man on the outside, and there is a yard of goal left for him to look at.",
      "The pass takes him wide. He could cross it. You can see that he will not.",
    ],
    options: [
      {
        ...option("near-post", "safe", "strength", "Stand at the near post", [
          "He sees the far corner, and finds it.",
          "It comes through your legs, and a defender gets it off the line.",
          "He goes for the near post, and you are standing there.",
          "He goes for the near post, and you catch it. He should have known, and you tell him so.",
        ]),
        facing: { right: 4, out: 15, speed: 18, stands: 0.3 },
      },
      {
        ...option("come-out", "balanced", "pace", "Come out and make the goal small", [
          "You come out, and he dinks it over you.",
          "It hits your shoulder and goes over. Corner.",
          "You come out, and there is nothing left to aim at.",
          "You come out, he tries to go round you, and you take it off him like a hat off a hook.",
        ]),
        facing: { right: 4, out: 14, speed: 17, stands: 2.8 },
      },
      {
        ...option("cheat", "risky", "vision", "Leave the near post open, and wait for it", [
          "He takes the near post, and says thank you.",
          "He takes the near post, you are there, and it goes in all the same.",
          "He takes the bait, and you are there.",
          "He takes the bait, you are there, and you hold it. {coach} asks you afterwards never to do that again.",
        ]),
        facing: { right: 4, out: 13, speed: 23.5, stands: 1.2 },
      },
    ],
  },
  {
    id: "pass-to-keeper",
    group: "GK",
    kind: "save",
    title: "The pass back",
    openings: [
      "Your centre-back plays it back to you, outside your box, and their forward follows it.",
      "“Keeper!” they shout, which is how you know that you are in trouble. The ball is coming to you, and so is he.",
      "Everybody is marked, so they give it to the one who is not. That is you.",
    ],
    open: "sweeper",
    options: [
      option("row-z", "safe", "strength", "Kick it as far as you can", [
        "You kick it as far as him. He puts it in the empty goal.",
        "It goes straight up. You have time to be embarrassed before it comes down in the stand.",
        "You kick it a long way, and the crowd likes it more than {coach} does.",
        "You kick it a long way, and it turns into a pass.",
      ]),
      option("find-one", "balanced", "technique", "Take a touch and find a midfielder", [
        "You take a touch, and he takes the next one, and it is in.",
        "The touch is heavy, and you get to it just before him.",
        "You take a touch, look up, and find your man.",
        "You take a touch, and with one pass their front three are out of the match.",
      ]),
      option("go-past", "risky", "composure", "Let him come, and go past him", [
        "He comes, you go, and he has the ball. It is in.",
        "You go past him and lose it to the second one. It is in.",
        "You drag it back, and he slides past you into the advertising.",
        "You drag it back, he slides past, and you wait for him to get up, because you have time.",
      ]),
    ],
  },
];
