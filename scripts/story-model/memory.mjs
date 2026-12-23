/**
 * Whether there is room for the story model. Starting it on a full Mac makes everything
 * crawl, so it is better not to start.
 */

/** Kept free for the conversation the model holds in memory and for the system. */
export const SPARE_BYTES = 2.5 * 1024 ** 3;

/** The free share in what `memory_pressure -Q` prints, or null if it says something else. */
export function freeShare(output) {
  const percent = /free percentage:\s*(\d{1,3})%/.exec(output)?.[1];
  return percent === undefined ? null : Math.min(100, Number(percent)) / 100;
}

const gigabytes = (bytes) => (bytes / 1024 ** 3).toFixed(1);

/** Null when the model fits, or a sentence saying why not. */
export function memoryProblem({ output, total, modelBytes }) {
  const share = freeShare(output);
  if (share === null) return "Could not tell how much memory is free. Not starting.";
  const free = share * total;
  const needed = modelBytes + SPARE_BYTES;
  if (free >= needed) return null;
  return (
    `Not enough free memory: the model needs about ${gigabytes(needed)} GB and ` +
    `${gigabytes(free)} GB is free. Close other big apps, such as games and browsers, and try again.`
  );
}
