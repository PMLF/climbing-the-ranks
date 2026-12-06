"use client";

import { useRef, type ReactNode } from "react";
import styles from "./ui.module.css";

/** A panel that opens over the game (a native dialog, so focus and Escape just work). */
export function Panel({
  label,
  title,
  children,
}: {
  label: string;
  title: string;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  return (
    <>
      <button
        type="button"
        className={styles.buttonSecondary}
        onClick={() => ref.current?.showModal()}
      >
        {label}
      </button>
      <dialog ref={ref} className={styles.dialog} aria-label={title}>
        <div className={styles.dialogHead}>
          <h2>{title}</h2>
          <button
            type="button"
            className={styles.buttonSecondary}
            onClick={() => ref.current?.close()}
          >
            Close
          </button>
        </div>
        {children}
      </dialog>
    </>
  );
}
