import { useId } from "react";
import type { Kit as Outfit } from "@/game/clubs/kits";
import type { Team } from "@/game/national/nations";
import { readableOn } from "./colors";

/** Where it stands inside another picture. */
interface Place {
  x?: number;
  y?: number;
}

/** A club's or a country's badge: a shield in its colours with three letters. */
export function Badge({ club, size = 40, ...at }: { club: Team; size?: number } & Place) {
  const { primary, secondary } = club.home;
  return (
    <svg
      {...at}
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

const SHORTS = "M28 96 H72 L76 124 H53 L50 108 L47 124 H24 Z";

/** The parts of a shirt in its second colour. */
function Pattern({ pattern, color }: Pick<Outfit, "pattern"> & { color: string }) {
  const bar = (x: number, y: number, width: number, height: number) => (
    <rect key={`${x}-${y}`} x={x} y={y} width={width} height={height} fill={color} />
  );
  switch (pattern) {
    case "solid":
      return null;
    case "stripes":
      return [10, 28, 46, 64, 82].map((x) => bar(x, 0, 8, 100));
    case "hoops":
      return [20, 38, 56, 74].map((y) => bar(0, y, 100, 8));
    case "halves":
      return bar(50, 0, 50, 100);
    case "quarters":
      return [bar(50, 0, 50, 52), bar(0, 52, 50, 48)];
    case "centre":
      return bar(39, 0, 22, 100);
    case "band":
      return bar(0, 42, 100, 16);
    case "sash":
      return <polygon points="20,12 40,12 90,92 70,92" fill={color} />;
    case "sleeves":
      return [
        <polygon key="left" points="0,0 28,12 26,56 0,60" fill={color} />,
        <polygon key="right" points="100,0 72,12 74,56 100,60" fill={color} />,
      ];
  }
}

/** What a team wears: shirt and shorts, at home or away. */
export function Kit({
  club,
  worn = club.home,
  size = 56,
  number,
  ...at
}: {
  club: Team;
  worn?: Outfit;
  size?: number;
  /** Shows the back, with this on it. */
  number?: number;
} & Place) {
  const id = useId();
  const { primary, secondary, shorts } = worn;
  // Outlined so that white shows on a light page and black on a dark one.
  const edge = { fill: "none", stroke: "currentColor", strokeOpacity: 0.45, strokeWidth: 2 };
  return (
    <svg
      {...at}
      role="img"
      aria-label={`${club.name} ${worn === club.home ? "home" : "away"} kit${number ? `, number ${number}` : ""}`}
      width={size}
      height={size * 1.28}
      viewBox="0 0 100 128"
      style={{ flex: "none" }}
    >
      <defs>
        <clipPath id={`${id}-clip`}>
          <path d={SHIRT} />
        </clipPath>
      </defs>
      <path d={SHORTS} fill={shorts} />
      <path d={SHORTS} {...edge} strokeLinejoin="round" />
      <g clipPath={`url(#${id}-clip)`}>
        <rect width="100" height="100" fill={primary} />
        <Pattern pattern={worn.pattern} color={secondary} />
        {number ? (
          <text
            x="50"
            y="72"
            textAnchor="middle"
            fontFamily="system-ui, sans-serif"
            fontWeight="800"
            fontSize="40"
            fill={readableOn(primary)}
            stroke={primary}
            strokeWidth="6"
            paintOrder="stroke"
          >
            {number}
          </text>
        ) : null}
      </g>
      <path d={SHIRT} {...edge} strokeLinejoin="round" />
      <path
        d={number ? "M34 14 C42 18 58 18 66 14" : "M36 14 C42 24 58 24 64 14"}
        fill="none"
        stroke={secondary}
        strokeWidth="5"
        strokeLinecap="round"
      />
    </svg>
  );
}
