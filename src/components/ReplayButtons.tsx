"use client";

import { useState, type RefObject } from "react";
import { saveFile } from "./saveFile";
import { canShareFile, shareFile } from "./share";
import { Icon } from "./Icons";
import { canFilm, type Sign } from "./pitch/Film";
import styles from "./shot.module.css";
import ui from "./ui.module.css";

/** What can be shown again: `film` does it too, and makes a video of it. */
interface Replayed {
  replay(): void;
  film(sign: Sign): Promise<Blob | null>;
}

/** Watching it again, and keeping it as a video, which can then be shared where that is possible. */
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
  const [video, setVideo] = useState<"none" | "filming" | "failed" | File>("none");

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
    if (!made) return setVideo("failed");
    const what = (sign.result.toLowerCase().match(/[a-z]+/g) ?? ["replay"]).join("-");
    const name = `climbing-the-ranks-${what}.${made.type.endsWith("mp4") ? "mp4" : "webm"}`;
    const file = new File([made], name, { type: made.type });
    saveFile(file, name);
    setVideo(canShareFile(file) ? file : "none");
  }

  // A phone only shares right after a press, and by now that was too long ago: it takes another.
  const ready = video instanceof File ? video : null;
  const words = ready
    ? "Share the video"
    : video === "filming"
      ? "Saving the video"
      : "Save the video";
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
          onClick={() => (ready ? void shareFile(ready) : void film())}
          aria-disabled={replaying && !ready}
          data-filming={video === "filming"}
          title={words}
        >
          <Icon name={ready ? "share" : "download"} />
          <span className={ui.visuallyHidden}>{words}</span>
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
