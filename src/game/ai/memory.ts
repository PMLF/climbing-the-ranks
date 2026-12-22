import type { Story } from "../state";

/** Keeps what matters for later scenes, dropping the oldest when there is too much. */
export function remember(story: Story, fact: string): void {
  story.facts.push(fact.slice(0, 300));
  if (story.facts.length > 40) story.facts.splice(0, story.facts.length - 40);
}
