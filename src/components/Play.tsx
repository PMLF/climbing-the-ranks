"use client";

import Link from "next/link";
import { useState } from "react";
import { weekPreview } from "@/game/game";
import { getClub } from "@/game/world";
import { Badge } from "./ClubVisuals";
import { Composer } from "./Composer";
import { Feed } from "./Feed";
import { LiveLines, MatchBar, useLiveMatch } from "./LiveMatch";
import { ProfileProvider } from "./Profiles";
import { ClubBoard, PeopleList, PlayerCard } from "./Sidebar";
import { useSave } from "./useSave";
import game from "./game.module.css";
import styles from "./ui.module.css";

const TABS = [
  { id: "story", label: "Story" },
  { id: "me", label: "Me" },
  { id: "people", label: "People" },
  { id: "club", label: "Club" },
] as const;
type Tab = (typeof TABS)[number]["id"];

export function Play() {
  const { save, update, storageFailed } = useSave();
  const [tab, setTab] = useState<Tab>("story");
  const live = useLiveMatch(save);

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
  const shown = (visible: boolean) => (visible ? "" : game.hidden);

  return (
    <ProfileProvider save={save}>
      <main id="main" className={game.game} style={{ ["--club" as string]: club.colors.primary }}>
        <header className={game.header}>
          <Badge club={club} size={40} />
          <div className={game.headerText}>
            <h1 className={game.headerName} style={{ margin: 0, fontSize: "var(--text-base)" }}>
              {club.name}
            </h1>
            <span className={game.headerMeta}>
              {save.preseason !== null
                ? "Pre-season"
                : `Week ${Math.min(save.week, 40)} · ${preview.date}`}
              {save.preseason === null && preview.transferWindow ? " · Transfer window" : ""}
            </span>
          </div>
          <Link className={game.menu} href="/">
            Menu
          </Link>
        </header>

        <nav className={game.tabs} aria-label="Sections">
          {TABS.map((entry) => (
            <button
              key={entry.id}
              type="button"
              className={game.tab}
              aria-pressed={tab === entry.id}
              onClick={() => setTab(entry.id)}
            >
              {entry.label}
            </button>
          ))}
        </nav>

        {storageFailed ? (
          <p className={styles.error} role="alert">
            Your browser could not save this game. Progress will be lost if you close the page.
          </p>
        ) : null}

        <div className={game.columns}>
          <div className={`${game.side} ${game.left} ${shown(tab === "me" || tab === "people")}`}>
            <div className={tab === "people" ? game.hidden : ""}>
              <PlayerCard save={save} />
            </div>
            <PeopleList save={save} />
          </div>
          <div className={`${game.centre} ${shown(tab === "story")}`}>
            {live && live.view.state.kickedOff ? <MatchBar live={live} /> : null}
            <Feed
              save={save}
              live={live && live.view.state.kickedOff ? <LiveLines live={live} /> : undefined}
              liveCount={live?.lines.length ?? 0}
            />
            <Composer save={save} update={update} live={live} />
          </div>
          <div className={`${game.side} ${game.right} ${shown(tab === "club")}`}>
            <ClubBoard save={save} />
          </div>
        </div>
      </main>
    </ProfileProvider>
  );
}
