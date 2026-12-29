"use client";

import Link from "next/link";
import { useRef, useState, type ChangeEvent } from "react";
import { useSave } from "./useSave";
import { clearSave, exportSave, importSave, storeSave } from "@/game/storage";
import { HowToPlay } from "./HowToPlay";
import { Icon } from "./Icons";
import { Install } from "./Install";
import { Popup } from "./Popup";
import { SoundButton } from "./SoundButton";
import styles from "./ui.module.css";

export function StartMenu() {
  const { save, outdated, damaged } = useSave();
  const [message, setMessage] = useState("");
  const [confirming, setConfirming] = useState(false);
  const [helping, setHelping] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  function download() {
    const text = save ? exportSave(save) : damaged;
    if (!text) return;
    const url = URL.createObjectURL(new Blob([text], { type: "application/json" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "climbing-the-ranks-save.json";
    link.click();
    URL.revokeObjectURL(url);
  }

  async function upload(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    const result = importSave(await file.text());
    if ("error" in result) {
      setMessage(result.error);
      return;
    }
    if (storeSave(result.save) !== "stored") {
      setMessage("Your browser would not let the game save.");
      return;
    }
    setMessage("Save imported.");
  }

  return (
    <main id="main" className={styles.page}>
      <span className={styles.mark}>
        <Icon name="mark" size={28} />
      </span>
      <h1 className={styles.title}>Climbing the Ranks</h1>
      <p className={styles.lead}>
        A football career at 17: every choice has a risk, every roll can change your life.
      </p>
      <div className={styles.stack}>
        {save ? (
          <>
            <Link className={styles.button} href="/play">
              Continue: {save.player.name}
            </Link>
            <p className={styles.muted}>Starting a new career replaces the saved one.</p>
          </>
        ) : null}
        {outdated ? (
          <p className={styles.muted}>
            The career saved in this browser is from an older version of the game, with other clubs
            and leagues, so it cannot go on. A new career replaces it.
          </p>
        ) : null}
        {damaged ? (
          <p className={styles.muted}>
            The career saved in this browser is damaged and cannot be opened. Export it if you want
            to keep the file: a new career replaces it.
          </p>
        ) : null}
        <Link className={save ? styles.buttonSecondary : styles.button} href="/new">
          New career
        </Link>
        <button
          type="button"
          className={`${styles.buttonSecondary} ${styles.withIcon}`}
          onClick={() => setHelping(true)}
        >
          <Icon name="help" /> How to play
        </button>
        <SoundButton className={`${styles.buttonSecondary} ${styles.withIcon}`} words />
        <div className={styles.row}>
          {save || damaged ? (
            <button type="button" className={styles.buttonQuiet} onClick={download}>
              Export save
            </button>
          ) : null}
          <button
            type="button"
            className={styles.buttonQuiet}
            onClick={() => fileRef.current?.click()}
          >
            Import save
          </button>
          <Install />
          {save ? (
            <button
              type="button"
              className={styles.buttonQuiet}
              onClick={() => setConfirming(true)}
            >
              Delete save
            </button>
          ) : null}
          <input
            ref={fileRef}
            type="file"
            accept="application/json,.json"
            onChange={upload}
            className={styles.visuallyHidden}
            tabIndex={-1}
            aria-label="Choose a save file"
          />
        </div>
        <p role="status" className={styles.muted}>
          {message}
        </p>
      </div>
      <HowToPlay open={helping} onClose={() => setHelping(false)} />
      <Popup
        open={confirming}
        label="Delete your career"
        title="Delete your career?"
        subtitle="This cannot be undone."
        onClose={() => setConfirming(false)}
      >
        <div className={styles.row}>
          <button
            type="button"
            className={styles.danger}
            onClick={() => {
              clearSave();
              setConfirming(false);
              setMessage("Save deleted.");
            }}
          >
            Delete it
          </button>
          <button
            type="button"
            className={styles.buttonSecondary}
            onClick={() => setConfirming(false)}
          >
            Keep it
          </button>
        </div>
      </Popup>
    </main>
  );
}
