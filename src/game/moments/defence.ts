import type { Moment } from "./index";
import { option } from "./option";

/** Defenders: full-backs and centre-backs. */
export const DEFENCE: readonly Moment[] = [
  {
    id: "one-on-one-defend",
    group: "DEF",
    kind: "defend",
    title: "Last man",
    openings: [
      "A long ball puts the {opponent} forward through. You are the last defender.",
      "The ball goes over your partner's head, and their forward is on to it. There is you, and then there is the keeper.",
      "A slip in midfield, one pass, and their number nine is running at your goal with half a pitch to himself.",
      "The flag stays down. He is away, and you are the only one level with him.",
    ],
    options: [
      {
        ...option("jockey", "safe", "composure", "Stay on your feet and jockey him", [
          "He wrong-foots you and is through, but your keeper saves you.",
          "He gets a shot off, but the keeper saves.",
          "You stay with him until he runs out of room.",
          "You force him wide and take the ball away cleanly.",
        ]),
        tackle: "stand",
      },
      {
        ...option("slide", "balanced", "strength", "Commit to a sliding tackle", [
          "You miss. He rounds the keeper too, and hits the post.",
          "You get a touch, but the ball runs loose for a corner.",
          "A perfectly timed tackle wins the ball.",
          "You win the ball, get up with it and play it forward. The whole back line is shouting your name.",
        ]),
        tackle: "slide",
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
    openings: [
      "A corner, and {coach} waves you forward. The ball comes over the first defender, straight to you.",
      "A corner. Their biggest man has hold of your shirt, which means that he is worried. The ball comes to you.",
      "You jog up for the corner, past their keeper, who says something. The ball swings towards you.",
      "{captain} taps the top of his head. It is the signal. The corner is coming to you.",
    ],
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
    openings: [
      "{opponent} have a corner. {coach} has told you to pick up their biggest header.",
      "They have won a corner, and their centre-backs have come up. The tallest one stands next to you and smiles.",
      "The third {opponent} corner in two minutes. Everybody is tired of it, except for the man you are marking.",
      "A corner. Your keeper shouts five names, and yours is the first.",
    ],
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
    openings: [
      "You have joined the attack, and the ball comes to you thirty yards out. {opponent} are dangerous on the counter if you lose it.",
      "You see the gap and go. The winger plays it back to you, thirty yards from their goal.",
      "Nobody follows you forward, so you keep going. Now you have the ball, and a long way home.",
      "“Stay,” {coach} had said. You are thirty yards from their goal, and the ball is at your feet.",
    ],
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
  {
    id: "the-winger",
    group: "DEF",
    kind: "defend",
    title: "The winger",
    openings: [
      "Their winger has the ball, and the touchline, and you.",
      "He has a trick, and you have seen it on video eleven times. Here he comes.",
      "The switch of play finds their winger on his own, with only you in front.",
    ],
    positions: ["LB", "RB"],
    options: [
      {
        ...option("show-the-line", "safe", "composure", "Stay on your feet and show him the line", [
          "He goes down the line and past you, and his cross goes across the whole goal.",
          "He gets his cross in. It is not much of a cross.",
          "You show him the line until there is no more of it.",
          "You show him the line, and he runs out over it with the ball. Your bench stands up and claps.",
        ]),
        tackle: "stand",
      },
      {
        ...option("slide-across", "balanced", "strength", "Slide in as he goes past", [
          "You slide, and he is not there any more. He shoots into the side netting.",
          "You get a piece of it. Throw-in, and he wants to know what is wrong with you.",
          "You take the ball, and he goes over the boards.",
          "You take the ball, get up before he does, and you have the whole wing to yourself.",
        ]),
        tackle: "slide",
      },
      option("step-in", "risky", "vision", "Step in front of the pass to him", [
        "You step in, they play it behind you, and your keeper has to come out and save.",
        "You are half a second late, and he is away. A centre-back gets you out of it.",
        "You read it, and take it off his toe.",
        "You read it, keep running, and your cross is headed in at the other end.",
      ]),
    ],
  },
  {
    id: "behind-you",
    group: "DEF",
    kind: "defend",
    title: "Behind you",
    openings: [
      "The cross is long. It is coming over everybody to your side, and there is somebody behind you whom you can only hear.",
      "It goes over your partner, and it is yours. So is the man at your back.",
      "The ball comes down slowly out of the lights. You have to run backwards to get to it.",
    ],
    options: [
      {
        ...option("behind", "safe", "composure", "Head it behind for a corner", [
          "You leave it for the keeper, and he has left it for you. Their forward hits the bar.",
          "You get it out, only just, off somebody's back.",
          "You head it behind, and everybody can breathe.",
          "You head it behind, and then you win the next one too, all the way to halfway.",
        ]),
        aerial: { duty: "head", right: -1.6, out: 5.5 },
      },
      {
        ...option("back-out", "balanced", "strength", "Head it back where it came from", [
          "You misjudge it, and he brings it down behind you. The shot is blocked on the line.",
          "You get under it, and it goes straight up. It takes three of you to get rid of it.",
          "You get it clear, over the winger's head.",
          "You get it clear, and it goes so far that their keeper has to deal with it.",
        ]),
        aerial: { duty: "head", right: -1.2, out: 7 },
      },
      option("chest", "risky", "technique", "Chest it down and play out", [
        "You chest it down to him. Your keeper gets a foot to the shot.",
        "The chest is fine, the foot is not, and his shot goes just wide.",
        "You chest it down, turn, and play out, as if there were nobody there.",
        "You chest it down, beat one, and hit it fifty yards. Your winger scores from it.",
      ]),
    ],
  },
  {
    id: "long-throw",
    group: "DEF",
    kind: "defend",
    title: "The long throw",
    openings: [
      "Their full-back is drying the ball with his shirt. He can throw it as far as other people can kick it.",
      "A long throw. It is like a corner, only uglier.",
      "The towel comes out, and that means one thing.",
    ],
    options: [
      {
        ...option("stick", "safe", "strength", "Stick to your man", [
          "He turns you, and gets his boot to it. Past the post.",
          "You both miss it. It bounces through the lot of you and out.",
          "He goes nowhere without you, and you get it away.",
          "He goes nowhere without you, and you send it back over the thrower's head.",
        ]),
        aerial: { duty: "head", right: 1.4, out: 6 },
      },
      {
        ...option("in-front-of-him", "balanced", "strength", "Get in front and head it", [
          "You get in front, and it goes over you to the man you left. He hits the bar.",
          "You head it up instead of out. It takes another minute to get rid of it.",
          "You get in front, and head it as far as you can.",
          "You get in front, and head it to your own winger. On purpose, you will say.",
        ]),
        aerial: { duty: "head", right: 2, out: 7.2 },
      },
      option("keepers-ball", "risky", "vision", "Shout for the keeper", [
        "You shout. He shouts. Nobody moves, and it goes just past the post.",
        "Your keeper comes, does not get there, and somebody heads it over the empty goal.",
        "Your keeper comes and takes it off your head. That was the plan.",
        "Your keeper takes it, throws it at once, and eight seconds later your striker scores.",
      ]),
    ],
  },
  {
    id: "play-out",
    group: "DEF",
    kind: "build",
    title: "Out from the back",
    openings: [
      "The ball is at your feet, their forwards are running at you, and {coach} does not like it when you kick it away.",
      "Your keeper rolls it to you with a look that says “sorry”.",
      "They are pressing with three. You have the ball, and a gap that is closing.",
    ],
    open: "play-out",
    options: [
      option("nearest", "safe", "composure", "Give it to the nearest midfielder", [
        "The pass is soft, and they have it thirty yards from your goal.",
        "It is a bad ball to be given, but he survives it.",
        "You give it and move, and you are out.",
        "You give it, get it back, and their whole press is behind you.",
      ]),
      option("far-wing", "balanced", "vision", "Hit it out to the far wing", [
        "It goes to their full-back, who has time to wave.",
        "It is too long by the length of a man.",
        "You hit it sixty yards, on to a chest.",
        "You hit it sixty yards, the winger does the rest, and his cross is headed in.",
      ]),
      option("carry-it", "risky", "technique", "Carry it past the first of them", [
        "He takes it off you, and for a few seconds it is all very bad.",
        "You get past him, and push it too far. Goal kick.",
        "You go past one, then another, and look up. One pass, and your striker scores.",
        "You keep going, and nobody stops you, so you keep going. You had not expected to be in their box, and you finish as if you had.",
      ]),
    ],
  },
  {
    id: "everybody-up",
    group: "DEF",
    kind: "attack",
    title: "Everybody up",
    openings: [
      "A free kick out wide, and {coach} is waving with both arms. That means you.",
      "You go up for the free kick, past your own keeper's worried face.",
      "Your winger stands over the free kick and lifts one arm. You start your run.",
    ],
    options: [
      option("pull-away", "safe", "strength", "Pull your men away and leave the space", [
        "You leave it. So does everybody else.",
        "You get in the way of the wrong people. It comes to nothing, but you keep the ball.",
        "You take two of them away with you, and it ends in a corner.",
        "You take two of them away with you, and your partner taps it in.",
      ]),
      {
        ...option("get-to-it", "balanced", "strength", "Get your head to it", [
          "You run under it.",
          "You get to it, and head it to where the photographers are.",
          "You get to it, and the keeper needs two goes to hold it.",
          "You get to it, and nobody can get to you. It is in.",
        ]),
        header: { right: 0.3, out: 8 },
      },
      {
        ...option("late-dive", "risky", "pace", "Start late and throw yourself at it", [
          "You start late, and you arrive late.",
          "You dive, and head the grass.",
          "You dive, and feel it, and hear the net.",
          "You dive between two boots, and come up with mud on your face. It is in.",
        ]),
        header: { right: 1.5, out: 6.2 },
      },
    ],
  },
  {
    id: "his-back-to-you",
    group: "DEF",
    kind: "defend",
    title: "His back to you",
    openings: [
      "The ball is on its way to their striker's feet. He has his back to you, and an elbow out.",
      "Their striker drops off and asks for it. You go with him, and the space behind you gets bigger with every step.",
      "He has been waiting for this ball all match, with you at his back. Here it comes.",
    ],
    positions: ["CB"],
    options: [
      {
        ...option("stay-behind", "safe", "composure", "Stay behind him and do not let him turn", [
          "He turns anyway, and shoots. Your keeper sees it late, and it goes just past the post.",
          "He cannot turn, so he lays it off, and the next man shoots over.",
          "He cannot turn. He plays it back to where it came from.",
          "He cannot turn, tries to, and loses it. You did not even have to touch him.",
        ]),
        stop: "stay",
      },
      {
        ...option("nick-it", "balanced", "pace", "Get round him and nick it", [
          "You go round one side, he goes round the other. Your keeper has to come out and block.",
          "You get a toe to it and most of his ankle. Free kick, a long way out.",
          "You get round him and poke it away to your captain.",
          "You get round him, take it with you, and leave him looking for it.",
        ]),
        stop: "round",
      },
      {
        ...option("in-front", "risky", "vision", "Step in front before it gets there", [
          "You step in front and miss it. He is alone, and hits the side netting.",
          "It skips under your foot. He is away, and only the keeper's legs keep it out.",
          "You step in front of him and take it in your stride.",
          "You step in front, keep going, and find the striker at the other end. He scores.",
        ]),
        stop: "front",
      },
    ],
  },
  {
    id: "in-the-way",
    group: "DEF",
    kind: "defend",
    title: "Get in the way",
    openings: [
      "He has room to shoot, twelve yards out, and you are the nearest.",
      "The ball falls to the one man you did not want it to fall to.",
      "Your keeper is on the ground. The ball is not.",
    ],
    options: [
      {
        ...option("stand-tall", "safe", "composure", "Stand tall and cover the near side", [
          "He goes for the far side. It comes back off the post.",
          "It hits you on the hip, and they have a corner.",
          "He sees no gap, waits, and loses it.",
          "He shoots, it hits you full on, and bounces all the way to halfway.",
        ]),
        stop: "stand",
      },
      {
        ...option("throw-yourself", "balanced", "strength", "Throw yourself in front of it", [
          "You throw yourself, he waits, and your keeper gets a knee to the shot.",
          "It hits your back and loops over. Corner.",
          "It hits you in the stomach. You cannot breathe, and it is the best feeling there is.",
          "You block it, get up, and block the next one as well.",
        ]),
        stop: "throw",
      },
      {
        ...option("take-it-early", "risky", "pace", "Go for the ball before he can shoot", [
          "You go, he moves it, and he shoots past the post with you on the floor.",
          "You are a step late, and his shot hits the outside of the post.",
          "You take it off his foot as he pulls it back.",
          "You take it off his foot, run with it, and your pass puts the striker in. He scores.",
        ]),
        stop: "nick",
      },
    ],
  },
  {
    id: "down-the-side",
    group: "DEF",
    kind: "build",
    title: "Space down the side",
    openings: [
      "You are high up the pitch with the ball, and nobody has come out to you yet.",
      "The winger takes his man inside with him, and leaves you the whole side.",
      "You get the ball back from the corner flag. The box is full, and they are looking at you.",
    ],
    open: "wing",
    positions: ["LB", "RB"],
    options: [
      option("wait-for-help", "safe", "composure", "Keep it, and wait for help", [
        "You wait too long, and two of them take it off you.",
        "You wait, it comes, and the ball goes all the way back.",
        "You keep it, play it inside, and everybody moves up ten yards.",
        "You draw three of them out to you, and leave them there with one pass.",
      ]),
      option("early-cross", "balanced", "vision", "Cross it early", [
        "It goes into the crowd, and takes somebody's pie with it.",
        "The keeper comes and takes it.",
        "You put it between the keeper and the defence, and somebody has to kick it behind.",
        "You put it on your striker's forehead, and it is headed in.",
      ]),
      option("have-a-go", "risky", "technique", "Cut inside and have a go", [
        "You cut inside, on to a foot that is not your friend.",
        "You hit it well. It goes just over.",
        "The keeper can only push it out, and your winger taps it in.",
        "You cut inside, hit it, and it goes in. You have no idea how to celebrate.",
      ]),
    ],
  },
];
