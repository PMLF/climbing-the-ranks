"use client";

import Link from "next/link";
import styles from "./page.module.css";

export default function ErrorPage({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  // Never show raw error details to visitors. Report them server-side instead
  // (add error monitoring as a module when the project needs it).
  return (
    <main id="main" className={styles.main}>
      <h1 className={styles.title}>Something went wrong</h1>
      <p className={styles.lead}>
        An unexpected error happened. You can try again, and if it keeps happening, please come back
        later.
      </p>
      <button type="button" onClick={reset}>
        Try again
      </button>
      <p>
        <Link href="/">Go to the home page</Link>
      </p>
    </main>
  );
}
