import type { StoryEvent } from "../events";
import { BODY } from "./body";
import { BONDS } from "./bonds";
import { CLUB } from "./club";
import { CONSEQUENCES } from "./consequences";
import { ECHOES } from "./echoes";
import { EVERYDAY } from "./everyday";
import { GOOD_THINGS } from "./goodthings";
import { HOME } from "./home";
import { LEGACY } from "./legacy";
import { LIFE } from "./life";
import { MATCHDAYS } from "./matchdays";
import { SEASONED } from "./seasoned";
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
  ...SEASONED,
  ...LEGACY,
  ...BONDS,
  ...EVERYDAY,
  ...MATCHDAYS,
  ...ECHOES,
  ...CONSEQUENCES,
];
