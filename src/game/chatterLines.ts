import type { Role } from "./people";

/** What people say between weeks, by role and by what has just happened. */

export type Mood =
  "won" | "lost" | "drew" | "scored" | "benched" | "injured" | "tired" | "window" | "quiet";

export const CHATTER: Record<Role, Partial<Record<Mood, string[]>>> = {
  // He is never at the same club, and what he has to say comes in scenes.
  peer: {},
  coach: {
    won: [
      "The video tomorrow is short. You have earned short.",
      "You did the boring things well. I have a long memory for boring things.",
      "I shouted at you for ninety minutes. Take it as interest.",
      "You kept your place when you wanted to run. That is why we won.",
      "Enjoy tonight. I have already started on the next one.",
      "We were better than the score. Do not tell the others, they will relax.",
      "Good result. Monday we start again from zero.",
      "I liked what I saw. Do not tell anyone.",
    ],
    lost: [
      "Do not read anything tonight. I have read it for you.",
      "We were second to everything. Even to the bus.",
      "I have changed my mind about Monday. Monday is running.",
      "I have nothing clever to say. Be on time tomorrow.",
      "That was my mistake as much as yours. Do not quote me.",
      "I counted. Eleven times we gave the ball away in the middle. Eleven.",
      "We watch it back at nine. All of it.",
      "Nobody leaves this club feeling sorry for himself.",
    ],
    scored: [
      "I had just told my assistant to take you off. Do not tell anyone.",
      "The run before it was better than the goal. I will show you.",
      "You went to the near post. Finally somebody listens to me.",
      "Good. Now track back like that as well.",
      "A goal is nice. Your pressing was better.",
    ],
    benched: [
      "If you have a question, ask it now, not in the newspaper.",
      "You warmed up as if you meant it. I see that sort of thing.",
      "You were right to be angry. You were also right to keep it to yourself.",
      "The one who played was good. So train like it.",
      "You were close. Closer than you think.",
      "I pick the team on what I see on Tuesdays.",
    ],
    injured: [
      "Come to the meetings. Your ears are not injured.",
      "I do not need a hero. I need a player with two legs.",
      "The doctor and I have had words about you. The doctor won.",
      "The physio decides, not you, and not me either.",
      "I kept your place on the board. In pencil, but I kept it.",
      "Do not rush back. I need you in May, not on Saturday.",
    ],
    tired: [
      "Tomorrow you come in at eleven. If I see you at nine, I send you home.",
      "Your numbers are down. I do not care about numbers, but these are yours.",
      "Half a session for you today. It is not a present, it is a plan.",
      "You look heavy. Sleep is training too.",
    ],
    quiet: [
      "The under-tens are short of a referee on Saturday morning. I said you would think about it.",
      "I drew something on a napkin for you. Then I had lunch on it.",
      "You were the last one out of the gym. Switch off the fan next time.",
      "Learn one more position this year. I am not saying why.",
      "A coach I know asked me about you. I said that you were impossible. It keeps them away.",
      "I watched you warm up. You are thinking about something else.",
      "The kit man says that you fold your things now. I am worried.",
      "Somebody left the lights on until ten. If it was you, good.",

      "Stay behind on Thursday if you want. Door is open.",
    ],
    drew: [
      "Nobody lost his head. I will take that from today.",
      "We had it, and we gave it back. That is a draw.",
      "One point. Ask me in May if it was a good one.",
      "We stopped playing after an hour. I want to know why.",
    ],
  },
  captain: {
    won: [
      "The kit man is singing. In twenty years I have seen that three times.",
      "Nobody goes home before he has thanked the ones at the back who came on the train.",
      "You see how loud the bus is? Remember it in February.",
      "We nearly threw it away. I was the one shouting, in case you wondered.",
      "Songs on the bus. You are doing the first one.",
      "That is how we do it here.",
    ],
    lost: [
      "I am not angry. Tomorrow I might be.",
      "Pick up your towel. We lost, but we are not animals.",
      "I have lost worse than that. I will tell you about it when you are older.",
      "Go home, eat something hot. We will talk on Monday.",
      "Heads up. We lose together, we fix it together.",
    ],
    scored: [
      "I had the best view of it. I was on the ground.",
      "Goal means drinks. I do not make the rules. I do, actually.",
      "He runs, he scores, he forgets to thank the man who won the ball. That was me.",
    ],
    benched: [
      "You sulk with your shoulders. I can see it from the pitch.",
      "Carry the balls out with the kids tomorrow. The old man notices.",
      "You clapped when they scored. People saw that.",
      "I sat there for a year once. It passes if you make it pass.",
    ],
    injured: [
      "Your peg is still yours. I had to say it to somebody, so now I am saying it to you.",
      "Bring cards. The physio room is boring without them.",
      "Come in anyway. Being around the lads helps.",
    ],
    drew: [
      "Nobody will write a song about that one.",
      "Their keeper had the match of his life. It happens.",
      "A point is a point. It will feel better in a week.",
    ],
    quiet: [
      "Somebody keeps parking across two places. If it is you, I would rather not know.",
      "We are collecting for the cook's wedding. Not coins.",
      "The young lads are scared of you. I told them that they should be.",
      "I have been here so long that the coffee machine has my name on it.",
      "New rule: no telephones at lunch. I give it until Wednesday.",
      "Your turn to choose the music. Think about it. People have been sold for less.",
      "My knee says that it is going to rain on Saturday.",
      "Fines are due on Friday. You owe for the flip-flops.",
      "Talk to the new physio, will you? Nobody does.",
      "The showers are cold again. I have written a letter. Another one.",
      "You eating with us or hiding in your car again?",
      "Anyone giving you trouble, you come to me.",
    ],
    tired: [
      "Get off your feet. I mean it. On the floor, legs up the wall.",
      "You are allowed to say that your legs are gone. Say it before, not after.",
    ],
  },
  rival: {
    won: [
      "I clapped. Check the pictures.",
      "Well played. It hurt to write that.",
      "We won with you in it. I will have to think about that.",
      "Enjoy it. Next week the shirt is mine.",
    ],
    lost: [
      "I had my jacket off and everything. He never looked round.",
      "I would like to say that it would have been different with me. I am not sure.",
      "Bad night to be you. Or me. Both of us.",
    ],
    scored: [
      "My mother rang to say that you scored. My own mother.",
      "I would have used the other foot. But fine.",
      "All right. That was good. I am going to the gym.",
      "Nice finish. Do it twice and I might worry.",
    ],
    benched: [
      "We could play cards, you and I. We have the time.",
      "I know that seat. The third one from the left is warmer.",
      "Warm bench? I kept it for you.",
    ],
    injured: [
      "They put your picture up in the physio room. It is next to the anatomy one.",
      "I tried your place in the car park. It is no better than mine.",
      "Come back quickly. It is too easy like this.",
      "I am not glad you are hurt. Not completely.",
    ],
    quiet: [
      "We have the same boots now. One of us has to change.",
      "I timed us both on the hill. I am not going to tell you.",
      "Somebody asked me for your autograph. I signed it badly.",
      "You hum when you stretch. Did nobody ever tell you?",
      "He asked me how you were. I said fine. You owe me one.",
      "I got here at seven, and your car was already there. That is annoying.",
      "Do you ever get tired of this? I do not mean the running.",
      "You stayed late again. Trying to make me look bad?",
      "Funny thing, I used to be you.",
    ],
    tired: [
      "You are breathing like my uncle. He is a baker.",
      "You are slower this week. I am only saying what I see.",
    ],
    drew: ["Neither good nor bad. Like the two of us."],
  },
  friend: {
    won: [
      "The taxi driver let me off half the fare. Winning is wonderful.",
      "I still have grass in my ear. How is there grass in my ear?",
      "I lost my voice. I am typing this with my face.",
      "We won and I am still hungry. Are you hungry?",
      "Did you see my pass? Nobody saw my pass.",
    ],
    lost: [
      "I have looked at the table upside down. It does not help.",
      "We do not speak of it. Do you want half of this sandwich?",
      "My son asked why we were so bad. He is four.",
      "I am going for a drive. Do you want to sit in the car and say nothing?",
      "I have snacks and a terrible film. Come round.",
    ],
    scored: [
      "Somebody has already made it into a mug. I bought two.",
      "You ran straight past me when you scored. I had my arms out and everything.",
      "I am telling everyone I taught you that.",
    ],
    benched: [
      "We are very good at the warm-up, you and I. Best in the league.",
      "We will be back in it. I have looked at the calendar.",
      "Sat next to me, at least. Best seat in the house.",
    ],
    tired: [
      "Give me your car keys. I am serious.",
      "You fell asleep in the video session. I coughed so that nobody would hear.",
      "You look like a ghost. Go home.",
    ],
    injured: [
      "I have put your water bottle on the bench. It looked lonely otherwise.",
      "The physio says that you cheat at cards.",
      "I am driving you on Thursday. It is not a question.",
      "I will bring your boots home. And your dignity.",
    ],
    quiet: [
      "I have agreed to run a marathon after I retire. Tell me that is a mistake.",
      "There is a cat living behind the goal on pitch three. We have called it Var.",
      "I am growing a moustache. You are not to say anything.",
      "Somebody has put salt in the sugar. The whole club suspects you.",
      "I have found the best soup in this town. It is in a petrol station.",
      "My daughter drew the team. You are the one with the enormous hands.",
      "Somebody has eaten my yoghurt. I am going to find out who.",
      "Do you know how to fix a tap? It is quite urgent.",
      "I have learned one song on the guitar. You are going to hear it.",
      "The new lad thinks that you are the physio. I did not correct him.",
      "Question: does cereal count as dinner?",
      "My mum says you are too thin. Come Sunday.",
    ],
    drew: [
      "I told my wife we won. Please back me up.",
      "Nil of anything is boring. Come over, I have made too much rice.",
    ],
  },
  journalist: {
    won: [
      "You were good, and I have written that you were good. Do not get used to it.",
      "I gave you an eight. I had a nine and took it back.",
      "Can you ring me? Two questions, and neither of them is about your hair.",
      "Good night for the club. Any words for the readers?",
    ],
    lost: [
      "Do you want to say something, or shall I write that you walked past?",
      "I have three hundred words and none of them are nice. Yours is the shortest paragraph.",
      "Tough one. I will be kind. Mostly.",
    ],
    scored: [
      "What went through your head? I have to ask. They make me ask.",
      "The photographer got it. You look as if you were falling off a chair, but he got it.",
      "Your name is in my first paragraph tomorrow.",
    ],
    window: [
      "My phone is on tonight. Just so that you know that it is on.",
      "There is a list going round. You are on it, between two players who have already said no.",
      "Somebody saw you at an airport. Were you at an airport?",
      "I hear things about you. Anything you want to deny?",
    ],
    quiet: [
      "Somebody has written a letter about your socks. We are printing it.",
      "I have to choose a team of the month. There are four of you for two places.",
      "You said “obviously” eleven times on Saturday. I have it on tape.",
      "The paper wants your favourite recipe. A real one, please.",
      "I am writing about people who carry the team without anybody noticing. Who should I talk to?",
      "My editor wants a quiz. What did you want to be when you were six?",
      "I found a photo of your first match. Nobody told you about that haircut?",
      "Slow news week. Do something interesting.",
    ],
    drew: [
      "Nothing happened, and I have to fill a page with it.",
      "I have written “a fair result”. I am not proud of it.",
    ],
    benched: [
      "I have a chart with your minutes on it. It is going the wrong way.",
      "I asked why you did not play. He said “next question”.",
    ],
    injured: [
      "I have written “a few weeks”. Tell me if that is wrong. Or right.",
      "How long is it really? Off the record.",
    ],
    tired: ["Off the record: you look finished. On the record: you look focused."],
  },
  agent: {
    scored: [
      "A man who never rings me back has rung me back.",
      "Goals are the only thing they all understand. More of those, please.",
      "My phone moved today. Keep it moving.",
    ],
    benched: [
      "Do not say anything. Look hurt. Leave the rest to me.",
      "Bench is not a word I like. I will ask him, politely.",
      "Say the word and I find you minutes somewhere else.",
    ],
    injured: [
      "I have told everybody that it is nothing. Is it nothing?",
      "The insurance people need your signature. Three times, as always.",
      "Get fit. Injured players are hard to sell.",
    ],
    window: [
      "I have three phones on the table. One of them is only for you. It is the small one.",
      "Nobody is leaving, nobody is coming, and I have not slept.",
      "Phones are quiet. That is not always bad. It is a bit bad.",
      "If a man called Rui rings you, you do not know anything.",
      "Window is open. I am listening to offers on your behalf.",
    ],
    quiet: [
      "Somebody wants to name a sandwich after you. There is no money in it, but there is the sandwich.",
      "Do not buy a boat. I am saying it to all of you this week.",
      "You are on the cover of a video game. In Belgium. On the back cover.",
      "Your accountant and I had dinner. We agree on nothing but you.",
      "Sign the thing I sent you. No, read it first. Then sign it.",
      "You have not been on holiday for two years. I checked, for tax reasons.",
      "A watch company. Do you wear a watch? Could you?",
      "Do not sign anything you have not shown me.",
      "A boot company asked about you. Small one. It is a start.",
    ],
    won: [
      "I am sitting next to somebody important, and I am telling him that I knew.",
      "Good win. I sent the clip to two people. Do not ask who.",
    ],
    lost: [
      "Results come and go. Contracts have dates in them.",
      "Do not talk to anybody today. I will talk, and I will say nothing.",
    ],
    drew: ["For the purposes of your next contract, that was a win."],
    tired: ["Your sponsor wants a photograph. I have told them after you have slept."],
  },
  parent: {
    won: [
      "We opened the good bottle. It was not very good, but we opened it.",
      "We heard it on the car radio and drove round the block until it was over.",
      "I screamed so loud the neighbours knocked.",
    ],
    lost: [
      "Do not read what they write. I did, and I have written back.",
      "Nobody at the baker's said a word to me. That was kind of them.",
      "Your room is as you left it. I am only saying.",
      "You are still my favourite player, you know.",
    ],
    scored: [
      "I missed it. I was putting the kettle on. I am never putting it on again.",
      "The neighbour came round to tell me what I had just seen.",
      "I rang everyone. Some of them had seen it. I told them anyway.",
      "I have watched it forty times. Forty-one.",
    ],
    benched: [
      "You kept your jacket zipped right up. That is good. It was windy.",
      "You were sitting very straight. I was proud of that.",
      "They will see it. Be patient, love.",
    ],
    injured: [
      "Your grandmother had the same thing. She rubbed it with onions.",
      "I can be there in four hours. I have already packed. I am only asking.",
      "There is soup in the post. Do not ask how. There is soup in the post.",
      "Ice it. And call me properly, not a message.",
    ],
    tired: [
      "Go to bed. It does not matter what time it is. Go to bed.",
      "You used to fall asleep in the bath. Do not have a bath.",
      "You sound exhausted. Are you sleeping?",
    ],
    quiet: [
      "I found your school reports. “Talks. Looks out of the window at the pitch.”",
      "We have painted your room. It is still your room. It is only yellow now.",
      "Your cousin is getting married on a Saturday. I told her about Saturdays.",
      "I have cut out all the articles. The good ones are in the album. The others are under the cat.",
      "The man who used to let you in without a ticket has asked after you.",
      "The dog next door has had puppies. That is all the news.",
      "I washed your old school shirt. It would not go round your arm.",
      "Do you still like the biscuits with the hole in them? I bought eight packets.",
      "Somebody asked for your autograph at the dentist's. I signed it.",
      "The house is very quiet without your boots in the hall.",
    ],
    drew: [
      "Nobody was cross with anybody at the end. I thought that was nice.",
      "Is a draw good? The neighbour says that it is good.",
    ],
  },
  parent2: {
    won: [
      "I have rung everybody who said that you were too small.",
      "I had the sound off and shouted anyway.",
      "I did not cry. I had something in my eye.",
    ],
    lost: [
      "The others were good too. You are allowed to say that the others were good.",
      "I turned it off with ten minutes to go. For my heart, not for you.",
      "There is always next week. Eat something.",
    ],
    scored: [
      "I jumped, and the chair did not survive. You owe me a chair.",
      "I dropped a plate. It was a good plate. It was worth it.",
      "I told the whole street. Some of them even asked.",
    ],
    benched: [
      "I have been counting the minutes. There were none, so it was quick.",
      "They showed you twice. You were chewing something.",
      "Want me to speak to the manager? I am joking. Mostly.",
    ],
    quiet: [
      "I have a recipe for you. Step one is to buy a proper pan.",
      "I walked past your old school. The goal has a net now. Now they get a net.",
      "There is a jacket of yours here. It fits me. I am only telling you.",
      "I have learned what a clean sheet is. All these years I thought it was the washing.",
      "The car makes a noise. It is the same noise as last year, but louder.",
      "I have learned how to send photos. Here is my thumb.",
      "The gutter is fixed. I did it myself. Do not tell anyone about the ladder.",
      "I found your first boots. They fit in my hand.",
      "Your mail is piling up here.",
      "Do you need money? Do not be proud.",
    ],
    injured: [
      "Is somebody cooking for you? Is it food, or is it the sort of thing you call food?",
      "Do what the doctor says, for once in your life.",
    ],
    tired: [
      "Ring me when you wake up. Not before.",
      "You had bags under your eyes on television. I am allowed to say that.",
    ],
    drew: ["I fell asleep. You must not take that personally."],
  },
  sibling: {
    won: [
      "People are being nice to me at work. Keep doing it.",
      "I had money on a draw. Thank you for nothing.",
      "Fine, that was decent. Do not get used to me saying it.",
    ],
    lost: [
      "I told them that we are not related.",
      "Do you want to talk about it, or do you want to hear about my day? It was worse.",
      "I could have done better in my socks.",
    ],
    scored: [
      "I did your celebration in the kitchen. I have broken a lamp.",
      "I have changed your name in my phone to “that one from the goal”.",
      "I am charging my friends for your autograph.",
    ],
    injured: [
      "I have made you a list of films. They are all about people with worse legs.",
      "Does this mean you are coming home? I have your room now.",
    ],
    quiet: [
      "We are choosing a present for our parents. I choose, you pay. As always.",
      "Somebody asked me out, and it turned out that they wanted a shirt.",
      "I am learning to drive a tractor. It is a long story.",
      "I still say that it was in. Garage door, summer, you know which one.",
      "I found your diary from when you were nine. It says “football” on every page.",
      "Did you take my grey jumper? In about the year you left home?",
      "I have a job interview. Tell me something useful that is not about football.",
      "They talk about you the whole of dinner. Come home and do something disappointing.",
      "I broke your old trophy. Hypothetically.",
      "Can you get me two tickets? Make it three.",
    ],
    drew: [
      "What is the point of a game where nobody wins? I am really asking.",
      "Watched it all. I want my evening back.",
    ],
    benched: [
      "You waved at me. Players do not wave. Were you bored?",
      "The camera found you every time. You looked as if you were at the dentist's.",
    ],
    tired: [
      "You answered my message with a photo of a ceiling.",
      "You sound like Dad after Christmas.",
    ],
  },
  partner: {
    won: [
      "The people in the row behind have adopted me. They have given me a scarf.",
      "I could hear the stadium from the balcony. I knew before you did.",
      "You won? Good. You are cooking, then.",
    ],
    lost: [
      "I have hidden the newspaper and the remote control. Do not look for them.",
      "There is food in the oven. You do not have to talk.",
      "Come home. No football talk tonight.",
    ],
    scored: [
      "I screamed, and I was in a library. I am no longer allowed in the library.",
      "You looked up at my seat. I was buying chips. I am so sorry.",
      "My mum rang to tell me. She does not even like football.",
    ],
    benched: [
      "I had my hair done to watch you put on a bib.",
      "I hate that jacket. You always wear it when you do not play.",
      "Their loss. I would put you in.",
    ],
    injured: [
      "You are a terrible patient. I have asked for a replacement.",
      "If you go up those stairs once more, I am hiding the crutches.",
      "Sit down. No, properly. I will get the ice.",
    ],
    tired: [
      "You put your keys in the fridge. Come to bed.",
      "I moved your alarm. I am telling you now so that you can only be a little angry.",
      "You fell asleep mid-sentence yesterday.",
    ],
    quiet: [
      "I am going away for the weekend with my sister. There is a list on the door. It is a long list.",
      "I have bought a chair. It is not comfortable, but look at it.",
      "The neighbours think that you are a pilot. I have not corrected them.",
      "I got the job. I wanted you to be the first to know. You are the third, but you were training.",
      "Let us go and see the sea on your day off. Any sea.",
      "We have been asked to dinner on Thursday. By normal people. They do not know the rules of offside.",
      "The plant you never water has a flower. It is doing this without you.",
      "I read the whole paper today and you were not in it. It was lovely.",
      "When is your day off? I want you for all of it.",
      "I told you about my day. Twice. Were you listening?",
    ],
    drew: [
      "Good. Then you are half in a mood, and I can still ask you about the curtains.",
      "So is that a good mood or a bad mood? I need to know before I come in.",
    ],
  },
  buddy: {
    won: [
      "I had to stand on one leg for the whole second half. It worked, so now I have to do it every week.",
      "I told the man at work that I taught you that. He has asked for proof.",
      "Whole pub cheered. All three of us.",
    ],
    lost: [
      "Do you want me to say something clever, or do you want to hear about my boiler?",
      "You were fine. I was watching with one eye, but you were fine.",
      "Rubbish ref. I did not see it, but rubbish ref.",
    ],
    scored: [
      "There is a dog in our street that is named after you now. Since about four o'clock.",
      "I ran into the street. It was raining. I had no shoes on.",
      "That was the school-yard move! I saw it!",
    ],
    benched: [
      "I came four hundred kilometres to watch you sit. You sat very well.",
      "Bench? Tell your coach I will have words.",
    ],
    quiet: [
      "We still play on Thursdays. We are one short. We have been one short since you left.",
      "I am going to be a father. I am telling you before my boss.",
      "The shop on the corner has closed. The one where you owed them for a lemonade.",
      "I told a girl that I know you. She said “who?”. I thought you would enjoy that.",
      "I am moving house. Two hundred metres. I need a van and a friend.",
      "They are closing the arcade. I thought you should hear it from me.",
      "I have passed my test. The third time, but I have passed it.",
      "Somebody has painted the wall behind the school. Our names are gone. I am going back with a pen.",
      "Remember me when you are famous. Actually, remember me now.",
      "I am coming up one weekend. Hide the good food.",
    ],
    drew: [
      "We were going to have a party. We had half a party.",
      "Ninety minutes, and I could have been fixing my bike.",
    ],
    injured: [
      "I am sending you my old console. The left button sticks. Like you.",
      "Remember when you fell off the garage? You played the next day. Do not play the next day.",
    ],
    tired: ["You did not laugh at my joke. That is how I know."],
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
      "The dog at the gate bites, but only on the first day.",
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
    rival: ["So you are the new one. I had hoped you would be shorter."],
    agent: ["First weeks count double. Smile at everybody, sign nothing."],
    sibling: ["I looked it up on the map. Did you know that it is next to nothing at all?"],
    journalist: ["Welcome. I am the one who will be standing by the car park. Every week."],
  },
  young: {
    coach: [
      "At your age I also knew everything. It passed.",
      "Carry the cones. Everybody here has carried the cones.",
      "You do everything in a hurry. Slow down when the ball comes.",
    ],
    captain: ["Ask me anything. Ask me now, before I get grumpy.", "I have boots older than you."],
    parent: [
      "Your teacher asks whether you have finished that essay. It has been two years.",
      "Are you wearing a coat? Send a photo of the coat.",
    ],
    parent2: ["When you were small you slept with the ball. I am only mentioning it."],
    sibling: ["They have put your school photo on the internet. The one with the teeth."],
    buddy: [
      "We are all doing exams, and you are on television. How is that fair?",
      "Half our class is asking for your number. I say that you have changed it.",
    ],
    agent: ["You will hear that you are the next somebody. Be the first you. It pays better."],
    friend: ["They made me sing on a chair when I was new. You got off lightly."],
    rival: ["You are quick. So was I, for about a week."],
    journalist: ["How do you spell your name? I want to get it right from the start."],
  },
  veteran: {
    coach: [
      "I used to tell my old team to watch out for you. Now I pick you.",
      "You do not have to win the running. You have to win the thinking.",
      "The young ones watch what you eat. I thought that you should know.",
      "Do you want to take the warm-up on Friday? They listen to you.",
    ],
    captain: [
      "One of the kids called us “sir” today. Both of us.",
      "We have been to more leaving parties than anybody in this building.",
      "We are the only two who remember the old stand.",
      "How are your knees? Do not lie, I can hear them.",
    ],
    friend: [
      "Do you remember when ice baths were a punishment?",
      "I counted. Between us we have been to four hundred hotels, and slept in none of them.",
      "One of the lads asked if I had played against his father. I had.",
    ],
    rival: [
      "I found my first team photo. I look like a boy who has lost his mother in a shop.",
      "The new one is faster than both of us together. I told him so. Then I told him the rest.",
      "I am going to miss this when one of us stops. You first.",
    ],
    agent: [
      "They always ask how old you are. I always tell them how much you play.",
      "I have started a folder. It says “later” on it. There is no hurry.",
      "Have you thought about afterwards? I am not saying anything. I am asking.",
    ],
    parent: [
      "I still get nervous. You would think that it would stop.",
      "Somebody at the market said that they grew up watching you. They had a beard.",
      "I kept every ticket. There is a drawer that does not close any more.",
    ],
    sibling: [
      "My son has a sticker of you. He swapped it for two others. I thought you should know.",
      "You have a grey hair. It was on television. In high definition.",
    ],
    partner: [
      "You will be at home every Saturday one day. I am making plans. Be afraid.",
      "I found a photo of us from the beginning. Who let you wear that?",
      "You make a noise now when you sit down. I find it quite sweet.",
    ],
    buddy: [
      "The lads are asking when you are coming to play on Thursdays. No hurry. Next year?",
      "I have a bad back from carrying shopping. You have a bad back from football. It is the same back.",
      "My daughter does not believe that you and I are the same age.",
    ],
    journalist: [
      "I have to write a piece called “the last of them”. Do you want to be in it or to be offended by it?",
      "There is a young one at the paper who asked me who you were. I sent out for coffee and told it from the beginning.",
      "I read my first piece about you again. I was wrong about almost everything in it.",
    ],
    parent2: [
      "You looked for us in the stand at the end. You have done that since you were six.",
      "I have your first wage slip in a frame. It would not pay for the frame.",
    ],
  },
};
