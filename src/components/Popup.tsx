"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { Icon } from "./Icons";
import styles from "./ui.module.css";

/**
 * Every pop-up in the game: a titled panel with a close button at the top right. It is a
 * native dialog, so focus is kept inside and Escape closes it.
 */
export function Popup({
  open,
  label,
  media,
  title,
  subtitle,
  onClose,
  children,
}: {
  open: boolean;
  label: string;
  media?: ReactNode;
  title: string;
  subtitle?: string;
  onClose: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog ref={ref} className={styles.dialog} aria-label={label} onClose={onClose}>
      <div className={styles.popHead}>
        {media}
        <div className={styles.popTitle}>
          <h2>{title}</h2>
          {subtitle ? <p>{subtitle}</p> : null}
        </div>
        <button type="button" className={styles.close} aria-label="Close" onClick={onClose}>
          <Icon name="close" />
        </button>
      </div>
      <div className={styles.popBody}>{children}</div>
    </dialog>
  );
}
