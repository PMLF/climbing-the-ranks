import type { StoryEvent } from "../events";
import { BODY } from "./body";
import { BONDS } from "./bonds";
import { CLIFFHANGERS } from "./cliffhangers";
import { CLUB } from "./club";
import { CONSEQUENCES } from "./consequences";
import { ECHOES } from "./echoes";
import { EVENING } from "./evening";
import { EVERYDAY } from "./everyday";
import { FIRST_STEPS } from "./firststeps";
import { GOOD_THINGS } from "./goodthings";
import { HOME } from "./home";
import { LATE } from "./late";
import { LEGACY } from "./legacy";
import { LIFE } from "./life";
import { LONG_ROAD } from "./longroad";
import { MATCHDAYS } from "./matchdays";
import { PRIME } from "./prime";
import { RENEWALS } from "./renewals";
import { CAPTAIN } from "./captain";
import { PEER } from "./peer";
import { LOANS } from "./loans";
import { SEASONED } from "./seasoned";
import { SPOTLIGHT } from "./spotlight";
import { SQUAD } from "./squad";
import { TROUBLES } from "./troubles";
import { TURNS } from "./turns";
import { VETERAN } from "./veteran";
import { WORKING } from "./working";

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
  ...RENEWALS,
  ...LOANS,
  ...CAPTAIN,
  ...LEGACY,
  ...BONDS,
  ...EVERYDAY,
  ...MATCHDAYS,
  ...ECHOES,
  ...CONSEQUENCES,
  ...WORKING,
  ...VETERAN,
  ...PRIME,
  ...LATE,
  ...EVENING,
  ...TURNS,
  ...FIRST_STEPS,
  ...LONG_ROAD,
  ...CLIFFHANGERS,
  ...PEER,
];
