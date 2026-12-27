import Link from "next/link";
import styles from "./shot.module.css";
import ui from "./ui.module.css";

/** In place of a drill, where the browser cannot draw in 3D. */
export function NoPicture() {
  return (
    <div className={styles.notice}>
      <p>This part needs 3D graphics, and your browser has them turned off or missing.</p>
      <Link className={ui.button} href="/">
        Back to the game
      </Link>
    </div>
  );
}
