// Chooses the browsers that CI tests in, and prints them as the matrix of the job.
//   node scripts/ci-browsers.mjs EVENT [BEFORE]
// A change that only touches the documents needs none. Any other change runs in one browser with
// a big screen and one with a small one. Every week with changes, and when asked, all of them run.
import { execFileSync } from "node:child_process";
import { pathToFileURL } from "node:url";

// Chromium draws every 3D play, in software, and takes two machines.
const CHROMIUM = ["1/2", "2/2"];
const EVERY = [
  ...CHROMIUM.map((part) => ({ project: "desktop-chromium", browser: "chromium", part })),
  ...CHROMIUM.map((part) => ({ project: "mobile-chromium", browser: "chromium", part })),
  { project: "desktop-firefox", browser: "firefox", part: "1/1" },
  // The Safari engine.
  { project: "desktop-webkit", browser: "webkit", part: "1/1" },
  { project: "mobile-webkit", browser: "webkit", part: "1/1" },
];
const EACH_CHANGE = ["desktop-chromium", "mobile-webkit"];

const isDocument = (file) => /^docs\/|\.md$/.test(file);

/** `files` are the ones that changed, or null when that is not known. */
export function browsersFor(event, files) {
  if (event === "workflow_dispatch") return EVERY;
  if (files?.every(isDocument)) return [];
  if (event === "schedule") return EVERY;
  return EVERY.filter(({ project }) => EACH_CHANGE.includes(project));
}

const git = (...args) =>
  execFileSync("git", args, { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] })
    .split("\n")
    .filter(Boolean);

function changedFiles(event, before) {
  if (event === "schedule") {
    return [...new Set(git("log", "--since=8.days", "-m", "--name-only", "--format="))];
  }
  try {
    return git("diff", "--name-only", "--end-of-options", before, "HEAD");
  } catch {
    // A new branch, or one whose history was rewritten: nothing to compare with.
    return null;
  }
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const [event, before = ""] = process.argv.slice(2);
  console.log(JSON.stringify(browsersFor(event, changedFiles(event, before))));
}
