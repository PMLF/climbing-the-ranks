/** What is left lying about at the end of a week, before a scene that explains it. */

/** How it reaches the player. */
export const HINT_KINDS = ["call", "message", "note", "sight"] as const;
export type HintKind = (typeof HINT_KINDS)[number];

export interface Hint {
  kind: HintKind;
  /** May name the people of the scene, like any other text. */
  text: string;
}

const call = (text: string): Hint => ({ kind: "call", text });
const message = (text: string): Hint => ({ kind: "message", text });
/** Something on paper: a list, a letter, a card. */
const note = (text: string): Hint => ({ kind: "note", text });
/** Something seen or heard. */
const sight = (text: string): Hint => ({ kind: "sight", text });

/** By the scene that comes the week after. A hint must not give it away, or say anything untrue. */
export const HINTS: Readonly<Record<string, Hint>> = {
  "open-crossed-out": note(
    "The sheet for Saturday, on {coach}'s desk. There is a thin line through one name. It is yours.",
  ),
  "open-voicemail": call(
    "Missed call from {agent}, 23:40. A message of four minutes and eleven seconds.",
  ),
  "open-deleted-message": message(
    "{coach}: “He does not know yet. Keep it that way.” Six seconds later: “This message was deleted.”",
  ),
  "open-one-more-picture": note(
    "The club doctor wants one more picture of your foot. He did not say why.",
  ),
  "open-ticket": note(
    "Somebody has bought one ticket in your name, and paid in cash. It was not you.",
  ),
  "open-sunday-paper": message(
    "{journalist}: “We are printing something about you. You may want to see it first.”",
  ),
  "open-moved-peg": sight("When you leave, the kit man is standing at your peg with an empty box."),
  "open-the-vote": sight(
    "The squad voted on something while you were with the physio. Nobody will tell you on what.",
  ),

  "agent-window": message("{agent}: “Keep your phone on next week. Do not ask.”"),
  "agent-suspicion": note("The bonus was going to be in your account by Friday. It is not."),
  "parent-call": call("Missed call from {parent}. No message."),
  "viral-clip": message("Somebody filmed training this week. The video already has a name."),
  "boss-wants-him-gone": note(
    "A note on your peg: “My office, next week. Not a word to anybody. {coach}”",
  ),
  "phone-in": message("Eleven messages, all with the same link. You have not opened it."),
  "sibling-visit": message("{sibling}: “Are you at home next week? No reason.”"),
  "money-at-home": call("{parent2} rang twice, and hung up twice."),
  "buddy-asks": message("{buddy}: “I have to ask you something. Not in writing.”"),
  "boot-deal": message("{agent}: “What size are your feet?”"),
  "school-visit": note(
    "In your plan for next week, in somebody's handwriting: “Children, ten o'clock.”",
  ),
  "the-young-one": sight("There is a new peg in the dressing room. Nothing is hanging on it yet."),
  armband: note("A note from {coach}: “Five minutes next week. {captain} will be there too.”"),
  "friend-loan": message("{friend}: “Are you alone? Can I ring you?”"),
  "rival-secret": sight("{rival} left training without a word. His car is still in the car park."),
  "stranger-offer": note(
    "A card under your windscreen wiper. A first name and a number, nothing else.",
  ),
  "film-crew": sight("Two people have been measuring the physio room. They were not physios."),
  "baby-news": message("{partner}: “When are you home? I want to see your face when I tell you.”"),
  "cafe-idea": message("{buddy}: “Keep an evening free. And clear the kitchen table.”"),
  "kid-at-fence": sight(
    "There are small footprints along the training ground fence. Boots, and too big.",
  ),
  "new-role": sight(
    "{coach} has been drawing on napkins all through lunch. He looked at you twice.",
  ),
  "new-owner": sight("A car that nobody knows has been outside the offices since noon."),
  "two-camps": message(
    "The squad has a second group chat. You are not in it. Now you have heard of it.",
  ),
  "old-coach": note("An invitation from home. You know the handwriting, but not from where."),
  "wedding-guest": message(
    "{friend}: “What are you doing on your free weekend? Do not say sleeping.”",
  ),
  "agent-rival": message("From a number that you do not know: “Lunch? I am paying. I always pay.”"),
  "statistics-man": sight(
    "A man has sat in the stand all week with a laptop. He looks up when you have the ball.",
  ),
  "three-hundred": sight(
    "{captain} is counting something on his fingers. When you come in, he stops.",
  ),
  "renewal-lunch": message("{agent}: “Lunch next week. Wear something with a collar.”"),
  "renewal-coach": sight(
    "{coach} was upstairs with the director for two hours. He came down on his own.",
  ),
  "contract-talk": note(
    "The club has written to {agent} and to you. The subject is one word: “Contract”.",
  ),
  "loan-winter": note(
    "{coach}'s diary, open on his desk. Next week there is your name, and a question mark.",
  ),
  "loan-call-home": call("Two missed calls from {agent}. Both before breakfast."),
  "two-clients": sight(
    "That was {agent}'s car outside the ground. {agent:He} had not said a word about it.",
  ),
  "coach-cough": sight(
    "{coach} had to stop in the middle of a sentence today. It was dust, he says.",
  ),
  "sibling-trial": message("{sibling}: “I have news. Do not ring anybody. Do not ring me either.”"),
  "scandal-sponsor": call("Missed call from {agent}. And another. And another."),
  "grudge-showdown": note(
    "The groups for next week's running are up. Your name is at the top, in {captain}'s handwriting.",
  ),
  "rival-pact": sight("Somebody was waiting by your car. He left before you got there."),
  "friend-secret": message("{friend}: “Next week, before the others come. Do not write back.”"),
  "work-rumour": message(
    "An unknown number: “Good luck at your new club!” You do not have a new club.",
  ),
  "work-mascot": message(
    "{friend} has put your name down for something, and will not say for what.",
  ),
  "work-chess": sight("There is a chessboard in the canteen. Nobody knows whose it is."),
  "captains-barbecue": note("On the board: “My garden. Not optional. {captain}”"),
  "vet-offer-far": call("A missed call from a very long number. It is four in the morning there."),
  "vet-the-record": message(
    "{journalist}: “I have been in the archive all day. I need to talk to you about a number.”",
  ),
  "vet-the-heir": sight(
    "They are setting up a table for a signing. There is a scarf on it, and no name.",
  ),
  "vet-commentator": message("{journalist}: “How is your voice?”"),
  "book-offer": message("{agent}: “Do you still have your school reports?”"),
  "what-next": message("{agent}: “No contract this time. Only you, me and a pencil.”"),
  "the-plot": message("{parent}: “How do you feel about goats?”"),
  "under-nines": note(
    "The under-nines are looking for somebody. {coach} has read the notice twice.",
  ),
  "fake-ten-euros": message("A supporter: “Is this really your shirt? It cost ten euros.”"),
  "road-statue": note(
    "The club asks for your shoe size, a photograph from the side, and your silence.",
  ),
  "eve-museum": note("A form from the club: “What may be kept behind glass?”"),
};
