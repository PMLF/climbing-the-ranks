import { createRng, hashSeed } from "./rng";
import type { EuropeanCup } from "./world";

/**
 * The league phase of the European competitions: 36 clubs in one table. In the Champions
 * and Europa Cups each plays eight matches, two against each of four pots, one of them at
 * home. In the Conference Cup it is six matches, one against each of six pots.
 */

/**
 * Who meets whom, by place in the draw. Each text is a matchday; each pair is home and away
 * in base 36. Places come pot by pot. Found once by a search, and checked by the tests.
 */
const EIGHT = [
  "80 bc 12 3z my la 67 iu gh xk 9n 4o dr e5 wf jv qt ps",
  "0w hv ej n8 59 kl ft p1 x2 ab s6 or cd z4 y3 m7 ig uq",
  "o0 k9 4h de qf 6a rn 1x gu 7i lm vw 8j c3 b2 yz 5p st",
  "01 9w k5 xy l6 ao 2f 7b mn 3g zr j4 h8 tc es pq di uv",
  "v0 u8 i3 g7 cq 6t jh w1 2y mb nz 9a lx fk od 45 pe rs",
  "90 kw fg ax yl 1e q2 56 bp hm ij 8v t7 ud so 4r 3n cz",
  "0k 1l 23 d4 5s 6q 7u 8c h9 ra by ef xg vi wj zm no tp",
  "0d op 34 r5 ve sb 2m yh z9 nc 78 qi jk f6 tu a1 wx gl",
];
const SIX = [
  "0t n1 2l 93 z4 56 7i 8w au gb cp do er mf hs qj kv yx",
  "i0 p7 c6 45 tl y2 xd oq nj 31 s9 8h wv bk ug fa rm ze",
  "v0 67 iy 5c ek 2a j9 h4 lu sp gt wf 1r m3 qz o8 bx dn",
  "0f d7 gi an u3 18 qb lh 4j 2o pw yc xs 9e mz rt k5 6v",
  "70 il t6 e2 5s 4p jc zu 9y 3q w1 nx 8b fg ra hd km vo",
  "02 7z ce 6m x5 sk pi ty b4 a9 ur 1g 3d fq jw on vh l8",
];

const pairsOf = (rounds: string[]): [number, number][][] =>
  rounds.map((round) =>
    round
      .split(" ")
      .map((pair) => [parseInt(pair[0]!, 36), parseInt(pair[1]!, 36)] as [number, number]),
  );

interface PhaseShape {
  pots: number;
  rounds: [number, number][][];
}
export const PHASE_CLUBS = 36;
export const PHASE_SHAPES: Record<EuropeanCup, PhaseShape> = {
  champions: { pots: 4, rounds: pairsOf(EIGHT) },
  europa: { pots: 4, rounds: pairsOf(EIGHT) },
  conference: { pots: 6, rounds: pairsOf(SIX) },
};

export interface Entrant {
  id: string;
  rating: number;
  country: string;
}

/** Clubs meet at most this many opponents from one other country. */
const SAME_COUNTRY = 2;

/**
 * Draws the league phase: the strongest clubs in the first pot, then a place in the draw for
 * each club, so that nobody meets a club from their own country or three from another.
 */
export function drawPhase(
  seed: number,
  cup: EuropeanCup,
  entrants: Entrant[],
): [string, string][][] {
  const { pots, rounds } = PHASE_SHAPES[cup];
  const size = PHASE_CLUBS / pots;
  const rng = createRng(hashSeed(seed, "league-phase", cup));
  const ranked = [...entrants].sort((a, b) => b.rating - a.rating || a.id.localeCompare(b.id));
  const places = Array.from({ length: pots }, (_, pot) =>
    rng.shuffle(ranked.slice(pot * size, (pot + 1) * size)),
  ).flat();
  const opponents: number[][] = places.map(() => []);
  for (const [home, away] of rounds.flat()) {
    opponents[home]!.push(away);
    opponents[away]!.push(home);
  }
  const trouble = (place: number): number => {
    const own = places[place]!.country;
    const met = new Map<string, number>();
    let count = 0;
    for (const other of opponents[place]!) {
      const { country } = places[other]!;
      const times = (met.get(country) ?? 0) + 1;
      met.set(country, times);
      if (country === own) count += 5;
      else if (times > SAME_COUNTRY) count += 1;
    }
    return count;
  };
  const total = () => places.reduce((sum, _, place) => sum + trouble(place), 0);
  let worst = total();
  // Swap two clubs of a pot whenever that does not make things worse, until all is well.
  for (let tries = 0; worst > 0 && tries < 4000; tries++) {
    const pot = rng.int(0, pots - 1) * size;
    const [a, b] = [pot + rng.int(0, size - 1), pot + rng.int(0, size - 1)];
    [places[a], places[b]] = [places[b]!, places[a]!];
    const now = total();
    if (now <= worst) worst = now;
    else [places[a], places[b]] = [places[b]!, places[a]!];
  }
  return rounds.map((round) => round.map(([home, away]) => [places[home]!.id, places[away]!.id]));
}
