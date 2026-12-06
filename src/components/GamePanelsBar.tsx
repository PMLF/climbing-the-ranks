import type { Save } from "@/game/state";
import { LeaguePanel, MePanel, NewsPanel, PeoplePanel } from "./GamePanels";

/** The four panels, side by side in the header of the play screen. */
export function GamePanels({ save }: { save: Save }) {
  return (
    <>
      <MePanel save={save} />
      <PeoplePanel save={save} />
      <LeaguePanel save={save} />
      <NewsPanel save={save} />
    </>
  );
}
