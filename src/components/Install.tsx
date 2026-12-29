"use client";

import { useEffect, useState } from "react";
import { Popup } from "./Popup";
import styles from "./ui.module.css";

/** What Chrome gives a page that can be installed. No other browser has it. */
interface InstallPrompt extends Event {
  prompt: () => Promise<unknown>;
}

/**
 * Only Safari on a phone or tablet has this. It says whether the page is an app already. A game in
 * a frame of another page cannot be installed.
 */
const inSafari = () =>
  (navigator as { standalone?: boolean }).standalone === false && window.top === window;

/** Puts the game on the phone's home screen, where the browser can do it. */
export function Install() {
  const [prompt, setPrompt] = useState<InstallPrompt | null>(null);
  const [byHand, setByHand] = useState(false);
  const [showing, setShowing] = useState(false);

  useEffect(() => {
    const offer = (event: Event) => {
      event.preventDefault();
      setPrompt(event as InstallPrompt);
    };
    const done = () => setPrompt(null);
    window.addEventListener("beforeinstallprompt", offer);
    window.addEventListener("appinstalled", done);
    // Known only in the browser, after the page that came from the server is up.
    const timer = window.setTimeout(() => setByHand(inSafari()), 0);
    if (process.env.NEXT_PUBLIC_STATIC === "1" && "serviceWorker" in navigator) {
      // Without it the game still works, but not without a connection.
      const file = `${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/sw.js`;
      navigator.serviceWorker.register(file).catch(() => {});
    }
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("beforeinstallprompt", offer);
      window.removeEventListener("appinstalled", done);
    };
  }, []);

  if (!prompt && !byHand) return null;
  return (
    <>
      <button
        type="button"
        className={styles.buttonQuiet}
        onClick={() => {
          if (!prompt) return setShowing(true);
          // It can be used once. The browser offers another if the answer was no.
          setPrompt(null);
          void prompt.prompt().catch(() => {});
        }}
      >
        Install
      </button>
      <Popup
        open={showing}
        label="Install the game"
        title="Install the game"
        onClose={() => setShowing(false)}
      >
        <ol className={styles.list}>
          <li>Open the share menu of Safari.</li>
          <li>Choose “Add to Home Screen”.</li>
        </ol>
        <p className={styles.muted}>
          The app keeps its own career. To take yours with you, export the save here and import it
          there.
        </p>
      </Popup>
    </>
  );
}
