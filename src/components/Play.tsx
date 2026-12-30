"use client";

import Link from "next/link";
import { useState } from "react";
import { SEASON_WEEKS } from "@/game/calendar";
import { weekPreview } from "@/game/game";
import { getClub } from "@/game/world";
import { Badge } from "./ClubVisuals";
import { Celebration, useCelebration } from "./Celebration";
import { Composer, type Played } from "./Composer";
import { Feed } from "./Feed";
import { Icon } from "./Icons";
import { LeaguePlace } from "./LeaguePlace";
import { useLiveMatch } from "./LiveMatch";
import { LiveMatchCard } from "./MatchCard";
import { MatchMoment } from "./MatchMoment";
import { ProfileProvider } from "./Profiles";
import { CupRuns, LeagueTable, NationalTeam, News, PeopleList, PlayerCard } from "./Sidebar";
import { useReveal } from "./useReveal";
import { useSave } from "./useSave";
import { useMatchSound } from "./useSound";
import game from "./game.module.css";
import styles from "./ui.module.css";

const TABS = [
  { id: "story", label: "Story", icon: "story" },
  { id: "you", label: "You", icon: "you" },
  { id: "people", label: "People", icon: "people" },
  { id: "club", label: "Club", icon: "club" },
] as const;
type Tab = (typeof TABS)[number]["id"];

const LEFT = [
  { id: "you", label: "You" },
  { id: "people", label: "People" },
] as const;
const RIGHT = [
  { id: "table", label: "Table" },
  { id: "cups", label: "Cups" },
  { id: "country", label: "Country" },
  { id: "news", label: "News" },
] as const;

function RailTabs<T extends string>({
  items,
  value,
  onChange,
  label,
}: {
  items: readonly { id: T; label: string }[];
  value: T;
  onChange: (id: T) => void;
  label: string;
}) {
  return (
    <nav className={game.railTabs} aria-label={label}>
      {items.map((item) => (
        <button
          key={item.id}
          type="button"
          className={game.railTab}
          aria-pressed={value === item.id}
          onClick={() => onChange(item.id)}
        >
          {item.label}
        </button>
      ))}
    </nav>
  );
}

export function Play() {
  const { save, update, stored } = useSave();
  const [tab, setTab] = useState<Tab>("story");
  const [left, setLeft] = useState<(typeof LEFT)[number]["id"]>("you");
  const [right, setRight] = useState<(typeof RIGHT)[number]["id"]>("table");
  const [played, setPlayed] = useState<Played | null>(null);
  const live = useLiveMatch(save, played !== null);
  useMatchSound(save, live, played !== null);
  const { hidden, revealing, revealAll } = useReveal(save);
  const won = useCelebration(save, hidden);

  if (save === undefined)
    return (
      <main id="main" className={styles.page}>
        <p>Loading your career…</p>
      </main>
    );
  if (save === null) {
    return (
      <main id="main" className={styles.page}>
        <h1 className={styles.title}>No career found</h1>
        <p className={styles.lead}>Start a new career to begin.</p>
        <Link className={styles.button} href="/new">
          New career
        </Link>
      </main>
    );
  }

  const club = getClub(save.clubId);
  const preview = weekPreview(save);
  const [day, year] = preview.date.split(/ (?=\d{4}$)/);

  function choose(next: Tab) {
    setTab(next);
    if (next === "you" || next === "people") setLeft(next);
  }

  return (
    <ProfileProvider save={save} update={update}>
      <main id="main" className={game.game}>
        <header className={game.top}>
          <Badge club={club} size={36} />
          <div className={game.topText}>
            <h1 className={game.club}>{club.name}</h1>
            <span className={game.date}>
              {save.preseason !== null ? (
                "Pre-season"
              ) : save.national.camp ? (
                `International break · ${save.player.nationality}`
              ) : (
                <>
                  Week {Math.min(save.week, SEASON_WEEKS)}
                  <span className={game.wide}> of {SEASON_WEEKS}</span> · {day}
                  <span className={game.wide}> {year}</span>
                </>
              )}
              {save.preseason === null && preview.transferWindow ? " · Transfer window" : ""}
            </span>
          </div>
          <LeaguePlace
            save={save}
            onOpen={() => {
              choose("club");
              setRight("table");
            }}
          />
          <Link className={game.menu} href="/">
            Menu
          </Link>
        </header>

        <aside
          aria-label="You and the people around you"
          className={`${game.rail} ${game.left} ${tab === "you" || tab === "people" ? "" : game.hidden}`}
        >
          <div className={game.brand}>
            <span className={game.brandMark}>
              <Icon name="mark" />
            </span>
            Climbing the Ranks
          </div>
          <RailTabs items={LEFT} value={left} onChange={setLeft} label="About you" />
          <div className={game.railBody} role="group" aria-label="Details about you" tabIndex={0}>
            <div key={left} className={game.turn}>
              {left === "you" ? (
                <PlayerCard save={save} update={update} />
              ) : (
                <PeopleList save={save} />
              )}
            </div>
          </div>
        </aside>

        <div className={`${game.centre} ${tab === "story" ? "" : game.hidden}`}>
          {stored !== "stored" ? (
            <p className={styles.error} role="alert">
              {stored === "visit"
                ? "Your browser could not save this game. Progress will be lost if you close the page."
                : "Something went wrong with that step, so it was not kept. Your career is as it was before it."}
            </p>
          ) : null}
          <Feed
            save={save}
            hidden={hidden}
            onRevealAll={revealAll}
            onWatch={won.watch}
            live={
              live && !revealing ? (
                <LiveMatchCard save={save} live={live} update={update} />
              ) : undefined
            }
            liveKey={live ? `${live.view.state.fixtureId}-${live.lines.length}-${revealing}` : ""}
          />
          <Composer save={save} update={update} live={live} ready={!revealing} onPlay={setPlayed} />
        </div>

        <aside
          aria-label="Your club and the world"
          className={`${game.rail} ${game.right} ${tab === "club" ? "" : game.hidden}`}
        >
          <RailTabs items={RIGHT} value={right} onChange={setRight} label="Your club's world" />
          <div
            className={game.railBody}
            role="group"
            aria-label="Details about your club"
            tabIndex={0}
          >
            <div key={right} className={game.turn}>
              {right === "table" ? <LeagueTable save={save} /> : null}
              {right === "cups" ? <CupRuns save={save} /> : null}
              {right === "country" ? <NationalTeam save={save} /> : null}
              {right === "news" ? <News save={save} /> : null}
            </div>
          </div>
        </aside>

        <nav className={game.tabs} aria-label="Sections" data-at={tab}>
          {TABS.map((entry) => (
            <button
              key={entry.id}
              type="button"
              className={game.tab}
              aria-pressed={tab === entry.id}
              onClick={() => choose(entry.id)}
            >
              <Icon name={entry.icon} size={20} />
              {entry.label}
            </button>
          ))}
        </nav>
        {won.showing && !played ? (
          <Celebration key={won.key} save={save} honour={won.showing} onDone={won.done} />
        ) : null}
        {played ? (
          <MatchMoment {...played} update={update} onClose={() => setPlayed(null)} />
        ) : null}
      </main>
    </ProfileProvider>
  );
}
