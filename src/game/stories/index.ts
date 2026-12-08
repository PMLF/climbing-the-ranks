import type { StoryEvent } from "../events";
import { BODY } from "./body";
import { CLUB } from "./club";
import { ECHOES } from "./echoes";
import { GOOD_THINGS } from "./goodthings";
import { HOME } from "./home";
import { LIFE } from "./life";
import { SPOTLIGHT } from "./spotlight";
import { SQUAD } from "./squad";
import { TROUBLES } from "./troubles";

/** Storylines that run over weeks and seasons, and scenes on their own. */
export const STORIES: readonly StoryEvent[] = [
  ...BODY,
  ...HOME,
  ...CLUB,
  ...SQUAD,
  ...SPOTLIGHT,
  ...LIFE,
  ...GOOD_THINGS,
  ...TROUBLES,
  ...ECHOES,
];
