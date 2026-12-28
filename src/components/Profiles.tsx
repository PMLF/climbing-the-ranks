"use client";

import { createContext, useContext, useState, type ReactNode } from "react";
import { clubCompetitions, clubStaff, clubStanding, peopleAtClub } from "@/game/views";
import { TRAIT_FLAWS, TRAIT_STRENGTHS } from "@/game/people";
import { hashSeed } from "@/game/rng";
import type { PersonRecord, Save } from "@/game/state";
import { planTalk, plannedTalk, talksWith, type Segment, type Talk } from "@/game/story";
import { backstoryOf, bondBetween, bondSentence } from "@/game/characters";
import { whoIs } from "@/game/captaincy";
import { getNation, getTeam, isNation, nationOf, NATIONS } from "@/game/national/nations";
import {
  ABROAD_CLUBS,
  CLUBS,
  clubIn,
  clubsInDivision,
  countryName,
  getClub,
  homeCountry,
  leagueIdOf,
  isAbroad,
  ratingIn,
} from "@/game/world";
import { Badge, Kit } from "./ClubVisuals";
import { ordinal } from "./ordinal";
import { Icon } from "./Icons";
import { Meter } from "./Meter";
import { Popup } from "./Popup";
import styles from "./ui.module.css";

type Target = { kind: "person"; key: string } | { kind: "club"; id: string };

const ProfileContext = createContext<{
  openPerson: (key: string) => void;
  openClub: (id: string) => void;
  nameOf: (key: string) => string;
  describe: (key: string) => string;
} | null>(null);

function useProfiles() {
  const context = useContext(ProfileContext);
  if (!context) throw new Error("Profiles are not available here");
  return context;
}

/** How a person feels about the player, in words. */
export function feelingWord(value: number): string {
  if (value >= 40) return "Close";
  if (value >= 15) return "Friendly";
  if (value > -15) return "Neutral";
  if (value > -40) return "Cool";
  return "Hostile";
}

function avatarColor(name: string): string {
  return `hsl(${hashSeed(name) % 360} 45% 32%)`;
}

export function Avatar({ name, large = false }: { name: string; large?: boolean }) {
  const initials = name
    .split(" ")
    .map((word) => word[0])
    .slice(0, 2)
    .join("");
  return (
    <span
      className={large ? styles.avatarLarge : styles.avatar}
      style={{ ["--avatar" as string]: avatarColor(name) }}
      aria-hidden="true"
    >
      {initials}
    </span>
  );
}

const TALK_LABELS: Record<Talk, string> = {
  "move-in": "Ask her to move in",
  proposal: "Ask her to marry you",
  "break-up": "End the relationship",
  divorce: "Ask for a divorce",
};

/** What the player can decide about their partner. It happens in this week's scene. */
function Relationship({
  save,
  person,
  update,
}: {
  save: Save;
  person: PersonRecord;
  update: (next: Save) => void;
}) {
  const talks = talksWith(save, person.key);
  if (talks.length === 0) return null;
  const planned = plannedTalk(save);
  return (
    <section aria-labelledby="the-two-of-you">
      <h3 id="the-two-of-you" className={styles.sectionTitle}>
        The two of you
      </h3>
      <div className={styles.row}>
        {talks.map((talk) => (
          <button
            key={talk}
            type="button"
            className={styles.buttonSecondary}
            aria-pressed={planned === talk}
            onClick={() => update(planTalk(save, planned === talk ? null : talk))}
          >
            {TALK_LABELS[talk]}
          </button>
        ))}
      </div>
      <p className={styles.muted} role="status">
        {planned ? "You will talk the next time you plan a week." : null}
      </p>
    </section>
  );
}

function PersonProfile({
  save,
  person,
  update,
}: {
  save: Save;
  person: PersonRecord;
  update: (next: Save) => void;
}) {
  const { openClub } = useProfiles();
  const feeling = save.relationships[person.key] ?? 0;
  const club = person.clubId ? getClub(person.clubId) : null;
  const bonds = Object.values(save.people).flatMap((other) => {
    const bond = bondBetween(person, other, save.peopleSeed);
    return bond ? [bondSentence(bond, other.name)] : [];
  });
  return (
    <>
      <p>{backstoryOf(person, save.peopleSeed)}</p>
      <dl className={styles.facts}>
        <dt>Age</dt>
        <dd>{person.age}</dd>
        <dt>From</dt>
        <dd>{person.nationality}</dd>
        {club ? (
          <>
            <dt>Club</dt>
            <dd>
              <button type="button" className={styles.linkButton} onClick={() => openClub(club.id)}>
                {club.name}
              </button>
            </dd>
          </>
        ) : null}
        <dt>Character</dt>
        <dd>
          {TRAIT_STRENGTHS[person.traitMain]}, {TRAIT_FLAWS[person.traitSecond].toLowerCase()}
        </dd>
      </dl>
      <Meter
        label="Towards you"
        value={feeling + 100}
        max={200}
        tone={feeling >= 15 ? "good" : feeling <= -15 ? "bad" : "info"}
        text={feelingWord(feeling)}
      />
      <Relationship save={save} person={person} update={update} />
      {bonds.length > 0 ? (
        <ul className={styles.list}>
          {bonds.map((sentence) => (
            <li key={sentence}>{sentence}</li>
          ))}
        </ul>
      ) : null}
    </>
  );
}

function NationProfile({ save, nationId }: { save: Save; nationId: string }) {
  const nation = getNation(nationId);
  const yours = nationOf(save.player.nationality).id === nationId;
  const best = Math.max(...NATIONS.map((entry) => entry.rating));
  const rank = NATIONS.filter((entry) => entry.rating > nation.rating).length + 1;
  return (
    <>
      <div className={styles.row}>
        <Kit club={nation} size={72} />
        <Kit club={nation} worn={nation.away} size={72} />
        {yours ? <span className={styles.chipAccent}>Your country</span> : null}
      </div>
      <Meter
        label="Squad"
        value={nation.rating}
        max={best}
        tone="info"
        text={`${rank}${ordinal(rank)} strongest of ${NATIONS.length}`}
      />
    </>
  );
}

function ClubProfile({ save, clubId }: { save: Save; clubId: string }) {
  const { openPerson } = useProfiles();
  const club = clubIn(save.clubStates, clubId);
  const standing = clubStanding(save, clubId);
  const rivals = isAbroad(club)
    ? []
    : clubsInDivision(homeCountry(club).id, club.division, save.clubStates)
        .filter((entry) => leagueIdOf(entry) === leagueIdOf(club))
        .sort((a, b) => b.rating - a.rating);
  const strengthRank = rivals.findIndex((entry) => entry.id === clubId) + 1;
  const best = Math.max(
    ...[...CLUBS, ...ABROAD_CLUBS].map((entry) => ratingIn(save.clubStates, entry.id)),
  );
  const known = peopleAtClub(save, clubId).filter((person) => person.status !== "retired");
  const staff = clubStaff(save, clubId);
  const yours = save.clubId === clubId;
  const history = save.clubs.filter((spell) => spell.clubId === clubId);
  return (
    <>
      <div className={styles.row}>
        <Kit club={club} size={72} />
        <Kit club={club} worn={club.away} size={72} />
        {yours ? <span className={styles.chipAccent}>Your club</span> : null}
      </div>
      <dl className={styles.facts}>
        {standing ? (
          <>
            <dt>League</dt>
            <dd>{standing.division}</dd>
            <dt>Position</dt>
            <dd>
              {standing.position} of {standing.clubs}
              {standing.played > 0 ? ` (${standing.points} pts)` : " (season not started)"}
            </dd>
          </>
        ) : null}
        <dt>Manager</dt>
        <dd>{staff.manager}</dd>
        <dt>Captain</dt>
        <dd>{staff.captain}</dd>
        <dt>Competitions</dt>
        <dd>{clubCompetitions(save, clubId).join(", ")}</dd>
        {history.length > 0 && !yours ? (
          <>
            <dt>You</dt>
            <dd>Played here before</dd>
          </>
        ) : null}
      </dl>
      <Meter
        label="Squad"
        value={club.rating}
        max={best}
        tone="info"
        text={
          strengthRank > 0
            ? `${strengthRank}${ordinal(strengthRank)} strongest of ${rivals.length} in the league`
            : ""
        }
      />
      {known.length === 0 ? null : (
        <>
          <h3 className={styles.sectionTitle}>People you know here</h3>
          <ul className={styles.list}>
            {known.map((person) => (
              <li key={person.key}>
                <button
                  type="button"
                  className={styles.linkButton}
                  onClick={() => openPerson(person.key)}
                >
                  {person.name}
                </button>{" "}
                <span className={styles.muted}>({whoIs(save, person)})</span>
              </li>
            ))}
          </ul>
        </>
      )}
    </>
  );
}

/**
 * Lets any name on the screen open that person's or club's profile. Wrap the game screen in
 * this, then use `Segments`, `PersonChip` and `ClubChip` for names.
 */
export function ProfileProvider({
  save,
  update,
  children,
}: {
  save: Save;
  update: (next: Save) => void;
  children: ReactNode;
}) {
  const [target, setTarget] = useState<Target | null>(null);
  const person = target?.kind === "person" ? save.people[target.key] : undefined;
  const club = target?.kind === "club" ? getTeam(target.id) : undefined;
  const title = person?.name ?? club?.name ?? "";
  const subtitle = person
    ? whoIs(save, person)
    : club
      ? isNation(club.id)
        ? "National team"
        : countryName(getClub(club.id).country)
      : undefined;

  return (
    <ProfileContext.Provider
      value={{
        openPerson: (key) => setTarget({ kind: "person", key }),
        openClub: (id) => setTarget({ kind: "club", id }),
        nameOf: (key) => save.people[key]?.name ?? "Someone",
        describe: (key) => {
          const found = save.people[key];
          return found ? whoIs(save, found) : "";
        },
      }}
    >
      {children}
      <Popup
        open={Boolean(person ?? club)}
        label={`Profile: ${title}`}
        media={
          person ? (
            <Avatar name={person.name} large />
          ) : club ? (
            <Badge club={club} size={48} />
          ) : null
        }
        title={title}
        subtitle={subtitle}
        onClose={() => setTarget(null)}
      >
        {person ? <PersonProfile save={save} person={person} update={update} /> : null}
        {club && isNation(club.id) ? <NationProfile save={save} nationId={club.id} /> : null}
        {club && !isNation(club.id) ? <ClubProfile save={save} clubId={club.id} /> : null}
      </Popup>
    </ProfileContext.Provider>
  );
}

/**
 * Text with names turned into buttons that open profiles. The first time someone is
 * mentioned, who they are follows their name.
 */
export function Segments({ segments }: { segments: Segment[] }) {
  const { openPerson, openClub, describe } = useProfiles();
  return (
    <>
      {segments.map((segment, index) => {
        if (segment.type === "person") {
          const first = segments.findIndex((s) => s.type === "person" && s.key === segment.key);
          const next = segments[index + 1]?.text ?? "";
          // Nothing fits between a name and what is his: “Ana, your agent's car” is another car.
          const owns = /^['’]s\b/.test(next);
          const description = first === index && !owns ? describe(segment.key) : "";
          // Close the aside with a comma unless punctuation already follows.
          const close = next && !/^\s*[.,;:!?)”’']/.test(next) ? "," : "";
          return (
            <span key={index}>
              <button
                type="button"
                className={styles.linkButton}
                onClick={() => openPerson(segment.key)}
              >
                {segment.text}
              </button>
              {description ? `, ${description}${close}` : ""}
            </span>
          );
        }
        if (segment.type === "club") {
          return (
            <button
              key={index}
              type="button"
              className={styles.linkButton}
              onClick={() => openClub(segment.id)}
            >
              {segment.text}
            </button>
          );
        }
        return <span key={index}>{segment.text}</span>;
      })}
    </>
  );
}

/** What somebody makes of the player. Only those who have made up their mind stand out. */
function Feeling({ value }: { value: number }) {
  const word = feelingWord(value);
  const known = word !== feelingWord(0);
  const tone = known ? (value > 0 ? styles.tier_success : styles.tier_disaster) : styles.muted;
  const face = known ? (value > 0 ? "happy" : "unhappy") : "neutral";
  return (
    <span className={`${styles.feeling} ${tone}`} title={word}>
      <Icon name={face} size={26} />
      <span className={styles.visuallyHidden}>{word}</span>
    </span>
  );
}

/** Someone you know, as a row: tap to see who they are. */
export function PersonRow({ save, personKey }: { save: Save; personKey: string }) {
  const { openPerson } = useProfiles();
  const person = save.people[personKey];
  if (!person) return null;
  return (
    <button type="button" className={styles.person} onClick={() => openPerson(person.key)}>
      <Avatar name={person.name} />
      <span className={styles.personText}>
        <span className={styles.personName}>{person.name}</span>
        <span className={`${styles.muted} ${styles.small}`}>{whoIs(save, person)}</span>
      </span>
      <Feeling value={save.relationships[person.key] ?? 0} />
    </button>
  );
}

/** A club name, optionally with its badge: tapping opens the profile. */
export function ClubLink({ clubId, badge = true }: { clubId: string; badge?: boolean }) {
  const { openClub } = useProfiles();
  const club = getTeam(clubId);
  return (
    <button
      type="button"
      className={`${styles.nameButton} ${styles.clubCell}`}
      onClick={() => openClub(club.id)}
    >
      {badge ? <Badge club={club} size={18} /> : null}
      {club.name}
    </button>
  );
}

/** A person's name, which opens their profile, usually followed by who they are. */
export function PersonName({
  personKey,
  described = true,
}: {
  personKey: string;
  described?: boolean;
}) {
  const { openPerson, nameOf, describe } = useProfiles();
  return (
    <>
      <button type="button" className={styles.nameButton} onClick={() => openPerson(personKey)}>
        {nameOf(personKey)}
      </button>
      {described ? <span className={styles.muted}>, {describe(personKey)}</span> : null}
    </>
  );
}
