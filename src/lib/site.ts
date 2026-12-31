/** Where the game is, for what is shared from it. Checked with the rest in `env.ts`. */
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(
  /\/$/,
  "",
);
