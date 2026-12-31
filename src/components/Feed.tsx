"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import type { Honour } from "@/game/honours";
import type { FeedItem, Save } from "@/game/state";
import { getClub } from "@/game/world";
import { Badge, Kit } from "./ClubVisuals";
import { HonourCard } from "./HonourCard";
import { Icon } from "./Icons";
import { RollLine } from "./Dice";
import { SIGNING_WORDS, SigningPicture, type Signing } from "./cards/SigningPicture";
import { ShareButton } from "./ShareButton";
import { MatchSummary } from "./MatchCard";
import { Avatar, ClubLink, PersonName, Segments } from "./Profiles";
import { RankingCard } from "./World";
import game from "./game.module.css";
import styles from "./ui.module.css";

/** Someone the player knows changing clubs, or stopping altogether. */
function TransferCard({
  save,
  move,
}: {
  save: Save;
  move: Extract<FeedItem, { type: "transfer" }>;
}) {
  const person = save.people[move.who];
  if (!person) return null;
  return (
    <div className={game.transfer}>
      <div className={game.transferSide}>
        <Avatar name={person.name} />
        <div className={game.transferText}>
          <PersonName personKey={person.key} described={false} />
          <span className={`${styles.muted} ${styles.small}`}>{move.label}</span>
        </div>
      </div>
      {move.to ? (
        <>
          <span className={game.transferArrow}>
            <Icon name="arrow" size={22} />
            <span className={styles.visuallyHidden}> joins </span>
          </span>
          <div className={game.transferSide}>
            <span aria-hidden="true">
              <Badge club={getClub(move.to)} size={32} />
            </span>
            <div className={game.transferText}>
              <ClubLink clubId={move.to} badge={false} />
            </div>
          </div>
        </>
      ) : (
        <span className={`${game.transferEnd} ${styles.muted}`}>Retires</span>
      )}
    </div>
  );
}

/** The player at a new club, with the number he has just taken. */
function SigningCard({ save, signing }: { save: Save; signing: Signing }) {
  const to = getClub(signing.to);
  return (
    <div className={game.signing}>
      <Kit club={to} number={signing.shirt} size={64} />
      <div className={game.transferText}>
        <span className={`${styles.muted} ${styles.small}`}>{SIGNING_WORDS[signing.how]}</span>
        <strong>
          <ClubLink clubId={to.id} badge={false} />
        </strong>
      </div>
      <ShareButton label={`Share the move to ${to.name}`} name="move">
        <SigningPicture save={save} signing={signing} />
      </ShareButton>
    </div>
  );
}

const CHANGE_ICONS = { Morale: "happy", Reputation: "star" } as const;

/** One thing a choice changed: a picture and a number where that says it, else the words. */
function Change({ text }: { text: string }) {
  const good = / \+\d|thinks more of you/.test(text);
  const bad = / [-−]\d|thinks less of you|^Injured/.test(text);
  const [, what, amount] = /^(Morale|Reputation) (\S+)$/.exec(text) ?? [];
  const [, name] = /^([^,]+),.* thinks (?:more|less) of you$/.exec(text) ?? [];
  return (
    <li className={good ? game.effectGood : bad ? game.effectBad : undefined} title={text}>
      {what ? (
        <>
          <Icon name={CHANGE_ICONS[what as keyof typeof CHANGE_ICONS]} size={16} />
          <span className={styles.visuallyHidden}>{what} </span>
          {amount}
        </>
      ) : name ? (
        <>
          <Icon name={good ? "happy" : "unhappy"} size={16} />
          {name}
          <span className={styles.visuallyHidden}> thinks {good ? "more" : "less"} of you</span>
        </>
      ) : (
        text
      )}
    </li>
  );
}

function Item({
  save,
  item,
  onWatch,
}: {
  save: Save;
  item: FeedItem;
  onWatch?: (honour: Honour) => void;
}) {
  switch (item.type) {
    case "divider":
      return <div className={game.divider}>{item.text}</div>;
    case "title":
      return <h2 className={game.sceneTitle}>{item.text}</h2>;
    case "because":
      return (
        <p className={game.because}>
          Because you chose “{item.choice}”, {item.when}
        </p>
      );
    case "open":
      return (
        <div className={game.open}>
          <span className={game.openIcon}>
            <Icon name={item.kind} size={22} />
          </span>
          <p>
            {item.kind === "chapter" ? <span className={game.openWhen}>Next week </span> : null}
            {item.text}
          </p>
        </div>
      );
    case "narration":
      return (
        <div className={game.narration}>
          <Segments segments={item.segments} />
        </div>
      );
    case "speech": {
      const person = save.people[item.who];
      if (!person) return null;
      return (
        <div className={game.speech}>
          <Avatar name={person.name} />
          <div>
            <span className={game.who}>
              <PersonName personKey={person.key} />
            </span>
            <p className={game.bubble}>{item.text}</p>
          </div>
        </div>
      );
    }
    case "reply":
      return (
        <div className={game.reply}>
          <span className={styles.visuallyHidden}>You: </span>
          {item.text}
        </div>
      );
    case "roll":
      return <RollLine roll={item.roll} />;
    case "effects":
      return (
        <ul className={game.effects} aria-label="What it changed">
          {item.items.map((text) => (
            <Change key={text} text={text} />
          ))}
        </ul>
      );
    case "training":
      return (
        <div className={game.training}>
          <Icon name="training" />
          <span className={styles.visuallyHidden}>Training: </span>
          <strong>{item.note}</strong>
          {item.gains.map((gain) => (
            <span key={gain} className={game.gain}>
              ▲ {gain}
            </span>
          ))}
        </div>
      );
    case "match":
      return <MatchSummary save={save} match={item.report} />;
    case "transfer":
      return <TransferCard save={save} move={item} />;
    case "signing":
      return <SigningCard save={save} signing={item} />;
    case "ranking":
      return <RankingCard item={item} />;
    case "honour":
      return <HonourCard honour={item} onWatch={onWatch && (() => onWatch(item))} />;
  }
}

/**
 * The story so far, newest at the bottom. New entries slide in one after another; a tap
 * (or Enter) shows the rest at once.
 */
export function Feed({
  save,
  hidden,
  onRevealAll,
  onWatch,
  live,
  liveKey,
}: {
  save: Save;
  /** How many of the newest entries have not appeared yet. */
  hidden: number;
  onRevealAll: () => void;
  /** Shows again how something was won. */
  onWatch?: (honour: Honour) => void;
  live?: ReactNode;
  liveKey: string;
}) {
  const box = useRef<HTMLDivElement>(null);
  // Entries that were already there when the screen opened do not animate.
  const [opened] = useState(save.feedTotal);
  const first = save.feedTotal - save.feed.length;
  const visible = save.feed.slice(0, Math.max(0, save.feed.length - hidden));

  // Like any chat, stay with the newest part: it is what the player is being asked about.
  useEffect(() => {
    const element = box.current;
    if (element) element.scrollTop = element.scrollHeight;
  }, [visible.length, save.phase, liveKey]);

  // The question below can grow (a match decision appearing), which shrinks this area.
  useEffect(() => {
    const element = box.current;
    if (!element || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(() => {
      element.scrollTop = element.scrollHeight;
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  return (
    // The story scrolls, so it can be focused and scrolled with the keyboard.
    <div
      ref={box}
      className={game.feed}
      role="log"
      aria-label="Your story"
      aria-live="polite"
      tabIndex={0}
      onClick={hidden > 0 ? onRevealAll : undefined}
      onKeyDown={(event) => {
        if (hidden > 0 && event.key === "Enter") onRevealAll();
      }}
    >
      <ol className={game.items}>
        {visible.map((item, index) => (
          <li key={first + index} className={first + index >= opened ? game.arrive : undefined}>
            <Item save={save} item={item} onWatch={onWatch} />
          </li>
        ))}
        {live ? <li className={game.arrive}>{live}</li> : null}
      </ol>
    </div>
  );
}
