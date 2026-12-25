/** The ending of a place: 1st, 2nd, 3rd, 11th. */
export function ordinal(n: number): string {
  const suffixes = ["th", "st", "nd", "rd"];
  const rest = n % 100;
  return suffixes[(rest - 20) % 10] ?? suffixes[rest] ?? "th";
}
