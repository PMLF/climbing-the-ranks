"use client";

import { Icon } from "./Icons";
import { useSoundSetting } from "./useSound";

/** Turns all sound on or off. `words` shows what it does; without them it is an icon. */
export function SoundButton({ className, words = false }: { className?: string; words?: boolean }) {
  const { on, toggle } = useSoundSetting();
  return (
    <button
      type="button"
      className={className}
      aria-label={words ? undefined : on ? "Turn sound off" : "Turn sound on"}
      onClick={toggle}
    >
      <Icon name={on ? "sound" : "silence"} size={words ? 18 : 16} />
      {words ? ` Sound ${on ? "on" : "off"}` : null}
    </button>
  );
}
