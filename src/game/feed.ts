import type { StoryEvent } from "./events";
import type { Role } from "./people";
import { FEED_LIMIT, type Cause, type FeedItem, type Save } from "./state";
import { buildCast, howLongAgo, renderSegments } from "./story";

/** Adding to the story so far. All of these change the draft they are given. */

export function pushFeed(draft: Save, ...items: FeedItem[]): void {
  draft.feed.push(...items);
  draft.feedTotal += items.length;
  if (draft.feed.length > FEED_LIMIT) draft.feed.splice(0, draft.feed.length - FEED_LIMIT);
}

/** Puts a scene on screen: its people are met and its lines join the story. */
export function startScene(
  draft: Save,
  event: StoryEvent,
  chosen: Partial<Record<Role, string>> = {},
  cause?: Cause,
): void {
  const rest = event.roles.filter((role) => !chosen[role]);
  const cast = { ...buildCast(draft, { ...event, roles: rest }), ...chosen };
  draft.seenEvents.push(event.id);
  draft.lastSeen[event.id] = draft.season;
  if (!draft.everSeen.includes(event.id) && draft.everSeen.length < 300) {
    draft.everSeen.push(event.id);
  }
  draft.scene = { eventId: event.id, cast };
  draft.phase = "scene";
  pushFeed(draft, { type: "title", text: event.title });
  if (cause) {
    pushFeed(draft, { type: "because", choice: cause.choice, when: howLongAgo(draft, cause) });
  }
  event.lines.forEach((line, index) => {
    const segments = renderSegments(line.text, draft, cast, [event.id, index, draft.season]);
    const key = line.who ? cast[line.who] : undefined;
    if (key) {
      pushFeed(draft, {
        type: "speech",
        who: key,
        text: segments.map((segment) => segment.text).join(""),
      });
    } else pushFeed(draft, { type: "narration", segments });
  });
}

export function addJournal(draft: Save, text: string): void {
  draft.journal.push({ week: draft.week, text });
  if (draft.journal.length > 120) draft.journal.splice(0, draft.journal.length - 120);
}

/** "Won 2–1 in the English Cup.", for the diary. */
export function resultLine(
  report: { homeId: string; score: string; competition: string },
  ownId: string,
): string {
  const [home = 0, away = 0] = (report.score.split(" ")[0] ?? "").split("–").map(Number);
  const [mine, theirs] = report.homeId === ownId ? [home, away] : [away, home];
  const verb = mine > theirs ? "Won" : mine < theirs ? "Lost" : "Drew";
  return `${verb} ${mine}–${theirs} in the ${report.competition}.`;
}
