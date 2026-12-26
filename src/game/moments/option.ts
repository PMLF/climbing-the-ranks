import type { Risk } from "../dice";
import type { Attribute } from "../player";
import type { MomentOption, ShotSpot } from "./index";

/** One choice, with its texts for disaster, setback, success and triumph. */
export function option(
  id: string,
  risk: Risk,
  attribute: Attribute,
  label: string,
  [disaster, setback, success, triumph]: [string, string, string, string],
  shotFrom?: ShotSpot,
): MomentOption {
  const texts = { disaster, setback, success, triumph };
  return { id, label, risk, attribute, texts, ...(shotFrom && { shotFrom }) };
}
