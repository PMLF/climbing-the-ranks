"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState, type FormEvent } from "react";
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
import { COUNTRIES, getClub, leagueName, type Club, type CountryId } from "@/game/world";
import { numbersFor } from "@/game/shirts";
import { Badge, Kit } from "./ClubVisuals";
import { ChallengeIntro, useChallenge } from "./Challenge";
import { ShirtPicker } from "./ShirtPicker";
import { FIRST_OPENING } from "@/game/openings";
import { loadSave, storeSave } from "@/game/storage";
import { storyAvailable } from "./storyApi";
import styles from "./ui.module.css";

function ClubOffer({
  club,
  checked,
  onPick,
}: {
  club: Club;
  checked: boolean;
  onPick: (id: string) => void;
}) {
  return (
    <label className={styles.offer} style={{ ["--club" as string]: club.home.primary }}>
      <input type="radio" name="club" checked={checked} onChange={() => onPick(club.id)} />
      <Badge club={club} size={48} />
      <Kit club={club} size={48} />
      <span>
        <strong>{club.name}</strong>
        <br />
        <span className={styles.muted}>{leagueName(club)}</span>
      </span>
    </label>
  );
}

export function NewCareer() {
  const router = useRouter();
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [nationality, setNationality] = useState("Portugal");
  const [wanted, setPosition] = useState<Position>("CM");
  const [backgroundId, setBackgroundId] = useState(BACKGROUNDS[0]?.id ?? "");
  const [strengthId, setStrengthId] = useState(STRENGTHS[0]?.id ?? "");
  const [flawId, setFlawId] = useState(FLAWS[0]?.id ?? "");
  const [points, setPoints] = useState<Attributes>(emptyPoints());
  const [country, setCountry] = useState<CountryId | "">("");
  const [first, setClubId] = useState("");
  const challenge = useChallenge();
  const [luck] = useState(() => crypto.getRandomValues(new Uint32Array(1))[0] ?? 1);
  // A challenge has decided these.
  const seed = challenge?.seed ?? luck;
  const position = challenge?.position ?? wanted;
  const clubId = challenge?.clubId ?? first;
  const [shirt, setShirt] = useState<number | null>(null);
  const [browse, setBrowse] = useState(false);
  const [problems, setProblems] = useState<string[]>([]);
  const [generated, setGenerated] = useState(false);
  const [canGenerate, setCanGenerate] = useState(false);
  useEffect(() => {
    let gone = false;
    void storyAvailable().then((available) => {
      if (!gone) setCanGenerate(available);
    });
    return () => {
      gone = true;
    };
  }, []);

  const left = POINTS_TO_SPEND - spentPoints(points);
  const offers = useMemo(
    () => (country ? clubOffers(seed, country, position) : []),
    [seed, country, position],
  );
  const numbers = clubId ? numbersFor(seed, clubId, position, 0) : [];
  const groups = useMemo(() => clubChoices(), []);

  function change(attribute: Attribute, delta: number) {
    setPoints((current) => ({ ...current, [attribute]: Math.max(0, current[attribute] + delta) }));
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    const choices = {
      firstName,
      lastName,
      nationality,
      position,
      backgroundId,
      strengthId,
      flawId,
      points,
    };
    const found = validateCreation(choices);
    if (!country && !challenge) found.push("Choose the country you want to start in.");
    else if (!clubId) found.push("Choose your first club.");
    else if (!shirt || !numbers.includes(shirt)) found.push("Choose your shirt number.");
    setProblems(found);
    if (found.length > 0) return;
    // Starting again is a different start: nothing in it is from the career before.
    const last = loadSave();
    const before = challenge ? null : last && (last.opening ?? FIRST_OPENING);
    const save = newGame(choices, clubId, seed, {
      generated,
      before,
      shirt: shirt ?? undefined,
      challenge: challenge?.score,
    });
    if (storeSave(save) !== "stored") {
      setProblems([
        "Your browser would not let the game save. Check that site data is allowed, then try again.",
      ]);
      return;
    }
    router.push("/play");
  }

  return (
    <main id="main" className={styles.page}>
      {/* On a phone's home screen the game has no other way back. */}
      <Link href="/">Back</Link>
      <h1 className={styles.title}>New career</h1>
      <p className={styles.lead}>You are 17.</p>
      {challenge ? <ChallengeIntro challenge={challenge} /> : null}
      <form onSubmit={submit} className={styles.stack} noValidate>
        <div className={styles.field}>
          <label htmlFor="first-name">First name</label>
          <input
            id="first-name"
            value={firstName}
            onChange={(e) => setFirstName(e.target.value)}
            autoComplete="off"
            maxLength={30}
          />
        </div>
        <div className={styles.field}>
          <label htmlFor="last-name">Last name</label>
          <input
            id="last-name"
            value={lastName}
            onChange={(e) => setLastName(e.target.value)}
            autoComplete="off"
            maxLength={30}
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
        {challenge ? null : (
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
        )}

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
        </fieldset>

        {challenge ? null : (
          <fieldset className={styles.fieldset}>
            <legend>Where do you want to start?</legend>
            {COUNTRIES.map((entry) => (
              <label key={entry.id} className={styles.choice}>
                <input
                  type="radio"
                  name="country"
                  checked={country === entry.id}
                  onChange={() => {
                    setCountry(entry.id);
                    setClubId("");
                  }}
                />
                <span>
                  {entry.name}{" "}
                  <span className={styles.muted}>({entry.divisions.length} divisions)</span>
                </span>
              </label>
            ))}
          </fieldset>
        )}

        {country && !challenge ? (
          <fieldset className={styles.fieldset}>
            <legend>Your first club</legend>
            {!browse ? (
              <>
                <div className={styles.offerGrid}>
                  {offers.map((club) => (
                    <ClubOffer
                      key={club.id}
                      club={club}
                      checked={clubId === club.id}
                      onPick={setClubId}
                    />
                  ))}
                </div>
                <p>
                  <button
                    type="button"
                    className={styles.buttonSecondary}
                    onClick={() => setBrowse(true)}
                  >
                    Choose from all clubs
                  </button>
                </p>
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
                            {club.name}
                          </option>
                        ))}
                      </optgroup>
                    ))}
                  </select>
                </div>
                {clubId ? (
                  <div className={styles.offerGrid} style={{ marginTop: "var(--space-3)" }}>
                    <ClubOffer club={getClub(clubId)} checked onPick={() => undefined} />
                  </div>
                ) : null}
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
        ) : null}

        {clubId ? (
          <div className={styles.fieldset}>
            <h2 className={styles.sectionTitle}>Your number</h2>
            <ShirtPicker club={getClub(clubId)} numbers={numbers} value={shirt} onPick={setShirt} />
          </div>
        ) : null}

        <fieldset className={styles.fieldset}>
          <legend>How is the story told?</legend>
          <label className={styles.choice}>
            <input
              type="radio"
              name="story"
              checked={!generated}
              onChange={() => setGenerated(false)}
            />
            <span>
              Written scenes{" "}
              <span className={styles.muted}>(instant, and the same every time)</span>
            </span>
          </label>
          <label className={styles.choice}>
            <input
              type="radio"
              name="story"
              checked={generated}
              disabled={!canGenerate}
              onChange={() => setGenerated(true)}
            />
            <span>
              Written as you play{" "}
              <span className={styles.muted}>
                (an AI model writes the weekly scenes, and you can answer in your own words)
              </span>
            </span>
          </label>
          {canGenerate ? null : (
            <p className={`${styles.muted} ${styles.small}`}>
              To use it, add a model to the server settings. The README says how.
            </p>
          )}
        </fieldset>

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
        <p>
          <button type="submit" className={styles.button}>
            Start my career
          </button>
        </p>
      </form>
    </main>
  );
}
