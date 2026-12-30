import { honour } from "./honours";
import { addJournal, pushFeed } from "./feed";
import { GALA_SCENES } from "./galaScenes";
import { reveal, SHORTLIST, WORLD_PLAYER } from "./ranking";
import { createRng, hashSeed } from "./rng";
import type { Save } from "./state";
import { ensurePeople } from "./story";
import type { StoryEvent } from "./events";
import { getClub } from "./world";

/**
 * The award for the best player in the world. The shortlist comes out with the end of the
 * season, and the winner is named at a gala in the autumn of the next one.
 *
 * These functions change the draft they are given.
 */

export const GALA_WEEK = 9;

const GALAS: readonly StoryEvent[] = [GALA_SCENES.first, ...GALA_SCENES.next];

function plan(draft: Save, event: StoryEvent, week: number): void {
  if (draft.scheduled.length >= 50) return;
  draft.scheduled.push({ eventId: event.id, week, cast: ensurePeople(draft, event.roles) });
}

/** Puts the gala in the new season's calendar if the player is on the shortlist. */
export function inviteToGala(draft: Save): void {
  if (!draft.world.last?.open) return;
  const fresh = GALA_SCENES.next.filter((event) => !draft.everSeen.includes(event.id));
  const rng = createRng(hashSeed(draft.seed, "gala", draft.startYear));
  const event = draft.everSeen.includes(GALA_SCENES.first.id)
    ? rng.pick(fresh.length > 0 ? fresh : GALA_SCENES.next)
    : GALA_SCENES.first;
  plan(draft, event, GALA_WEEK);
}

/** Names the winner, if there is one still to be named. */
export function nameWinner(draft: Save): void {
  const { last } = draft.world;
  if (!last?.open) return;
  reveal(draft);
  const { place, season, top } = last;
  pushFeed(draft, { type: "ranking", season, place, top });
  const winner = top[0];
  if (place > 1 && winner) {
    pushFeed(draft, {
      type: "narration",
      segments: [
        { type: "text", text: `${winner.name} of ` },
        { type: "club", id: winner.clubId, text: getClub(winner.clubId).name },
        {
          type: "text",
          text: ` is ${WORLD_PLAYER}. Of the ${SHORTLIST} on the shortlist, you are number ${place}.`,
        },
      ],
    });
    addJournal(draft, `Number ${place} in the world in ${season}.`);
    return;
  }
  honour(draft, "ball", WORLD_PLAYER, season);
  const { player } = draft;
  player.morale = 100;
  player.reputation = Math.min(100, player.reputation + 10);
  pushFeed(draft, {
    type: "narration",
    segments: [
      {
        type: "text",
        text: `The envelope takes for ever to open. Then they read out your name. You are ${WORLD_PLAYER}.`,
      },
    ],
  });
  addJournal(draft, `Named ${WORLD_PLAYER} for ${season}.`);
}

/** After the choice in a gala scene: the winner, and what people say about it next week. */
export function afterGala(draft: Save, eventId: string): void {
  if (!GALAS.some((event) => event.id === eventId)) return;
  const place = draft.world.last?.open ? draft.world.last.place : null;
  nameWinner(draft);
  const next = place === 1 ? GALA_SCENES.best : place && place <= 3 ? GALA_SCENES.soClose : null;
  if (next && !draft.everSeen.includes(next.id)) plan(draft, next, draft.week + 1);
}
