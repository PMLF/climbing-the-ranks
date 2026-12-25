import type { Role } from "./people";

/** What people say between weeks, by role and by what has just happened. */

export type Mood =
  "won" | "lost" | "drew" | "scored" | "benched" | "injured" | "tired" | "window" | "quiet";

export const CHATTER: Record<Role, Partial<Record<Mood, string[]>>> = {
  coach: {
    won: [
      "You kept your place when you wanted to run. That is why we won.",
      "Enjoy tonight. I have already started on the next one.",
      "We were better than the score. Do not tell the others, they will relax.",
      "Good result. Monday we start again from zero.",
      "I liked what I saw. Do not tell anyone.",
    ],
    lost: [
      "I have nothing clever to say. Be on time tomorrow.",
      "That was my mistake as much as yours. Do not quote me.",
      "I counted. Eleven times we gave the ball away in the middle. Eleven.",
      "We watch it back at nine. All of it.",
      "Nobody leaves this club feeling sorry for himself.",
    ],
    scored: [
      "You went to the near post. Finally somebody listens to me.",
      "Good. Now track back like that as well.",
      "A goal is nice. Your pressing was better.",
    ],
    benched: [
      "You were right to be angry. You were also right to keep it to yourself.",
      "The one who played was good. So train like it.",
      "You were close. Closer than you think.",
      "I pick the team on what I see on Tuesdays.",
    ],
    injured: [
      "The physio decides, not you, and not me either.",
      "I kept your place on the board. In pencil, but I kept it.",
      "Do not rush back. I need you in May, not on Saturday.",
    ],
    tired: [
      "Half a session for you today. It is not a present, it is a plan.",
      "You look heavy. Sleep is training too.",
    ],
    quiet: [
      "I watched you warm up. You are thinking about something else.",
      "The kit man says that you fold your things now. I am worried.",
      "Somebody left the lights on until ten. If it was you, good.",

      "Stay behind on Thursday if you want. Door is open.",
    ],
    drew: [
      "One point. Ask me in May if it was a good one.",
      "We stopped playing after an hour. I want to know why.",
    ],
  },
  captain: {
    won: [
      "You see how loud the bus is? Remember it in February.",
      "We nearly threw it away. I was the one shouting, in case you wondered.",
      "Songs on the bus. You are doing the first one.",
      "That is how we do it here.",
    ],
    lost: [
      "I have lost worse than that. I will tell you about it when you are older.",
      "Go home, eat something hot. We will talk on Monday.",
      "Heads up. We lose together, we fix it together.",
    ],
    scored: [
      "Goal means drinks. I do not make the rules. I do, actually.",
      "He runs, he scores, he forgets to thank the man who won the ball. That was me.",
    ],
    benched: [
      "You clapped when they scored. People saw that.",
      "I sat there for a year once. It passes if you make it pass.",
    ],
    injured: [
      "Bring cards. The physio room is boring without them.",
      "Come in anyway. Being around the lads helps.",
    ],
    drew: [
      "Their keeper had the match of his life. It happens.",
      "A point is a point. It will feel better in a week.",
    ],
    quiet: [
      "My knee says that it is going to rain on Saturday.",
      "Fines are due on Friday. You owe for the flip-flops.",
      "Talk to the new physio, will you? Nobody does.",
      "The showers are cold again. I have written a letter. Another one.",
      "You eating with us or hiding in your car again?",
      "Anyone giving you trouble, you come to me.",
    ],
    tired: ["You are allowed to say that your legs are gone. Say it before, not after."],
  },
  rival: {
    won: [
      "Well played. It hurt to write that.",
      "We won with you in it. I will have to think about that.",
      "Enjoy it. Next week the shirt is mine.",
    ],
    lost: [
      "I would like to say that it would have been different with me. I am not sure.",
      "Bad night to be you. Or me. Both of us.",
    ],
    scored: [
      "I would have used the other foot. But fine.",
      "All right. That was good. I am going to the gym.",
      "Nice finish. Do it twice and I might worry.",
    ],
    benched: [
      "I know that seat. The third one from the left is warmer.",
      "Warm bench? I kept it for you.",
    ],
    injured: [
      "Come back quickly. It is too easy like this.",
      "I am not glad you are hurt. Not completely.",
    ],
    quiet: [
      "He asked me how you were. I said fine. You owe me one.",
      "I got here at seven, and your car was already there. That is annoying.",
      "Do you ever get tired of this? I do not mean the running.",
      "You stayed late again. Trying to make me look bad?",
      "Funny thing, I used to be you.",
    ],
    tired: ["You are slower this week. I am only saying what I see."],
  },
  friend: {
    won: [
      "I lost my voice. I am typing this with my face.",
      "We won and I am still hungry. Are you hungry?",
      "Did you see my pass? Nobody saw my pass.",
    ],
    lost: [
      "My son asked why we were so bad. He is four.",
      "I am going for a drive. Do you want to sit in the car and say nothing?",
      "I have snacks and a terrible film. Come round.",
    ],
    scored: [
      "You ran straight past me when you scored. I had my arms out and everything.",
      "I am telling everyone I taught you that.",
    ],
    benched: [
      "We will be back in it. I have looked at the calendar.",
      "Sat next to me, at least. Best seat in the house.",
    ],
    tired: [
      "You fell asleep in the video session. I coughed so that nobody would hear.",
      "You look like a ghost. Go home.",
    ],
    injured: [
      "I am driving you on Thursday. It is not a question.",
      "I will bring your boots home. And your dignity.",
    ],
    quiet: [
      "Somebody has eaten my yoghurt. I am going to find out who.",
      "Do you know how to fix a tap? It is quite urgent.",
      "I have learned one song on the guitar. You are going to hear it.",
      "The new lad thinks that you are the physio. I did not correct him.",
      "Question: does cereal count as dinner?",
      "My mum says you are too thin. Come Sunday.",
    ],
    drew: ["Nil of anything is boring. Come over, I have made too much rice."],
  },
  journalist: {
    won: [
      "I gave you an eight. I had a nine and took it back.",
      "Can you ring me? Two questions, and neither of them is about your hair.",
      "Good night for the club. Any words for the readers?",
    ],
    lost: [
      "I have three hundred words and none of them are nice. Yours is the shortest paragraph.",
      "Tough one. I will be kind. Mostly.",
    ],
    scored: [
      "The photographer got it. You look as if you were falling off a chair, but he got it.",
      "Your name is in my first paragraph tomorrow.",
    ],
    window: [
      "Somebody saw you at an airport. Were you at an airport?",
      "I hear things about you. Anything you want to deny?",
    ],
    quiet: [
      "I am writing about people who carry the team without anybody noticing. Who should I talk to?",
      "My editor wants a quiz. What did you want to be when you were six?",
      "I found a photo of your first match. Nobody told you about that haircut?",
      "Slow news week. Do something interesting.",
    ],
    drew: ["I have written “a fair result”. I am not proud of it."],
    benched: ["I asked why you did not play. He said “next question”."],
    injured: ["How long is it really? Off the record."],
  },
  agent: {
    scored: [
      "Goals are the only thing they all understand. More of those, please.",
      "My phone moved today. Keep it moving.",
    ],
    benched: [
      "Bench is not a word I like. I will ask him, politely.",
      "Say the word and I find you minutes somewhere else.",
    ],
    injured: [
      "The insurance people need your signature. Three times, as always.",
      "Get fit. Injured players are hard to sell.",
    ],
    window: [
      "Phones are quiet. That is not always bad. It is a bit bad.",
      "If a man called Rui rings you, you do not know anything.",
      "Window is open. I am listening to offers on your behalf.",
    ],
    quiet: [
      "Sign the thing I sent you. No, read it first. Then sign it.",
      "You have not been on holiday for two years. I checked, for tax reasons.",
      "A watch company. Do you wear a watch? Could you?",
      "Do not sign anything you have not shown me.",
      "A boot company asked about you. Small one. It is a start.",
    ],
    won: ["Good win. I sent the clip to two people. Do not ask who."],
    lost: ["Do not talk to anybody today. I will talk, and I will say nothing."],
  },
  parent: {
    won: [
      "We heard it on the car radio and drove round the block until it was over.",
      "I screamed so loud the neighbours knocked.",
    ],
    lost: [
      "Your room is as you left it. I am only saying.",
      "You are still my favourite player, you know.",
    ],
    scored: [
      "I rang everyone. Some of them had seen it. I told them anyway.",
      "I have watched it forty times. Forty-one.",
    ],
    benched: [
      "You were sitting very straight. I was proud of that.",
      "They will see it. Be patient, love.",
    ],
    injured: [
      "There is soup in the post. Do not ask how. There is soup in the post.",
      "Ice it. And call me properly, not a message.",
    ],
    tired: [
      "You used to fall asleep in the bath. Do not have a bath.",
      "You sound exhausted. Are you sleeping?",
    ],
    quiet: [
      "The dog next door has had puppies. That is all the news.",
      "I washed your old school shirt. It would not go round your arm.",
      "Do you still like the biscuits with the hole in them? I bought eight packets.",
      "Somebody asked for your autograph at the dentist's. I signed it.",
      "The house is very quiet without your boots in the hall.",
    ],
    drew: ["Is a draw good? The neighbour says that it is good."],
  },
  parent2: {
    won: ["I had the sound off and shouted anyway.", "I did not cry. I had something in my eye."],
    lost: [
      "I turned it off with ten minutes to go. For my heart, not for you.",
      "There is always next week. Eat something.",
    ],
    scored: [
      "I dropped a plate. It was a good plate. It was worth it.",
      "I told the whole street. Some of them even asked.",
    ],
    benched: [
      "They showed you twice. You were chewing something.",
      "Want me to speak to the manager? I am joking. Mostly.",
    ],
    quiet: [
      "I have learned how to send photos. Here is my thumb.",
      "The gutter is fixed. I did it myself. Do not tell anyone about the ladder.",
      "I found your first boots. They fit in my hand.",
      "Your mail is piling up here.",
      "Do you need money? Do not be proud.",
    ],
    injured: ["Do what the doctor says, for once in your life."],
    tired: ["You had bags under your eyes on television. I am allowed to say that."],
  },
  sibling: {
    won: [
      "I had money on a draw. Thank you for nothing.",
      "Fine, that was decent. Do not get used to me saying it.",
    ],
    lost: [
      "Do you want to talk about it, or do you want to hear about my day? It was worse.",
      "I could have done better in my socks.",
    ],
    scored: [
      "I have changed your name in my phone to “that one from the goal”.",
      "I am charging my friends for your autograph.",
    ],
    injured: ["Does this mean you are coming home? I have your room now."],
    quiet: [
      "Did you take my grey jumper? In about the year you left home?",
      "I have a job interview. Tell me something useful that is not about football.",
      "They talk about you the whole of dinner. Come home and do something disappointing.",
      "I broke your old trophy. Hypothetically.",
      "Can you get me two tickets? Make it three.",
    ],
    drew: ["Watched it all. I want my evening back."],
    benched: ["The camera found you every time. You looked as if you were at the dentist's."],
    tired: ["You sound like Dad after Christmas."],
  },
  partner: {
    won: [
      "I could hear the stadium from the balcony. I knew before you did.",
      "You won? Good. You are cooking, then.",
    ],
    lost: [
      "There is food in the oven. You do not have to talk.",
      "Come home. No football talk tonight.",
    ],
    scored: [
      "You looked up at my seat. I was buying chips. I am so sorry.",
      "My mum rang to tell me. She does not even like football.",
    ],
    benched: [
      "I hate that jacket. You always wear it when you do not play.",
      "Their loss. I would put you in.",
    ],
    injured: [
      "If you go up those stairs once more, I am hiding the crutches.",
      "Sit down. No, properly. I will get the ice.",
    ],
    tired: [
      "I moved your alarm. I am telling you now so that you can only be a little angry.",
      "You fell asleep mid-sentence yesterday.",
    ],
    quiet: [
      "We have been asked to dinner on Thursday. By normal people. They do not know the rules of offside.",
      "The plant you never water has a flower. It is doing this without you.",
      "I read the whole paper today and you were not in it. It was lovely.",
      "When is your day off? I want you for all of it.",
      "I told you about my day. Twice. Were you listening?",
    ],
    drew: ["So is that a good mood or a bad mood? I need to know before I come in."],
  },
  buddy: {
    won: [
      "I told the man at work that I taught you that. He has asked for proof.",
      "Whole pub cheered. All three of us.",
    ],
    lost: [
      "You were fine. I was watching with one eye, but you were fine.",
      "Rubbish ref. I did not see it, but rubbish ref.",
    ],
    scored: [
      "I ran into the street. It was raining. I had no shoes on.",
      "That was the school-yard move! I saw it!",
    ],
    benched: ["Bench? Tell your coach I will have words."],
    quiet: [
      "They are closing the arcade. I thought you should hear it from me.",
      "I have passed my test. The third time, but I have passed it.",
      "Somebody has painted the wall behind the school. Our names are gone. I am going back with a pen.",
      "Remember me when you are famous. Actually, remember me now.",
      "I am coming up one weekend. Hide the good food.",
    ],
    drew: ["Ninety minutes, and I could have been fixing my bike."],
    injured: [
      "Remember when you fell off the garage? You played the next day. Do not play the next day.",
    ],
  },
  // They speak to the player in their own scenes, not between weeks.
  selector: {},
  skipper: {},
};

/** Where the player is in a career, for things only said to someone new or someone old. */
export type Stage = "new" | "young" | "veteran";

export const STAGE_LINES: Record<Stage, Partial<Record<Role, string[]>>> = {
  new: {
    coach: [
      "How are you settling in? Be honest.",
      "Learn the names of the people who wash your kit.",
    ],
    captain: [
      "Your peg is the one by the radiator. You are welcome.",
      "Three rules here. Be on time, and I have forgotten the other two.",
    ],
    friend: [
      "There is only one good café in this town. I am showing you once.",
      "Which street did you end up in? Not that one, I hope.",
    ],
    parent: ["Have you found a doctor there? And a baker?"],
    parent2: ["Send me the address again. I have a box for you."],
    partner: ["We still have eleven boxes in the hall. I have started to like them."],
    buddy: ["I looked your new town up. It has a museum of spoons. When are we going?"],
  },
  young: {
    coach: ["You do everything in a hurry. Slow down when the ball comes."],
    captain: ["I have boots older than you."],
    parent: ["Are you wearing a coat? Send a photo of the coat."],
    parent2: ["When you were small you slept with the ball. I am only mentioning it."],
    sibling: ["They have put your school photo on the internet. The one with the teeth."],
    buddy: ["Half our class is asking for your number. I say that you have changed it."],
  },
  veteran: {
    coach: [
      "The young ones watch what you eat. I thought that you should know.",
      "Do you want to take the warm-up on Friday? They listen to you.",
    ],
    captain: [
      "We are the only two who remember the old stand.",
      "How are your knees? Do not lie, I can hear them.",
    ],
    friend: ["One of the lads asked if I had played against his father. I had."],
    rival: ["I am going to miss this when one of us stops. You first."],
    agent: ["Have you thought about afterwards? I am not saying anything. I am asking."],
    parent: ["I kept every ticket. There is a drawer that does not close any more."],
    sibling: ["You have a grey hair. It was on television. In high definition."],
    partner: ["You make a noise now when you sit down. I find it quite sweet."],
    buddy: ["My daughter does not believe that you and I are the same age."],
    journalist: [
      "I read my first piece about you again. I was wrong about almost everything in it.",
    ],
  },
};
