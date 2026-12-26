import { rollCheck, REWARDS, type Risk, type Roll } from "../dice";
import type { Effect } from "../events";
import { addJournal, pushFeed } from "../feed";
import { afterScene, copy, GENERATED_SCENE } from "../game";
import { ROLES, type Role } from "../people";
import type { Attribute } from "../player";
import { createRng, hashSeed } from "../rng";
import type { Save, Story } from "../state";
import {
  applyEffects,
  ensurePeople,
  isCold,
  renderSegments,
  renderText,
  rollModifier,
} from "../story";
import { careerWeek, dueThread, pickSeeds, seedText, threadText, buildContext } from "./context";
import { remember } from "./memory";
import {
  MAX_TURNS,
  type GeneratedOutcome,
  type GeneratedScene,
  type Judgement,
  type StoryRequest,
} from "./schema";

/**
 * Plays scenes written by a language model. The model supplies words and suggests what
 * follows; the dice, the size of every change and what is allowed stay here.
 */

type Current = NonNullable<Story["current"]>;

/** True while a scene still has to be written. */
export function awaitingScene(save: Save): boolean {
  return save.phase === "scene" && save.scene?.eventId === GENERATED_SCENE && !save.story?.current;
}

export function sceneRequest(save: Save): StoryRequest {
  const due = dueThread(save);
  return {
    step: "scene",
    context: buildContext(save),
    due: due ? threadText(due) : null,
    seeds: due ? [] : pickSeeds(save).map(seedText),
  };
}

export function judgeRequest(save: Save, said: string): StoryRequest {
  return {
    step: "judge",
    context: buildContext(save),
    transcript: save.story?.current?.transcript ?? [],
    said,
  };
}

/** What the player answers: one of the choices, or their own words once judged. */
export interface Reply {
  said: string;
  risk: Risk;
  attribute: Attribute;
}

export function replyFrom(text: string, judgement: Judgement): Reply {
  return { said: text, ...judgement };
}

function option(current: Current, reply: Reply) {
  return { attribute: reply.attribute, role: current.mainRole };
}

/** The dice for this answer. Asking again gives the same result, so retrying is fair. */
export function rollReply(save: Save, reply: Reply): Roll | null {
  const current = save.story?.current;
  if (!current || !save.scene) return null;
  const rng = createRng(hashSeed(save.seed, "answer", save.season, save.week, current.turn));
  const modifier = rollModifier(save, option(current, reply), save.scene.cast);
  return rollCheck(rng, modifier, reply.risk);
}

export function outcomeRequest(save: Save, reply: Reply): StoryRequest | null {
  const current = save.story?.current;
  const roll = rollReply(save, reply);
  if (!current || !roll) return null;
  return {
    step: "outcome",
    context: buildContext(save),
    transcript: current.transcript,
    said: reply.said,
    result: roll.tier,
    risk: reply.risk,
    last: current.turn >= MAX_TURNS,
  };
}

/** Adds the generated lines to the story, meeting anyone new who speaks or is named. */
function tellLines(
  draft: Save,
  lines: GeneratedScene["lines"],
  cast: Partial<Record<Role, string>>,
  transcript: string[],
): void {
  lines.forEach((line, index) => {
    const named = [...line.text.matchAll(/\{([a-z0-9]+)/g)].map((match) => match[1] as Role);
    meet(draft, cast, [...named, ...(line.who ? [line.who] : [])]);
    // Out loud, people use your first name.
    const firstName = draft.player.name.split(" ")[0] ?? draft.player.name;
    const said = line.who ? line.text.replaceAll("{player}", firstName) : line.text;
    const segments = renderSegments(said, draft, cast, ["generated", draft.week, index]);
    const plain = segments.map((segment) => segment.text).join("");
    const key = line.who ? cast[line.who] : undefined;
    if (key) {
      pushFeed(draft, { type: "speech", who: key, text: plain.slice(0, 600) });
    } else {
      pushFeed(draft, {
        type: "narration",
        segments: segments.slice(0, 20),
      });
    }
    transcript.push(`${line.who ? `{${line.who}}: ` : ""}${line.text}`.slice(0, 600));
    if (transcript.length > 40) transcript.shift();
  });
}

const KNOWN_ROLES = new Set<string>(ROLES);

function meet(draft: Save, cast: Partial<Record<Role, string>>, roles: Role[]): void {
  const missing = roles.filter((role) => KNOWN_ROLES.has(role) && !cast[role]);
  if (missing.length > 0) Object.assign(cast, ensurePeople(draft, missing));
}

/** Puts a freshly written scene on screen. */
export function openScene(save: Save, scene: GeneratedScene, request: StoryRequest): Save {
  if (!awaitingScene(save) || request.step !== "scene") return save;
  const draft = copy(save);
  const story = draft.story as Story;
  const cast: Partial<Record<Role, string>> = {};
  const transcript: string[] = [];
  meet(draft, cast, [scene.mainRole]);
  pushFeed(draft, { type: "title", text: scene.title });
  tellLines(draft, scene.lines, cast, transcript);
  draft.scene = { eventId: GENERATED_SCENE, cast };
  story.current = {
    title: scene.title,
    mainRole: scene.mainRole,
    threadId: dueThread(save)?.id ?? null,
    options: scene.options,
    open: scene.open,
    turn: 1,
    transcript,
  };
  story.titles = [...story.titles, scene.title].slice(-12);
  for (const offered of request.seeds) {
    const id = /^\[([\w-]+)\]/.exec(offered)?.[1];
    // Only the idea that was offered first is counted as used; the others may return.
    if (id && !story.usedSeeds.includes(id) && offered === request.seeds[0]) {
      story.usedSeeds = [...story.usedSeeds, id].slice(-100);
    }
  }
  return draft;
}

const STEP = { "much-better": 2, better: 1, same: 0, worse: -1, "much-worse": -2 } as const;

/** How the player and a partner may move on. To marry is for the player to decide, not the model. */
function partnerAllowed(save: Save, key: string | undefined, stage: string): boolean {
  const bond = key ? save.people[key]?.bond : undefined;
  if (save.player.age < 18) return false;
  if (stage === "over") return bond === "dating" || Boolean(key && isCold(save, key));
  if (stage === "dating") return !bond;
  return stage === "together" && bond === "dating";
}

/** Turns what the model suggests into the game's own effects, with the game's sizes. */
function effectsOf(
  draft: Save,
  consequences: GeneratedOutcome["consequences"],
  cast: Partial<Record<Role, string>>,
  roll: Roll,
): Effect[] {
  const effects: Effect[] = [];
  const seen = new Set<Role>();
  for (const { role, change } of consequences.relationships) {
    if (seen.has(role) || change === "same") continue;
    seen.add(role);
    meet(draft, cast, [role]);
    effects.push({ type: "relationship", role, amount: STEP[change] * 6 });
  }
  if (consequences.morale !== "same") {
    effects.push({ type: "morale", amount: STEP[consequences.morale] * 4 });
  }
  if (consequences.reputation !== "same") {
    effects.push({ type: "reputation", amount: STEP[consequences.reputation] * 3 });
  }
  const badRoll = roll.tier === "disaster" || roll.tier === "setback";
  if (badRoll && consequences.injuryWeeks > 0) {
    effects.push({ type: "injury", weeks: Math.min(6, consequences.injuryWeeks) });
  }
  if (consequences.partner) {
    meet(draft, cast, ["partner"]);
    if (partnerAllowed(draft, cast.partner, consequences.partner)) {
      effects.push({ type: "partner", stage: consequences.partner });
    }
  }
  if (consequences.leaving) {
    meet(draft, cast, [consequences.leaving.role]);
    effects.push({ type: "depart", ...consequences.leaving });
  }
  return effects;
}

/** Keeps, moves on or closes the storyline this scene belongs to. */
function settleThread(draft: Save, current: Current, outcome: GeneratedOutcome): void {
  const story = draft.story as Story;
  const next = outcome.consequences.thread;
  const old = story.threads.find((thread) => thread.id === current.threadId);
  story.threads = story.threads.filter((thread) => thread !== old);
  if (!next) return;
  const id = old?.id ?? `t${careerWeek(draft)}`;
  story.threads = [
    ...story.threads,
    {
      id,
      title: next.title,
      summary: next.summary,
      due: careerWeek(draft) + next.nextInWeeks,
      notes: [...(old?.notes ?? []), outcome.summary].slice(-6),
    },
  ].slice(-10);
}

/** Plays out an answer: the dice, what people say back, and what follows. */
export function applyOutcome(save: Save, reply: Reply, outcome: GeneratedOutcome): Save {
  const roll = rollReply(save, reply);
  if (!roll || !save.scene || !save.story?.current) return save;
  const draft = copy(save);
  const story = draft.story as Story;
  const current = story.current as Current;
  const cast = { ...save.scene.cast };
  pushFeed(
    draft,
    { type: "reply", text: reply.said.slice(0, 300), risk: reply.risk },
    { type: "roll", roll },
  );
  current.transcript.push(`{player} (${roll.tier}): ${reply.said}`.slice(0, 600));
  tellLines(draft, outcome.lines, cast, current.transcript);
  draft.scene = { eventId: GENERATED_SCENE, cast };

  if (outcome.next && current.turn < MAX_TURNS) {
    current.turn += 1;
    current.options = outcome.next.options;
    current.open = outcome.next.open;
    return draft;
  }

  // The scene is over: the usual rewards for the last answer, then the consequences.
  const reward = REWARDS[reply.risk][roll.tier];
  const effects: Effect[] = [
    { type: "morale", amount: reward.morale },
    { type: "reputation", amount: reward.reputation },
    { type: "potential", amount: reward.potential },
    ...effectsOf(draft, outcome.consequences, cast, roll),
  ];
  const notes = applyEffects(draft, effects, cast)
    .map((note) => note.slice(0, 200))
    .slice(0, 20);
  if (notes.length > 0) pushFeed(draft, { type: "effects", items: notes });

  const summary = renderText(outcome.summary, draft, cast, ["generated", draft.week]);
  settleThread(draft, current, { ...outcome, summary: summary.slice(0, 300) });
  remember(story, outcome.consequences.fact ?? summary);
  const title = current.title;
  story.current = null;
  return afterScene(draft, {
    sceneTitle: title,
    choiceLabel: reply.said.slice(0, 200),
    risk: reply.risk,
    roll,
    outcomeText: summary.slice(0, 1000),
    changes: notes,
  });
}

/** Lets the week go on when no scene can be had from the model. */
export function skipScene(save: Save): Save {
  if (save.scene?.eventId !== GENERATED_SCENE || !save.story) return save;
  const draft = copy(save);
  const story = draft.story as Story;
  // A storyline that was due waits for another week.
  if (story.current) addJournal(draft, `${story.current.title}: left unfinished.`);
  story.current = null;
  draft.scene = null;
  return afterScene(draft, null);
}
