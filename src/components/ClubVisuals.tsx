import { useId } from "react";
import type { Team } from "@/game/national/nations";
import { readableOn } from "./colors";

/** A club's or a country's badge: a shield in its colours with three letters. */
export function Badge({ club, size = 40 }: { club: Team; size?: number }) {
  const { primary, secondary } = club.colors;
  return (
    <svg
      role="img"
      aria-label={`${club.name} badge`}
      width={size}
      height={size}
      viewBox="0 0 100 100"
      style={{ flex: "none" }}
    >
      <path
        d="M12 8 H88 V54 C88 76 70 90 50 97 C30 90 12 76 12 54 Z"
        fill={primary}
        stroke={secondary}
        strokeWidth="7"
        strokeLinejoin="round"
      />
      <text
        x="50"
        y="58"
        textAnchor="middle"
        fontFamily="system-ui, sans-serif"
        fontWeight="800"
        fontSize="30"
        fill={readableOn(primary)}
      >
        {club.short}
      </text>
    </svg>
  );
}

const SHIRT =
  "M30 12 L12 24 L4 46 L22 52 L26 44 V92 H74 V44 L78 52 L96 46 L88 24 L70 12 C64 20 36 20 30 12 Z";

/** A club's home shirt, with its pattern. */
export function Kit({ club, size = 56 }: { club: Team; size?: number }) {
  const id = useId();
  const { primary, secondary } = club.colors;
  return (
    <svg
      role="img"
      aria-label={`${club.name} home kit`}
      width={size}
      height={size}
      viewBox="0 0 100 100"
      style={{ flex: "none" }}
    >
      <defs>
        <clipPath id={`${id}-clip`}>
          <path d={SHIRT} />
        </clipPath>
      </defs>
      <g clipPath={`url(#${id}-clip)`}>
        <rect width="100" height="100" fill={primary} />
        {club.pattern === "stripes"
          ? [20, 36, 52, 68].map((x) => (
              <rect key={x} x={x} y="0" width="8" height="100" fill={secondary} />
            ))
          : null}
        {club.pattern === "hoops"
          ? [20, 38, 56, 74].map((y) => (
              <rect key={y} x="0" y={y} width="100" height="8" fill={secondary} />
            ))
          : null}
        {club.pattern === "halves" ? (
          <rect x="50" y="0" width="50" height="100" fill={secondary} />
        ) : null}
        {club.pattern === "sash" ? (
          <polygon points="20,12 40,12 90,92 70,92" fill={secondary} />
        ) : null}
      </g>
      <path
        d={SHIRT}
        fill="none"
        stroke={secondary === "#ffffff" ? primary : secondary}
        strokeWidth="3"
        strokeLinejoin="round"
      />
      <path
        d="M36 14 C42 24 58 24 64 14"
        fill="none"
        stroke={secondary}
        strokeWidth="5"
        strokeLinecap="round"
      />
      <path
        d="M36 14 C42 24 58 24 64 14"
        fill="none"
        stroke={readableOn(primary) === "#111111" ? "#111111" : primary}
        strokeWidth="1"
        opacity="0.5"
      />
    </svg>
  );
}
