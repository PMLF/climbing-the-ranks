"use client";

import { useState, type ReactNode } from "react";
import { forgetTips } from "@/game/tips";
import { Icon } from "./Icons";
import { Popup } from "./Popup";
import { FINGER } from "./Swipe";
import { Load, Stakes } from "./Tip";
import styles from "./help.module.css";
import ui from "./ui.module.css";

/** One of the three things that a finger does in a match. */
function Gesture({ name, use, children }: { name: string; use: string; children: ReactNode }) {
  return (
    <li>
      <svg className={styles.gesture} viewBox="0 0 96 96" aria-hidden="true">
        {children}
      </svg>
      <strong>{name}</strong>
      <span>{use}</span>
    </li>
  );
}

const Finger = ({ moves = "" }: { moves?: string }) => (
  <g className={moves}>
    <path className={styles.finger} d={FINGER} transform="scale(0.55)" />
  </g>
);

function Gestures() {
  return (
    <ul className={styles.gestures}>
      <Gesture name="Pull back" use="Let go when the circle is small">
        <path className={styles.trail} d="M48 20L41 44" />
        <circle className={`${styles.trail} ${styles.closes}`} cx="76" cy="18" r="14" />
        <circle className={styles.ball} cx="48" cy="18" r="8" />
        <g transform="translate(48 18)">
          <Finger moves={styles.pulls} />
        </g>
      </Gesture>
      <Gesture name="Tap" use="Tackle in time">
        <circle className={styles.trail} cx="48" cy="36" r="22" />
        <circle className={`${styles.trail} ${styles.closes}`} cx="48" cy="36" r="14" />
        <g transform="translate(48 36)">
          <Finger moves={styles.taps} />
        </g>
      </Gesture>
      <Gesture name="Swipe" use="Dive in goal">
        <path className={styles.trail} d="M20 46L72 30" />
        <g transform="translate(20 46)">
          <Finger moves={styles.swipes} />
        </g>
      </Gesture>
    </ul>
  );
}

function Part({
  icon,
  title,
  children,
}: {
  icon: Parameters<typeof Icon>[0]["name"];
  title: string;
  children: ReactNode;
}) {
  return (
    <section className={styles.part}>
      <h3>
        <Icon name={icon} size={20} /> {title}
      </h3>
      {children}
    </section>
  );
}

/** The whole game at a glance. Always there in the menu, and never in the way. */
export function HowToPlay({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [again, setAgain] = useState(false);
  const close = () => {
    setAgain(false);
    onClose();
  };
  return (
    <Popup open={open} label="How to play" title="How to play" onClose={close}>
      <div className={styles.parts}>
        <Part icon="story" title="Choose">
          <Stakes />
        </Part>
        <Part icon="training" title="Train">
          <Load />
        </Part>
        <Part icon="ball" title="Play the big moments">
          <Gestures />
        </Part>
        <Part icon="mark" title="Climb">
          <p className={styles.says}>Play well and bigger clubs will come for you.</p>
        </Part>
        <p className={styles.again} role="status">
          {again ? (
            "The tips will come up again."
          ) : (
            <button
              type="button"
              className={ui.linkButton}
              onClick={() => {
                forgetTips();
                setAgain(true);
              }}
            >
              Show the tips again
            </button>
          )}
        </p>
      </div>
    </Popup>
  );
}
