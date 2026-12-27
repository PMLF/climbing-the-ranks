import { describe, expect, it } from "vitest";
import { contractOf, ownClub, payWeek } from "./contracts";
import { getEvent, type StoryEvent } from "./events";
import { answerLoan, newGame, startNextSeason, submitTraining } from "./game";
import { playingTime } from "./match";
import { loanClubs, mayGoOnLoan } from "./loans";
import { overallRating } from "./player";
import { choices, playSeason, startClub, step } from "./playthrough";
import { seasonFor } from "./seasonData";
import { parseSave, type Save } from "./state";
import {
  applyEffects,
  eligibleEvents,
  isNewHere,
  meetsRequirements,
  moveClub,
  renderText,
} from "./story";
import { LOANS } from "./stories/loans";
import { clubIn, ratingIn } from "./world";

const played = playSeason(newGame(choices("CM"), startClub, 5));
/** A summer in which the player's club would let him go for a year. */
const summer = (): Save => {
  const save = structuredClone(played);
  save.contract = { wage: 500, until: save.startYear + 3 };
  save.loanOffers = loanClubs(save, save.clubStates, 18, save.offers);
  return save;
};

describe("going on loan", () => {
  it("is for the young who do not play enough and have a contract", () => {
    const save = summer();
    save.stats.starts = 5;
    expect(mayGoOnLoan(save)).toBe(true);
    expect(mayGoOnLoan(save, { age: 23 })).toBe(false);
    expect(mayGoOnLoan({ ...save, stats: { ...save.stats, starts: 30 } })).toBe(false);
    const ending = { wage: 500, until: save.startYear + 1 };
    expect(mayGoOnLoan({ ...save, contract: ending })).toBe(false);
  });

  it("is to a smaller club, in another division, where he would play", () => {
    const save = summer();
    const own = clubIn(save.clubStates, startClub);
    expect(save.loanOffers.length).toBeGreaterThan(0);
    for (const id of save.loanOffers) {
      const club = clubIn(save.clubStates, id);
      expect(club.rating).toBeLessThan(own.rating);
      expect(Math.abs(club.rating - overallRating(save.player))).toBeLessThanOrEqual(5);
      expect([club.country, club.division]).not.toEqual([own.country, own.division]);
      expect(save.offers).not.toContain(id);
    }
  });

  it("keeps the contract, and brings the player back in the summer", () => {
    const save = summer();
    const [loan] = save.loanOffers;
    const away = startNextSeason(save, loan!);
    expect(away).toMatchObject({ clubId: loan, loan: startClub, contract: save.contract });
    expect(away.clubs.at(-1)).toMatchObject({ clubId: loan, loan: true });
    expect(ownClub(away)).toBe(startClub);
    expect(parseSave(structuredClone(away))).not.toBeNull();

    const over = playSeason(away);
    expect(over.history.at(-1)).toMatchObject({ clubId: loan, loan: true });
    expect(over.offers).not.toContain(startClub);
    const home = startNextSeason(over, startClub);
    expect(home).toMatchObject({ clubId: startClub, loan: null });
    expect(home.contract).toEqual(contractOf(over));
    // He knows the place already.
    expect(isNewHere(home)).toBe(false);
    expect(isNewHere(away)).toBe(true);
  });

  it("does not let him stay without an offer, unless they buy him", () => {
    const save = summer();
    const [loan] = save.loanOffers;
    const over = { ...structuredClone(save), clubId: loan!, loan: startClub, loanOffers: [] };
    over.offers = [];
    expect(startNextSeason(over, loan!)).toBe(over);
    over.offers = [loan!];
    const bought = startNextSeason(over, loan!);
    expect(bought).toMatchObject({ clubId: loan, loan: null });
    expect(bought.contract).not.toEqual(save.contract);
  });

  it("is over when he moves for good", () => {
    const save = summer();
    save.week = 22;
    moveClub(save, save.loanOffers[0]!, true);
    expect(save.contract).toMatchObject({ wage: 500 });
    moveClub(save, "man-ufc");
    expect(save.loan).toBeNull();
    expect(save.contract!.wage).toBeGreaterThan(500);
  });
});

describe("half a season away", () => {
  const winter = (): Save => {
    const save = newGame(choices("CM"), startClub, 5);
    Object.assign(save, { week: 22, phase: "training", scene: null, preseason: null });
    save.contract = { wage: 500, until: save.startYear + 3 };
    return save;
  };

  it("starts with a scene in January, and can end with one", () => {
    const save = winter();
    expect(meetsRequirements(save, getEvent("loan-winter")!)).toBe(true);
    const notes = applyEffects(save, [{ type: "loan", to: "away" }], {});
    expect(notes[0]).toMatch(/^You join .* on loan until the summer$/);
    expect(save.loan).toBe(startClub);
    expect(meetsRequirements(save, getEvent("loan-winter")!)).toBe(false);
    expect(meetsRequirements(save, getEvent("loan-call-home")!)).toBe(true);
    expect(renderText("{owner}", save, {})).toBe("Torrense SC");
    applyEffects(save, [{ type: "loan", to: "home" }], {});
    expect(save).toMatchObject({ clubId: startClub, loan: null, contract: { wage: 500 } });
  });

  it("has no scenes about contracts and transfers, and plenty of others", () => {
    const save = winter();
    save.contract!.until = save.startYear + 1;
    const moving = (events: StoryEvent[]) =>
      events.filter(({ options }) => /"(transfer|renew)"/.test(JSON.stringify(options)));
    expect(moving(eligibleEvents(save)).length).toBeGreaterThan(0);
    save.loan = "man-ufc";
    expect(moving(eligibleEvents(save))).toEqual([]);
    expect(eligibleEvents(save).length).toBeGreaterThan(35);
  });

  it("is paid by the club that owns the contract", () => {
    const save = winter();
    applyEffects(save, [{ type: "loan", to: "away" }], {});
    payWeek(save);
    expect(save.savings).toBe(150);
  });

  it("does not let him play against the club that lent him", () => {
    const save = winter();
    // Two of the league, in a week with nothing else on.
    const mine = seasonFor(save, 40).fixtures.filter(({ home, away }) =>
      [home, away].includes(startClub),
    );
    const only = mine.find(
      (one) =>
        one.week > 22 &&
        one.id.startsWith("POR-") &&
        mine.filter(({ week }) => week === one.week).length === 1,
    )!;
    const other = only.home === startClub ? only.away : only.home;
    save.week = only.week;
    save.loan = other;
    let next = submitTraining(save, { intensity: "light" });
    for (let guard = 0; !next.match && guard < 4; guard++) next = step(next);
    expect([next.match!.homeId, next.match!.awayId]).toContain(other);
    expect(next.match!.involvement).toBe("left-out");
  });
});

describe("a boy at a club too big for him", () => {
  const big = "sport-lisbonera";
  const until = (save: Save, week: number, goes: boolean): Save => {
    let now = save;
    for (let guard = 0; guard < 300 && !(now.week >= week && now.phase === "training"); guard++) {
      now = now.loanBid ? answerLoan(now, goes) : step(now);
    }
    return now;
  };

  it("is not in the squad, and different clubs ask for him while the window is open", () => {
    const start = until(newGame(choices("CM"), big, 5), 1, false);
    expect(start.loanBid).not.toBeNull();
    // The manager says why.
    expect(start.feed.at(-1)).toMatchObject({ type: "speech" });
    const autumn = until(start, 10, false);
    expect(autumn.clubId).toBe(big);
    expect(autumn.stats.appearances).toBe(0);
    expect(autumn.loanBid).toBeNull();
    expect(autumn.loanAsked.length).toBeGreaterThan(1);
    expect(new Set(autumn.loanAsked).size).toBe(autumn.loanAsked.length);
    // They try again in January.
    expect(until(autumn, 21, false).loanBid).not.toBeNull();
  });

  it("plays most weeks if he says yes, and still belongs to the club", () => {
    const start = until(newGame(choices("CM"), big, 5), 1, false);
    const away = answerLoan(start, true);
    expect(away).toMatchObject({ clubId: start.loanBid, loan: big, loanBid: null });
    expect(parseSave(structuredClone(away))).not.toBeNull();
    const later = until(away, 16, false);
    expect(later.stats.appearances).toBeGreaterThan(6);
    // Nobody borrows a player from the club that has borrowed him.
    expect(later.loanAsked).toEqual(away.loanAsked);
  });

  it("does not happen to somebody at a club of his size", () => {
    expect(until(newGame(choices("CM"), startClub, 5), 5, false).loanAsked).toEqual([]);
  });

  it("gets less football the further he is from the team", () => {
    const shares = [90, 70, 62, 55, 50].map((club) => playingTime(55, club));
    expect(shares).toEqual([...shares].sort((a, b) => a - b));
    expect(shares[0]).toBe(0);
    expect(shares.at(-1)).toBeGreaterThan(0.8);
  });
});

it("is only told to those it is about", () => {
  for (const { id, requires } of LOANS)
    expect(requires?.onLoan || requires?.loanable, id).toBe(true);
  expect(ratingIn(played.clubStates, startClub)).toBeGreaterThan(0);
});
