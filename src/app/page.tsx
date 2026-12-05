import styles from "./page.module.css";

export default function HomePage() {
  return (
    <main id="main" className={styles.main}>
      <h1 className={styles.title}>Project starter</h1>
      <p className={styles.lead}>
        This is the minimal core every project begins with. Replace this page once the project brief
        is approved.
      </p>
      <section aria-labelledby="next-steps">
        <h2 id="next-steps">Next steps</h2>
        <ol className={styles.steps}>
          <li>
            Follow <code>docs/START_HERE.md</code> to set up the project.
          </li>
          <li>
            Fill in and approve <code>docs/BRIEF.md</code> before writing features.
          </li>
          <li>Add only the modules the brief needs. Nothing else stays in the project.</li>
        </ol>
      </section>
    </main>
  );
}
