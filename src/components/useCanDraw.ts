import { useSyncExternalStore } from "react";
import { canDraw } from "./canDraw";

let able: boolean | null = null;
const never = () => () => {};

/** Whether this browser can draw in 3D. Where it cannot, moments are rolled for with dice. */
export const useCanDraw = (): boolean =>
  useSyncExternalStore(
    never,
    () => (able ??= canDraw()),
    () => false,
  );
