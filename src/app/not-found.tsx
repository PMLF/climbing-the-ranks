import type { Metadata } from "next";
import Link from "next/link";
import styles from "./page.module.css";

export const metadata: Metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <main id="main" className={styles.main}>
      <h1 className={styles.title}>Page not found</h1>
      <p className={styles.lead}>
        We couldn&apos;t find that page. It may have moved, or the address may be mistyped.
      </p>
      <p>
        <Link href="/">Go to the home page</Link>
      </p>
    </main>
  );
}
