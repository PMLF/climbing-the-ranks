import type { FeedItem, Save } from "@/game/state";
import { clubIn, getClub, leagueName } from "@/game/world";
import { Badge, Kit } from "../ClubVisuals";
import { Picture, WIDTH, Words } from "./Picture";

export type Signing = Extract<FeedItem, { type: "signing" }>;

/** How it is told, in the story and on the picture. */
export const SIGNING_WORDS = {
  signs: "Signs for",
  loan: "On loan at",
  back: "Back at",
} as const;

/** A new shirt, held up for the photographers. */
export function SigningPicture({ save, signing }: { save: Save; signing: Signing }) {
  const [from, to] = [getClub(signing.from), getClub(signing.to)];
  const words = SIGNING_WORDS[signing.how];
  return (
    <Picture
      label={`Official: ${save.player.name}. ${words} ${to.name}, number ${signing.shirt}.`}
      color={to.home.primary}
      top={leagueName(clubIn(save.clubStates, to.id))}
    >
      <Words y={222} size={100} tone="gold" weight={800}>
        Official
      </Words>
      <Kit club={to} number={signing.shirt} size={480} x={(WIDTH - 480) / 2} y={265} />
      <Words y={970} size={76} weight={800}>
        {save.player.name}
      </Words>
      <Words y={1028} size={40} tone="muted" weight={600}>
        {words}
      </Words>
      <Words y={1096} size={64} weight={800}>
        {to.name}
      </Words>
      <Badge club={from} size={96} x={WIDTH / 2 - 176} y={1130} />
      <Words y={1196} size={60} tone="muted">
        →
      </Words>
      <Badge club={to} size={96} x={WIDTH / 2 + 80} y={1130} />
    </Picture>
  );
}
