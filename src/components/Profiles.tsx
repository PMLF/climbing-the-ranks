"use client";

import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { clubCompetitions, clubStanding, peopleAtClub } from "@/game/game";
import { ROLE_LABELS, TRAIT_FLAWS, TRAIT_STRENGTHS, type Role } from "@/game/people";
import { hashSeed } from "@/game/rng";
import type { PersonRecord, Save } from "@/game/state";
import type { Segment } from "@/game/story";
import { backstoryOf, bondBetween, bondSentence, describePerson } from "@/game/characters";
import { CLUBS, clubsInDivision, getClub, getCountry } from "@/game/world";
import { Badge, Kit } from "./ClubVisuals";
import { Meter } from "./Meter";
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

function PersonProfile({ save, person }: { save: Save; person: PersonRecord }) {
  const { openClub } = useProfiles();
  const feeling = save.relationships[person.key] ?? 0;
  const club = person.clubId ? getClub(person.clubId) : null;
  const bonds = Object.values(save.people).flatMap((other) => {
    const bond = bondBetween(person, other);
    return bond ? [bondSentence(bond, other.name)] : [];
  });
  return (
    <>
      <div className={styles.profileHead}>
        <Avatar name={person.name} large />
        <div>
          <h3>{person.name}</h3>
          <p className={styles.muted}>{describePerson(person, save.clubId)}</p>
        </div>
      </div>
      <p>{backstoryOf(person)}</p>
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

function ClubProfile({ save, clubId }: { save: Save; clubId: string }) {
  const { openPerson } = useProfiles();
  const club = getClub(clubId);
  const standing = clubStanding(save, clubId);
  const rivals = clubsInDivision(club.country, club.division).sort((a, b) => b.rating - a.rating);
  const strengthRank = rivals.findIndex((entry) => entry.id === clubId) + 1;
  const best = Math.max(...CLUBS.map((entry) => entry.rating));
  const known = peopleAtClub(save, clubId);
  const yours = save.clubId === clubId;
  const history = save.clubs.filter((spell) => spell.clubId === clubId);
  return (
    <>
      <div className={styles.profileHead}>
        <Badge club={club} size={72} />
        <Kit club={club} size={72} />
        <div>
          <h3>{club.name}</h3>
          <p className={styles.muted}>
            {getCountry(club.country).name}
            {yours ? " · your club" : ""}
          </p>
        </div>
      </div>
      <dl className={styles.facts}>
        <dt>League</dt>
        <dd>{standing.division}</dd>
        <dt>Position</dt>
        <dd>
          {standing.position} of {standing.clubs}
          {standing.played > 0 ? ` (${standing.points} pts)` : " (season not started)"}
        </dd>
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
        label={`Level, ${strengthRank} of ${rivals.length} in the league`}
        value={club.rating}
        max={best}
        tone="info"
        text={`${club.rating}`}
      />
      <h3 className={styles.sectionTitle}>People you know here</h3>
      {known.length === 0 ? (
        <p className={styles.muted}>You have not met anyone here yet.</p>
      ) : (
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
              <span className={styles.muted}>({ROLE_LABELS[person.role as Role]})</span>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

/**
 * Lets any name on the screen open that person's or club's profile. Wrap the game screen in
 * this, then use `Segments`, `PersonChip` and `ClubChip` for names.
 */
export function ProfileProvider({ save, children }: { save: Save; children: ReactNode }) {
  const [target, setTarget] = useState<Target | null>(null);
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (target && !dialog.open) dialog.showModal();
    if (!target && dialog.open) dialog.close();
  }, [target]);

  const person = target?.kind === "person" ? save.people[target.key] : undefined;
  const title = person
    ? person.name
    : target?.kind === "club"
      ? getClub(target.id).name
      : "Profile";
  return (
    <ProfileContext.Provider
      value={{
        openPerson: (key) => setTarget({ kind: "person", key }),
        openClub: (id) => setTarget({ kind: "club", id }),
        nameOf: (key) => save.people[key]?.name ?? "Someone",
        describe: (key) => {
          const found = save.people[key];
          return found ? describePerson(found, save.clubId) : "";
        },
      }}
    >
      {children}
      <dialog
        ref={ref}
        className={styles.dialog}
        aria-label={`Profile: ${title}`}
        onClose={() => setTarget(null)}
      >
        <div className={styles.dialogHead}>
          <button type="button" className={styles.buttonSecondary} onClick={() => setTarget(null)}>
            Close
          </button>
        </div>
        {person ? <PersonProfile save={save} person={person} /> : null}
        {target?.kind === "club" ? <ClubProfile save={save} clubId={target.id} /> : null}
      </dialog>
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
          const description = first === index ? describe(segment.key) : "";
          const next = segments[index + 1]?.text ?? "";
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
        <span className={`${styles.muted} ${styles.small}`}>
          {describePerson(person, save.clubId)}
        </span>
      </span>
      <span className={`${styles.muted} ${styles.small}`}>
        {feelingWord(save.relationships[person.key] ?? 0)}
      </span>
    </button>
  );
}

/** A club name, optionally with its badge: tapping opens the profile. */
export function ClubLink({ clubId, badge = true }: { clubId: string; badge?: boolean }) {
  const { openClub } = useProfiles();
  const club = getClub(clubId);
  return (
    <button
      type="button"
      className={`${styles.linkButton} ${styles.clubCell}`}
      onClick={() => openClub(club.id)}
    >
      {badge ? <Badge club={club} size={18} /> : null}
      {club.name}
    </button>
  );
}

/** A person's name, which opens their profile, followed by who they are. */
export function PersonName({ personKey }: { personKey: string }) {
  const { openPerson, nameOf, describe } = useProfiles();
  return (
    <>
      <button type="button" className={styles.linkButton} onClick={() => openPerson(personKey)}>
        {nameOf(personKey)}
      </button>
      <span className={styles.muted}>, {describe(personKey)}</span>
    </>
  );
}
