"use client";

import { Component, useEffect, useRef, type ReactNode } from "react";
import styles from "./shot.module.css";
import ui from "./ui.module.css";

/** If the 3D part fails to load or draw, the game must still be able to go on. */
class Fallback extends Component<{ children: ReactNode; instead: ReactNode }, { failed: boolean }> {
  override state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  override render() {
    return this.state.failed ? this.props.instead : this.props.children;
  }
}

/** Covers the game with something that is played in 3D. */
export function Overlay({
  title,
  back,
  onClosed,
  instead,
  again = 0,
  children,
}: {
  title: string;
  /** The way out, or null once there is no going back. */
  back: (() => void) | null;
  /** However it is closed, with the Escape key included. */
  onClosed: () => void;
  /** Shown when there is no picture. */
  instead: ReactNode;
  /** A new number starts the picture afresh. */
  again?: number;
  children: ReactNode;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (dialog.current?.open) return;
    dialog.current?.showModal();
    // Otherwise the way out is what is lit up first.
    dialog.current?.focus();
  }, []);
  return (
    <dialog
      ref={dialog}
      className={styles.overlay}
      aria-label={title}
      tabIndex={-1}
      onClose={onClosed}
      // Keys pressed here must not reach the game behind.
      onKeyDown={(event) => event.stopPropagation()}
    >
      <div className={styles.page}>
        <header className={styles.head}>
          <h2 className={styles.title}>{title}</h2>
          {/* Its space is kept, so the picture does not change size as the ball is struck. */}
          <span className={back ? styles.ways : styles.unseen}>
            <button type="button" className={ui.linkButton} onClick={back ?? undefined}>
              Back
            </button>
          </span>
        </header>
        <Fallback key={again} instead={<div className={styles.notice}>{instead}</div>}>
          {children}
        </Fallback>
      </div>
    </dialog>
  );
}
