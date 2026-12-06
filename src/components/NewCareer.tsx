"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState, type FormEvent } from "react";
import { newGame } from "@/game/game";
import { clubChoices, clubOffers } from "@/game/offers";
import { NATIONALITIES } from "@/game/people";
import {
  ATTRIBUTES,
  ATTRIBUTE_NAMES,
  BACKGROUNDS,
  FLAWS,
  POINTS_TO_SPEND,
  POSITIONS,
  POSITION_NAMES,
  STRENGTHS,
  emptyPoints,
  spentPoints,
  validateCreation,
  type Attribute,
  type Attributes,
  type Position,
} from "@/game/player";
import { getClub } from "@/game/world";
import { storeSave } from "@/game/storage";
import styles from "./ui.module.css";

export function NewCareer() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [nationality, setNationality] = useState("Portugal");
  const [position, setPosition] = useState<Position>("CM");
  const [backgroundId, setBackgroundId] = useState(BACKGROUNDS[0]?.id ?? "");
  const [strengthId, setStrengthId] = useState(STRENGTHS[0]?.id ?? "");
  const [flawId, setFlawId] = useState(FLAWS[0]?.id ?? "");
  const [points, setPoints] = useState<Attributes>(emptyPoints());
  const [clubId, setClubId] = useState("");
  const [browse, setBrowse] = useState(false);
  const [problems, setProblems] = useState<string[]>([]);

  const left = POINTS_TO_SPEND - spentPoints(points);
  const offers = useMemo(
    () => clubOffers(name, nationality, position),
    [name, nationality, position],
  );
  const groups = useMemo(() => clubChoices(), []);

  function change(attribute: Attribute, delta: number) {
    setPoints((current) => ({ ...current, [attribute]: Math.max(0, current[attribute] + delta) }));
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    const choices = { name, nationality, position, backgroundId, strengthId, flawId, points };
    const found = validateCreation(choices);
    if (!clubId) found.push("Choose your first club.");
    setProblems(found);
    if (found.length > 0) return;
    const seed = crypto.getRandomValues(new Uint32Array(1))[0] ?? 1;
    const save = newGame(choices, clubId, seed);
    if (!storeSave(save)) {
      setProblems([
        "Your browser would not let the game save. Check that site data is allowed, then try again.",
      ]);
      return;
    }
    router.push("/play");
  }

  return (
    <main id="main" className={styles.page}>
      <h1 className={styles.title}>New career</h1>
      <p className={styles.lead}>You are 17. Everything is ahead of you.</p>
      <form onSubmit={submit} className={styles.stack} noValidate>
        {problems.length > 0 ? (
          <div role="alert" className={styles.error}>
            <p>Please fix this:</p>
            <ul className={styles.list}>
              {problems.map((p) => (
                <li key={p}>{p}</li>
              ))}
            </ul>
          </div>
        ) : null}

        <div className={styles.field}>
          <label htmlFor="name">Name</label>
          <input
            id="name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            autoComplete="off"
            maxLength={40}
          />
        </div>
        <div className={styles.field}>
          <label htmlFor="nationality">Nationality</label>
          <select
            id="nationality"
            value={nationality}
            onChange={(e) => setNationality(e.target.value)}
          >
            {NATIONALITIES.map((entry) => (
              <option key={entry} value={entry}>
                {entry}
              </option>
            ))}
          </select>
        </div>
        <div className={styles.field}>
          <label htmlFor="position">Position</label>
          <select
            id="position"
            value={position}
            onChange={(e) => setPosition(e.target.value as Position)}
          >
            {POSITIONS.map((entry) => (
              <option key={entry} value={entry}>
                {entry}: {POSITION_NAMES[entry]}
              </option>
            ))}
          </select>
        </div>

        <fieldset className={styles.fieldset}>
          <legend>Background</legend>
          {BACKGROUNDS.map((entry) => (
            <label key={entry.id} className={styles.choice}>
              <input
                type="radio"
                name="background"
                checked={backgroundId === entry.id}
                onChange={() => setBackgroundId(entry.id)}
              />
              <span>
                {entry.label} <span className={styles.muted}>({entry.description})</span>
              </span>
            </label>
          ))}
        </fieldset>
        <fieldset className={styles.fieldset}>
          <legend>Strength</legend>
          {STRENGTHS.map((entry) => (
            <label key={entry.id} className={styles.choice}>
              <input
                type="radio"
                name="strength"
                checked={strengthId === entry.id}
                onChange={() => setStrengthId(entry.id)}
              />
              <span>
                {entry.label} <span className={styles.muted}>({entry.description})</span>
              </span>
            </label>
          ))}
        </fieldset>
        <fieldset className={styles.fieldset}>
          <legend>Flaw</legend>
          {FLAWS.map((entry) => (
            <label key={entry.id} className={styles.choice}>
              <input
                type="radio"
                name="flaw"
                checked={flawId === entry.id}
                onChange={() => setFlawId(entry.id)}
              />
              <span>
                {entry.label} <span className={styles.muted}>({entry.description})</span>
              </span>
            </label>
          ))}
        </fieldset>

        <fieldset className={styles.fieldset}>
          <legend>Attributes: {left} points left</legend>
          {ATTRIBUTES.map((attribute) => (
            <div key={attribute} className={styles.points}>
              <span id={`label-${attribute}`}>{ATTRIBUTE_NAMES[attribute]}</span>
              <button
                type="button"
                className={styles.step}
                aria-label={`Decrease ${ATTRIBUTE_NAMES[attribute]}`}
                disabled={points[attribute] === 0}
                onClick={() => change(attribute, -1)}
              >
                −
              </button>
              <span className={styles.value} aria-labelledby={`label-${attribute}`}>
                +{points[attribute]}
              </span>
              <button
                type="button"
                className={styles.step}
                aria-label={`Increase ${ATTRIBUTE_NAMES[attribute]}`}
                disabled={left === 0}
                onClick={() => change(attribute, 1)}
              >
                +
              </button>
            </div>
          ))}
          <p className={styles.muted}>
            Everyone starts at 6. Your position, background and strength add a little more.
          </p>
        </fieldset>

        <fieldset className={styles.fieldset}>
          <legend>Your first club</legend>
          {!browse ? (
            <>
              <p className={styles.muted}>Three clubs would take a chance on you.</p>
              {offers.map((club) => (
                <label key={club.id} className={styles.choice}>
                  <input
                    type="radio"
                    name="club"
                    checked={clubId === club.id}
                    onChange={() => setClubId(club.id)}
                  />
                  <span>
                    {club.name}{" "}
                    <span className={styles.muted}>
                      ({getClub(club.id).country}, second division)
                    </span>
                  </span>
                </label>
              ))}
              <button
                type="button"
                className={styles.buttonSecondary}
                onClick={() => setBrowse(true)}
              >
                Choose from all clubs
              </button>
            </>
          ) : (
            <>
              <div className={styles.field}>
                <label htmlFor="club">Club</label>
                <select id="club" value={clubId} onChange={(e) => setClubId(e.target.value)}>
                  <option value="">Choose a club…</option>
                  {groups.map((group) => (
                    <optgroup key={group.label} label={group.label}>
                      {group.clubs.map((club) => (
                        <option key={club.id} value={club.id}>
                          {club.name} (rating {club.rating})
                        </option>
                      ))}
                    </optgroup>
                  ))}
                </select>
              </div>
              <p className={styles.muted}>
                A big club is a hard place for a 17-year-old to get minutes.
              </p>
              <button
                type="button"
                className={styles.buttonSecondary}
                onClick={() => {
                  setBrowse(false);
                  setClubId("");
                }}
              >
                Back to the three offers
              </button>
            </>
          )}
        </fieldset>

        <p>
          <button type="submit" className={styles.button}>
            Start my career
          </button>
        </p>
      </form>
    </main>
  );
}
