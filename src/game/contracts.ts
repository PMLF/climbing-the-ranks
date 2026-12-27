import { overallRating } from "./player";
import { createRng, hashSeed } from "./rng";
import type { Save } from "./state";
import { clubIn, ratingIn, type CountryId } from "./world";

/**
 * What the player is paid, for how long, and what the money is good for. Wages follow real
 * ones: about 65,000 a week in the first English division, 12,000 in the second, and a few
 * hundred for a boy in a small club.
 */
export interface Contract {
  /** Euros a week. */
  wage: number;
  /** The year in which it ends, in the summer. */
  until: number;
}

/** The club the player has a contract with, also while he plays for another one on loan. */
export const ownClub = (save: Pick<Save, "loan" | "clubId">): string => save.loan ?? save.clubId;

/** What clubs of the same level pay, next to those in England. */
const PAY: Record<CountryId, number> = { ENG: 1, ESP: 0.6, ITA: 0.6, POR: 0.4 };
/** The young are paid for what they may become, which is little. */
const YOUNG: Record<number, number> = { 17: 0.15, 18: 0.25, 19: 0.4, 20: 0.6, 21: 0.8 };
/** What is left of a week's wage after tax, the agent and a life. */
const KEPT = 0.3;
/** Without a fee to pay, a new club has more left for the player. */
const FREE_BONUS = 1.15;

const twoDigits = (value: number): number => {
  const step = 10 ** Math.max(0, Math.floor(Math.log10(value)) - 1);
  return Math.max(100, Math.round(value / step) * step);
};

function wageAt(save: Save, clubId: string): number {
  const { country, rating } = clubIn(save.clubStates, clubId);
  const { player } = save;
  const level = 12_000 * Math.exp((rating - 64) * 0.1056) * PAY[country as CountryId];
  const standing = Math.exp((overallRating(player) - (rating - 6)) * 0.04);
  const name = 1 + player.reputation / 200;
  return twoDigits(
    level * Math.max(0.5, Math.min(2.2, standing)) * name * (YOUNG[player.age] ?? 1),
  );
}

/** Seasons a club commits itself for. Nobody signs a man of thirty-three for long. */
function yearsFor(save: Save, clubId: string): number {
  const { age } = save.player;
  if (age >= 33) return 1;
  if (age >= 30) return 2;
  return createRng(hashSeed(save.seed, "contract", save.season, clubId)).int(2, 4);
}

/** The year in which the season being played ends. */
const thisSummer = (save: Save): number => save.startYear + 1;

/** What the player has signed. Careers from before there were contracts get one here. */
export const contractOf = (save: Save): Contract =>
  save.contract ?? { wage: wageAt(save, ownClub(save)), until: thisSummer(save) + 2 };

/** Seasons left after this one. */
export const yearsLeft = (save: Save): number => contractOf(save).until - thisSummer(save);

export const isEnding = (save: Save): boolean => yearsLeft(save) <= 0;

/** What a club puts on the table for the summer. */
export function termsFrom(save: Save, clubId: string): Contract {
  const free = isEnding(save) && clubId !== ownClub(save);
  return {
    wage: twoDigits(wageAt(save, clubId) * (free ? FREE_BONUS : 1)),
    until: thisSummer(save) + yearsFor(save, clubId),
  };
}

/** Whether the club would give the player another contract. */
export function isWanted(save: Save): boolean {
  const { appearances } = save.stats;
  // Judged as if the season had gone on as it has so far.
  const pace = (appearances / Math.max(1, Math.min(save.week, 40))) * 40;
  if (save.player.age >= 36 && pace < 10) return false;
  return pace >= 14 || overallRating(save.player) >= ratingIn(save.clubStates, ownClub(save)) - 12;
}

/** Whether the player may be at the same club next season. */
export const mayStay = (save: Save): boolean => !isEnding(save) || isWanted(save);

/** Signs for a club now, in the middle of a season or before the first. */
export function signFor(draft: Save, clubId: string): void {
  draft.contract = {
    wage: wageAt(draft, clubId),
    until: thisSummer(draft) + Math.max(1, yearsFor(draft, clubId) - 1),
  };
}

/** A new contract at the same club, for so much more than the usual, or less. */
export function renew(draft: Save, factor: number): string {
  const offer = termsFrom(draft, ownClub(draft));
  const now = contractOf(draft);
  draft.contract = {
    // Nobody signs for less than he has, unless that is what the club says it is worth.
    wage: twoDigits(factor < 1 ? offer.wage * factor : Math.max(offer.wage, now.wage) * factor),
    until: Math.max(offer.until, now.until) + (offer.until > now.until ? 0 : 1),
  };
  return `New contract: ${contractText(draft.contract)}`;
}

/** Euros, as people say them. */
export function euros(amount: number): string {
  if (amount >= 1_000_000) return `€${(amount / 1_000_000).toFixed(1).replace(".0", "")}m`;
  return `€${Math.round(amount).toLocaleString("en-GB")}`;
}

export const contractText = ({ wage, until }: Contract): string =>
  `${euros(wage)} a week until ${until}`;

/** Gains or losses of money in the story, in weeks of the player's wages. */
export function gainWeeks(draft: Save, weeks: number): string | null {
  const change = Math.max(-draft.savings, Math.round(contractOf(draft).wage * weeks));
  if (change === 0) return null;
  draft.savings += change;
  return `Savings ${change > 0 ? "+" : "−"}${euros(Math.abs(change))}`;
}

/** What one costs, in weeks of the player's wages. About a third of a wage can be put aside. */
const DRINK_SHARE = 0.12;
/**
 * The price of an energy drink. It goes up with the wage, so that it is as much of a decision
 * at the top as at the bottom, and the second one in a match costs twice as much: having both
 * every week eats into the savings.
 */
export function drinkPrice(save: Save, had: number): number {
  const price = contractOf(save).wage * DRINK_SHARE * (had + 1);
  const step = 10 ** Math.max(0, Math.floor(Math.log10(price)) - 1);
  return Math.max(5, Math.round(price / step) * step);
}

/** People the player can pay out of his own pocket. */
export const HELP = {
  physio: {
    name: "Your own physio",
    cost: 900,
    does: "Half the risk of injury in training, and a week less out",
  },
  cook: { name: "A cook", cost: 350, does: "3 more energy each week" },
} as const;
export type HelpId = keyof typeof HELP;
export const HELP_IDS = Object.keys(HELP) as HelpId[];

/** Nobody starts without a month in the bank. */
export const canHire = (save: Save, id: HelpId): boolean => save.savings >= HELP[id].cost * 4;

/** Pays the week. Returns what the player should know about it, if anything. */
export function payWeek(draft: Save): string | null {
  const costs = draft.help.reduce((sum, id) => sum + HELP[id].cost, 0);
  draft.contract ??= contractOf(draft);
  const left = draft.savings + Math.round(draft.contract.wage * KEPT) - costs;
  draft.savings = Math.max(0, left);
  if (left >= 0) return null;
  const gone = draft.help.map((id) => HELP[id].name.toLowerCase().replace("your own", "your"));
  draft.help = [];
  return `You can no longer pay for ${gone.join(" and ")}`;
}
