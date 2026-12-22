"use client";

import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import {
  applyOutcome,
  awaitingScene,
  judgeRequest,
  openScene,
  outcomeRequest,
  replyFrom,
  sceneRequest,
  skipScene,
  type Reply,
} from "@/game/ai/engine";
import { MAX_REPLY, type GeneratedScene, type StoryRequest } from "@/game/ai/schema";
import type { Save } from "@/game/state";
import { loadSave } from "@/game/storage";
import { rollModifier } from "@/game/story";
import { askStory } from "./storyApi";
import game from "./game.module.css";
import styles from "./ui.module.css";

type Update = (next: Save) => void;

/** One request for each scene, however many times the screen is drawn while it is away. */
const writing = new Map<string, Promise<{ scene: GeneratedScene; request: StoryRequest }>>();

function write(save: Save, key: string) {
  let pending = writing.get(key);
  if (!pending) {
    const request = sceneRequest(save) as StoryRequest & { step: "scene" };
    pending = askStory(request)
      .then((scene) => ({ scene, request }))
      .finally(() => writing.delete(key));
    writing.set(key, pending);
  }
  return pending;
}

/** The save as it is now, if it is still waiting at the same point. */
function stillAt(save: Save): Save | null {
  const latest = loadSave();
  const same =
    latest &&
    latest.seed === save.seed &&
    latest.season === save.season &&
    latest.week === save.week &&
    latest.story?.current?.turn === save.story?.current?.turn;
  return same ? latest : null;
}

const message = (error: unknown) =>
  error instanceof Error ? error.message : "The story could not be written.";

/** The replies to a scene a language model is writing. */
export function GeneratedReplies({
  save,
  update,
  heading,
  choice,
}: {
  save: Save;
  update: Update;
  heading: (focusKey: string) => ReactNode;
  choice: (props: {
    key: string;
    label: string;
    risk: Reply["risk"];
    attribute: Reply["attribute"];
    bonus: number;
    onClick: () => void;
  }) => ReactNode;
}) {
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [own, setOwn] = useState("");
  const awaiting = awaitingScene(save);
  const current = save.story?.current;
  const key = `${save.seed}-${save.season}-${save.week}`;

  useEffect(() => {
    if (!awaiting) return;
    let gone = false;
    write(save, key).then(
      ({ scene, request }) => {
        const latest = stillAt(save);
        if (!gone && latest) update(openScene(latest, scene, request));
      },
      (reason: unknown) => {
        if (!gone) setError(message(reason));
      },
    );
    return () => {
      gone = true;
    };
    // `save` is read once per scene: `key` and `attempt` say when to ask again.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [awaiting, key, attempt]);

  async function answer(reply: () => Promise<Reply>) {
    setBusy(true);
    setError("");
    try {
      const said = await reply();
      const request = outcomeRequest(save, said) as (StoryRequest & { step: "outcome" }) | null;
      if (!request) return;
      const outcome = await askStory(request);
      const latest = stillAt(save);
      if (latest) update(applyOutcome(latest, said, outcome));
      setOwn("");
    } catch (reason) {
      setError(message(reason));
    } finally {
      setBusy(false);
    }
  }

  function sayIt(event: FormEvent) {
    event.preventDefault();
    const text = own.trim();
    if (!text || busy) return;
    void answer(async () =>
      replyFrom(text, await askStory(judgeRequest(save, text) as StoryRequest & { step: "judge" })),
    );
  }

  const skip = (
    <button
      type="button"
      className={styles.buttonSecondary}
      onClick={() => update(skipScene(save))}
    >
      Skip this scene
    </button>
  );

  if (awaiting || !current || !save.scene) {
    return error ? (
      <>
        <p role="alert" className={game.problem}>
          {error}
        </p>
        <div className={game.act}>
          {skip}
          <button
            type="button"
            className={styles.button}
            onClick={() => {
              setError("");
              setAttempt((count) => count + 1);
            }}
          >
            Try again
          </button>
        </div>
      </>
    ) : (
      <p role="status" className={game.note}>
        Writing your next scene…
      </p>
    );
  }

  const cast = save.scene.cast;
  return (
    <>
      {heading(`${key}-${current.turn}`)}
      {current.options.map((option, index) =>
        choice({
          key: `${current.turn}-${index}`,
          label: option.label,
          risk: option.risk,
          attribute: option.attribute,
          bonus: rollModifier(save, { attribute: option.attribute, role: current.mainRole }, cast),
          onClick: () => {
            if (busy) return;
            void answer(async () => ({
              said: option.say,
              risk: option.risk,
              attribute: option.attribute,
            }));
          },
        }),
      )}
      {current.open ? (
        <form className={game.ownWords} onSubmit={sayIt}>
          <label htmlFor="own-words">Or say it your way</label>
          <textarea
            id="own-words"
            rows={1}
            maxLength={MAX_REPLY}
            value={own}
            onChange={(event) => setOwn(event.target.value)}
          />
          <button type="submit" className={styles.buttonSecondary} disabled={busy || !own.trim()}>
            Say it
          </button>
        </form>
      ) : null}
      {busy ? (
        <p role="status" className={game.note}>
          Waiting for their answer…
        </p>
      ) : null}
      {error ? (
        <>
          <p role="alert" className={game.problem}>
            {error} Choose again to retry.
          </p>
          {skip}
        </>
      ) : null}
    </>
  );
}
