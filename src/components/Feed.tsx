"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { RISK_LABELS } from "@/game/dice";
import type { FeedItem, Save } from "@/game/state";
import { RollCard } from "./Dice";
import { MatchSummary } from "./MatchCards";
import { Avatar, PersonLink, Segments } from "./Profiles";
import game from "./game.module.css";
import styles from "./ui.module.css";

function Item({ save, item }: { save: Save; item: FeedItem }) {
  switch (item.type) {
    case "divider":
      return <li className={game.divider}>{item.text}</li>;
    case "title":
      return (
        <li className={game.centred}>
          <h3 className={game.sceneTitle}>{item.text}</h3>
        </li>
      );
    case "narration":
      return (
        <li className={game.narration}>
          <Segments segments={item.segments} />
        </li>
      );
    case "speech": {
      const person = save.people[item.who];
      if (!person) return null;
      return (
        <li className={game.speech}>
          <Avatar name={person.name} />
          <div className={game.bubble}>
            <span className={game.who}>
              <PersonLink personKey={person.key} />
            </span>
            <p>{item.text}</p>
          </div>
        </li>
      );
    }
    case "reply":
      return (
        <li className={game.reply}>
          <span className={styles.visuallyHidden}>You: </span>
          <p>{item.text}</p>
          <span className={game.replyRisk}>{RISK_LABELS[item.risk]}</span>
        </li>
      );
    case "roll":
      return (
        <li className={game.centred}>
          <RollCard roll={item.roll} />
        </li>
      );
    case "effects":
      return (
        <li className={game.centred}>
          <ul className={styles.gains}>
            {item.items.map((effect, index) => (
              <li key={index} className={styles.chip}>
                {effect}
              </li>
            ))}
          </ul>
        </li>
      );
    case "training":
      return (
        <li className={game.wide}>
          <div className={styles.card}>
            <p className={styles.eyebrow}>Training session</p>
            <strong>{item.note}</strong>
            {item.gains.length > 0 ? (
              <ul className={styles.gains}>
                {item.gains.map((gain) => (
                  <li key={gain} className={styles.gain}>
                    ▲ {gain}
                  </li>
                ))}
              </ul>
            ) : (
              <p className={`${styles.muted} ${styles.small}`}>
                No new point yet, but the work adds up.
              </p>
            )}
          </div>
        </li>
      );
    case "match":
      return (
        <li className={game.wide}>
          <MatchSummary save={save} match={item.report} />
        </li>
      );
  }
}

/** The story so far, newest at the bottom. Older entries are above. */
export function Feed({
  save,
  live,
  liveCount,
}: {
  save: Save;
  live?: ReactNode;
  liveCount: number;
}) {
  const box = useRef<HTMLDivElement>(null);
  const total = save.feed.length + liveCount;

  // Like any chat, stay with the newest part: it is what the player is being asked about.
  useEffect(() => {
    const element = box.current;
    if (element) element.scrollTop = element.scrollHeight;
  }, [total, save.phase]);

  return (
    // The story scrolls, so it can be focused and scrolled with the keyboard.
    <div
      ref={box}
      className={game.feed}
      role="log"
      aria-label="Your story"
      aria-live="polite"
      tabIndex={0}
    >
      <ol className={game.items}>
        {save.feed.map((item, index) => (
          <Item key={index} save={save} item={item} />
        ))}
        {live}
      </ol>
    </div>
  );
}
