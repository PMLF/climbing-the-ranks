import { createRoot } from "react-dom/client";
import { NewCareer } from "@/components/NewCareer";
import { Play } from "@/components/Play";
import { SeasonEnd } from "@/components/SeasonEnd";
import { StartMenu } from "@/components/StartMenu";
import "@/app/globals.css";
import { usePath } from "./router";

/** What claude.ai gives a page that asks for it. A page there cannot start a download itself. */
type Downloads = { save(file: { filename: string; data: Blob }): Promise<unknown> };
type Host = { use(name: "downloads"): Promise<Downloads | null> };

const host = (window as { claude?: Host }).claude;
void host?.use("downloads").then((downloads) => {
  if (!downloads) return;
  const files = new Map<string, Blob>();
  const createUrl = URL.createObjectURL.bind(URL);
  URL.createObjectURL = (file: Blob) => {
    const url = createUrl(file);
    if (file.type === "application/json") files.set(url, file);
    return url;
  };
  const click = HTMLAnchorElement.prototype.click;
  HTMLAnchorElement.prototype.click = function (this: HTMLAnchorElement) {
    const data = files.get(this.href);
    if (!data) return click.call(this);
    files.delete(this.href);
    // The person may say no, and then there is nothing to do.
    downloads.save({ filename: this.download, data }).catch(() => {});
  };
});

/** Some frames may keep nothing. The game can then still be tried, until the page is closed. */
const keeps = (() => {
  try {
    window.localStorage.setItem("try", "1");
    window.localStorage.removeItem("try");
    return true;
  } catch {
    const kept = new Map<string, string>();
    const value = {
      getItem: (key: string) => kept.get(key) ?? null,
      setItem: (key: string, text: string) => void kept.set(key, text),
      removeItem: (key: string) => void kept.delete(key),
    };
    Object.defineProperty(window, "localStorage", { value });
    return false;
  }
})();

// A sandboxed page may not send forms, and then the browser does not even say that one was sent.
document.addEventListener("click", (event) => {
  const button = event.target instanceof Element ? event.target.closest("button") : null;
  if (button?.type !== "submit" || !button.form) return;
  event.preventDefault();
  if (!button.form.noValidate && !button.form.reportValidity()) return;
  button.form.dispatchEvent(new SubmitEvent("submit", { bubbles: true, cancelable: true }));
});

function Game() {
  const path = usePath();
  if (path === "/play") return <Play />;
  if (path === "/season") return <SeasonEnd />;
  if (path === "/new") return <NewCareer />;
  return (
    <>
      <StartMenu />
      {keeps ? null : <p>Nothing can be saved here: your career ends when you close this page.</p>}
    </>
  );
}

createRoot(document.getElementById("root")!).render(<Game />);
