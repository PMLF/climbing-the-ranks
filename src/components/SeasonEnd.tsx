"use client";

import { useRouter } from "next/navigation";
import Link from "next/link";
import { useState } from "react";
import {
  contractOf,
  contractText,
  euros,
  isEnding,
  mayStay,
  ownClub,
  termsFrom,
} from "@/game/contracts";
import { canRetire, mustRetire, retire, startNextSeason } from "@/game/game";
import { cabinet } from "@/game/honours";
import { overallRating } from "@/game/player";
import { careerTotals } from "@/game/sharing";
import { RANKED } from "@/game/ranking";
import type { Save } from "@/game/state";
import { seasonSummary } from "@/game/views";
import { clubIn, getClub, leagueName } from "@/game/world";
import { Badge, Kit } from "./ClubVisuals";
import { PrizeIcon } from "./Prize";
import { ChallengeButton, ChallengeCard } from "./Challenge";
import { CareerPicture } from "./cards/CareerPicture";
import { SeasonPicture } from "./cards/SeasonPicture";
import { ShareButton } from "./ShareButton";
import { ordinal } from "./ordinal";
import { PlayerCard, SeasonTiles } from "./Sidebar";
import { ProfileProvider } from "./Profiles";
import { RivalCard } from "./Rival";
import { worldPlace } from "./World";
import { useSave } from "./useSave";
import styles from "./ui.module.css";

function CareerOver({ save }: { save: Save }) {
  const totals = careerTotals(save);
  return (
    <main id="main" className={styles.page}>
      <h1 className={styles.title}>The end of a career</h1>
      <p className={styles.lead}>
        {save.player.name} retires at {save.player.age}, after {save.history.length} seasons.
      </p>
      <div className={styles.row}>
        <ShareButton label="Share your career" words="Share" name="career">
          <CareerPicture save={save} />
        </ShareButton>
        <ChallengeButton save={save} />
      </div>
      <ChallengeCard save={save} />
      <section className={styles.card} aria-labelledby="totals">
        <h2 id="totals">In numbers</h2>
        <p>
          {totals.appearances} appearances, {totals.goals} goals, {totals.assists} assists,{" "}
          {save.trophies.length} honours. {euros(save.savings)} put aside.
        </p>
        {save.world.best !== null && save.world.best <= RANKED ? (
          <p>
            Best place in the world: {save.world.best}
            {ordinal(save.world.best)}.
          </p>
        ) : null}
        <PlayerCard save={save} />
      </section>
      <RivalCard save={save} career />
      {save.turningPoints.length > 0 ? (
        <section className={styles.card} aria-labelledby="looking-back">
          <h2 id="looking-back">What you will remember</h2>
          <ul className={styles.list}>
            {save.turningPoints.map((point, index) => (
              <li key={index}>
                <strong>{point.title}</strong> <span className={styles.muted}>{point.season}</span>
                <br />
                {point.text}
              </li>
            ))}
          </ul>
        </section>
      ) : null}
      <p>
        <Link className={styles.button} href="/new">
          New career
        </Link>
      </p>
    </main>
  );
}

function Summer({ save, update }: { save: Save; update: (next: Save) => void }) {
  const router = useRouter();
  const [choice, setChoice] = useState<string | null>(null);
  const summary = seasonSummary(save);
  const won = cabinet(save.trophies.filter(({ season }) => season === summary.season));
  const club = getClub(save.clubId);
  const home = ownClub(save);
  const offers = [...save.offers.filter((id) => id !== home), ...save.loanOffers];
  const released = !summary.outside && !mayStay(save);
  const choices = summary.outside || released ? offers : [home, ...offers];
  const picked = choice ?? choices[0] ?? home;
  const ending = isEnding(save);
  const words = (id: string, division: string) => {
    if (save.loanOffers.includes(id)) return `On loan for the season · ${division}`;
    if (id !== home) return `Offer · ${division}`;
    const back = save.loan ? "Go back" : "Stay";
    return ending ? `${back}, with a new contract` : `${back}, on the contract you have`;
  };
  const finished = mustRetire(save);

  return (
    <main id="main" className={styles.page}>
      <h1 className={styles.title}>Season {summary.season}</h1>
      <p className={styles.lead}>
        <span className={styles.clubCell}>
          <Badge club={club} size={40} /> <Kit club={club} size={40} /> {club.name}
        </span>
        {save.loan ? ` · on loan from ${getClub(home).name}` : null}
      </p>
      <div className={styles.row}>
        <ShareButton label="Share the season" words="Share" name="season">
          <SeasonPicture save={save} summary={summary} />
        </ShareButton>
        <ChallengeButton save={save} />
      </div>
      <ChallengeCard save={save} />
      <section className={styles.card} aria-labelledby="team">
        <h2 id="team">Your club</h2>
        <dl className={styles.facts}>
          <dt>{summary.divisionName}</dt>
          <dd>
            {summary.position}
            {ordinal(summary.position)} of {summary.clubs}, {summary.points} points
          </dd>
          {summary.competitions.map((competition) => (
            <div key={competition.id} style={{ display: "contents" }}>
              <dt>{competition.name}</dt>
              <dd>{competition.result}</dd>
            </div>
          ))}
        </dl>
        <p className={styles.row}>
          {summary.movement ? <span className={styles.chipAccent}>{summary.movement}</span> : null}
          {summary.nextEurope ? (
            <span className={styles.chipAccent}>{summary.nextEurope} next season</span>
          ) : null}
        </p>
        {summary.outside ? (
          <p>{getClub(home).name} have dropped out of the leagues, so you need another club.</p>
        ) : null}
        {released ? (
          <p>Your contract is over, and {getClub(home).name} have not offered you another.</p>
        ) : null}
      </section>
      <section className={styles.card} aria-labelledby="you">
        <h2 id="you">You</h2>
        <SeasonTiles stats={save.stats} />
        <p>
          {save.stats.starts} {save.stats.starts === 1 ? "start" : "starts"}. Overall{" "}
          {overallRating(save.player)}.
        </p>
        {save.national.seasonCaps > 0 ? (
          <p>
            {save.national.seasonCaps} {save.national.seasonCaps === 1 ? "cap" : "caps"} for{" "}
            {save.player.nationality} this season, {save.national.caps} in all.
          </p>
        ) : null}
        <p>
          <strong>In the world:</strong> {worldPlace(save)}
        </p>
        {won.length > 0 ? (
          <ul className={styles.cabinet}>
            {won.map(({ key, prize, text }) => (
              <li key={key}>
                <PrizeIcon prize={prize} size={56} />
                {text}
              </li>
            ))}
          </ul>
        ) : (
          <p className={styles.muted}>No trophies this season.</p>
        )}
        <details>
          <summary>Your player in full</summary>
          <PlayerCard save={save} />
        </details>
      </section>

      <RivalCard save={save} />
      {finished ? (
        <p>Your body has had enough. This was the last season.</p>
      ) : (
        <fieldset className={styles.fieldset}>
          <legend>Where do you play next season?</legend>
          <div className={styles.offerGrid}>
            {choices.map((id) => {
              const option = clubIn(save.clubStates, id);
              return (
                <label key={id} className={styles.offer}>
                  <input
                    type="radio"
                    name="club"
                    checked={picked === id}
                    onChange={() => setChoice(id)}
                  />
                  <Badge club={option} size={40} />
                  <span>
                    <strong>{option.name}</strong>
                    <br />
                    <span className={styles.muted}>
                      {words(id, leagueName(option))}
                      <br />
                      {contractText(
                        save.loanOffers.includes(id) || (id === home && !ending)
                          ? contractOf(save)
                          : termsFrom(save, id),
                      )}
                    </span>
                  </span>
                </label>
              );
            })}
          </div>
        </fieldset>
      )}
      <div className={styles.pageAct}>
        {finished ? null : (
          <button
            type="button"
            className={styles.button}
            onClick={() => {
              update(startNextSeason(save, picked));
              router.push("/play");
            }}
          >
            Start next season
          </button>
        )}
        {canRetire(save) ? (
          <button type="button" className={styles.buttonQuiet} onClick={() => update(retire(save))}>
            Retire
          </button>
        ) : null}
      </div>
    </main>
  );
}

export function SeasonEnd() {
  const { save, update } = useSave();
  if (save === undefined) {
    return (
      <main id="main" className={styles.page}>
        <p>Loading…</p>
      </main>
    );
  }
  if (save?.phase === "retired")
    return (
      <ProfileProvider save={save} update={update}>
        <CareerOver save={save} />
      </ProfileProvider>
    );
  if (save?.phase !== "done") {
    return (
      <main id="main" className={styles.page}>
        <h1 className={styles.title}>Season not finished</h1>
        <p>
          <Link href="/play">Back to your career</Link>
        </p>
      </main>
    );
  }
  return (
    <ProfileProvider save={save} update={update}>
      <Summer save={save} update={update} />
    </ProfileProvider>
  );
}
