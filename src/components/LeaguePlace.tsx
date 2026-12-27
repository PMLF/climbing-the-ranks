"use client";

import { useMemo, useState } from "react";
import type { Save } from "@/game/state";
import { clubStanding } from "@/game/views";
import { ordinal } from "./ordinal";
import game from "./game.module.css";
import styles from "./ui.module.css";

/**
 * Where the club is in its league, always in view on a phone, where the table is a tab away.
 * An arrow says which way it last went while the game was open.
 */
export function LeaguePlace({ save, onOpen }: { save: Save; onOpen: () => void }) {
  const standing = useMemo(() => clubStanding(save, save.clubId), [save]);
  const place = standing && standing.played > 0 ? standing.position : null;
  const league = standing?.division ?? "";
  const [seen, setSeen] = useState({ league, place, up: null as boolean | null });
  if (seen.place !== place || seen.league !== league) {
    // The first place of a season, or in another league, is no climb and no fall.
    const comparable = seen.league === league && seen.place !== null && place !== null;
    setSeen({ league, place, up: comparable ? place! < seen.place! : null });
  }
  if (!standing) return null;
  return (
    <button type="button" className={game.place} onClick={onOpen}>
      {place === null ? (
        <strong>Table</strong>
      ) : (
        <>
          <strong key={place} className={game.placeNumber}>
            {place}
            {ordinal(place)}
            {seen.up === null ? null : (
              <span className={seen.up ? game.climbed : game.dropped}>
                <span aria-hidden="true">{seen.up ? "▲" : "▼"}</span>
                <span className={styles.visuallyHidden}>{seen.up ? ", up" : ", down"}</span>
              </span>
            )}
          </strong>
          <span>of {standing.clubs}</span>
        </>
      )}
      <span className={styles.visuallyHidden}>
        {place === null ? ` of the ${league}` : ` in the ${league}. Open the table`}
      </span>
    </button>
  );
}
