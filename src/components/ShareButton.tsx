"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { Icon } from "./Icons";
import { pictureOf } from "./pictureOf";
import { Popup } from "./Popup";
import { saveFile } from "./saveFile";
import { canShareFile, shareFile } from "./share";
import game from "./game.module.css";
import styles from "./ui.module.css";

/** A small button that shows a picture to share. `children` is the picture. */
export function ShareButton({
  label,
  name,
  words,
  children,
}: {
  /** Has the `words` in it, if there are any. */
  label: string;
  /** For the file. */
  name: string;
  /** What is written on the button, if it is more than an icon. */
  words?: string;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        className={words ? `${styles.buttonSecondary} ${styles.withIcon}` : game.pause}
        aria-label={label}
        title={words ? undefined : label}
        onClick={() => setOpen(true)}
      >
        <Icon name="share" /> {words}
      </button>
      {open ? (
        <Popup open label={label} title="Share" onClose={() => setOpen(false)}>
          <Sharing name={name}>{children}</Sharing>
        </Popup>
      ) : null}
    </>
  );
}

function Sharing({ name, children }: { name: string; children: ReactNode }) {
  const shown = useRef<HTMLDivElement>(null);
  const [file, setFile] = useState<File | "failed" | null>(null);

  // Ready before it is asked for: a phone only lets a file be shared right after a press.
  useEffect(() => {
    let gone = false;
    const drawing = shown.current?.querySelector("svg");
    if (!drawing) return;
    pictureOf(drawing).then(
      (picture) => {
        const made = new File([picture], `climbing-the-ranks-${name}.png`, { type: picture.type });
        if (!gone) setFile(made);
      },
      () => {
        if (!gone) setFile("failed");
      },
    );
    return () => {
      gone = true;
    };
  }, [name]);

  const ready = file instanceof File ? file : null;
  const shares = ready !== null && canShareFile(ready);
  return (
    <>
      <div ref={shown}>{children}</div>
      {file === "failed" ? (
        <p role="alert" className={styles.error}>
          The picture could not be made in this browser.
        </p>
      ) : (
        <div className={styles.pageAct}>
          {shares ? (
            <button type="button" className={styles.button} onClick={() => void shareFile(ready)}>
              Share
            </button>
          ) : null}
          <button
            type="button"
            className={shares ? styles.buttonSecondary : styles.button}
            disabled={!ready}
            onClick={() => ready && saveFile(ready, ready.name)}
          >
            Save image
          </button>
        </div>
      )}
    </>
  );
}
