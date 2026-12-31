"use client";

import { useState, type RefObject } from "react";
import { saveFile } from "./saveFile";
import { Icon } from "./Icons";
import { canFilm, type Sign } from "./pitch/Film";
import styles from "./shot.module.css";
import ui from "./ui.module.css";

/** What can be shown again: `film` does it too, and makes a video of it. */
interface Replayed {
  replay(): void;
  film(sign: Sign): Promise<Blob | null>;
}

/** Watching it again, and keeping it as a video. */
export function ReplayButtons({
  scene,
  sign,
  replaying,
  onReplay,
}: {
  scene: RefObject<Replayed | null>;
  sign: Sign;
  replaying: boolean;
  onReplay: () => void;
}) {
  const [video, setVideo] = useState<"none" | "filming" | "failed">("none");

  function replay() {
    if (replaying) return;
    scene.current?.replay();
    onReplay();
  }

  async function film() {
    if (replaying || !scene.current) return;
    setVideo("filming");
    onReplay();
    const made = await scene.current.film(sign);
    setVideo(made ? "none" : "failed");
    if (!made) return;
    const what = (sign.result.toLowerCase().match(/[a-z]+/g) ?? ["replay"]).join("-");
    saveFile(made, `climbing-the-ranks-${what}.${made.type.endsWith("mp4") ? "mp4" : "webm"}`);
  }

  return (
    <>
      <button
        type="button"
        className={ui.buttonSecondary}
        onClick={replay}
        aria-disabled={replaying}
      >
        Watch again
      </button>
      {canFilm() ? (
        <button
          type="button"
          className={`${ui.buttonSecondary} ${styles.film}`}
          onClick={film}
          aria-disabled={replaying}
          data-filming={video === "filming"}
          title="Save the video"
        >
          <Icon name="download" />
          <span className={ui.visuallyHidden}>
            {video === "filming" ? "Saving the video" : "Save the video"}
          </span>
        </button>
      ) : null}
      {video === "failed" ? (
        <p className={styles.failed} role="alert">
          The video could not be saved.
        </p>
      ) : null}
    </>
  );
}
