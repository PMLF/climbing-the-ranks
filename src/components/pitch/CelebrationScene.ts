import {
  Color,
  DoubleSide,
  Group,
  InstancedMesh,
  Matrix4,
  MeshBasicMaterial,
  PlaneGeometry,
  Quaternion,
  Euler,
  Vector3,
} from "three";
import type { Prize } from "@/game/honours";
import {
  APART,
  cheeringPose,
  LIFT,
  LIFTED,
  lifterPose,
  ownPrizeAt,
  playerLifts,
  scarfPose,
  STAND,
  trophyAt,
  winnerPose,
} from "@/game/pitch/celebrate";
import { mix, smooth, type Vec } from "@/game/pitch/vec";
import { createRng } from "@/game/rng";
import { Figure } from "./Figure";
import { framed, standing, type CameraShot, type Look as Facing } from "./framing";
import { PRIZES, teamOf, type Cast } from "./looks";
import {
  buildCup,
  buildGoldenBall,
  buildGoldenBoot,
  buildPlinth,
  buildScarf,
  buildSteps,
  STEP,
} from "./prizes";
import { PitchView } from "./PitchView";

/** Where it takes place, from the goal line. */
const OUT = 9;
/** Where the others stand on the steps, as right, step and back. */
const TEAM: readonly Vec[] = [
  [-1.25, 1, -1.05],
  [1.25, 1, -1.05],
  [-0.05, 1, -1.05],
  [-2.05, 0, 0],
  [2.05, 0, 0],
  [-0.72, 2, -1.85],
  [0.72, 2, -1.85],
  [2.05, 2, -1.85],
  [-2.05, 2, -1.85],
];
/** On the grass, around whoever has the scarf. */
const HUDDLE: readonly Vec[] = [
  [-0.98, 0, -0.75],
  [0.98, 0, -0.7],
  [-1.75, 0, -0.4],
  [1.75, 0, -0.35],
  [-0.5, 0, -1.45],
  [0.5, 0, -1.5],
  [-1.4, 0, -1.4],
  [1.4, 0, -1.35],
];

/** By then everything has been seen, though the party goes on. */
const LASTS = 9;

const PIECES = 240;
/** Paper falls from this high, this fast. */
const HIGH = 6.5;
const FALLS = 0.95;

/** Something was won: the team and its trophy, a scarf in the air, or a prize of his own. */
export class CelebrationScene extends PitchView {
  private readonly player: Figure;
  private readonly captain: Figure | null = null;
  private readonly team: { figure: Figure; phase: number }[] = [];
  private readonly prize: Group;
  private readonly paper: InstancedMesh;
  private readonly pieces: { at: Vec; turn: number; sway: number }[];
  /** Everything stands on this, `floor` above the grass for the two at the front. */
  private readonly place = new Group();
  private readonly floor: number;
  private time = 0;
  private replaying = false;
  protected override readonly across = [38, 40] as const;
  protected override readonly tall = [24, 62] as const;

  /** Throws when the browser cannot draw in 3D. */
  constructor(
    canvas: HTMLCanvasElement,
    private readonly what: Prize,
    /** The player wears the armband. */
    private readonly leads: boolean,
    cast: Cast,
    /** It has been watched again. */
    private readonly onEnd: () => void,
  ) {
    super(canvas, cast.fans, OUT);
    const colors = [cast.mate.shirt, cast.mate.trim] as const;
    this.player = new Figure(cast.player, cast.number);
    this.place.position.z = OUT;
    this.place.add(this.player.group);
    const together = what === "trophy" || what === "promotion";
    this.floor = what === "trophy" ? STEP : 0;
    if (together) {
      const spots = what === "trophy" ? TEAM : HUDDLE;
      teamOf(cast.mate, spots.length).forEach((look, i) => {
        const figure = new Figure(look);
        const [x, step, z] = spots[i]!;
        figure.group.position.set(x, this.floor + step * STEP, z);
        this.team.push({ figure, phase: (i * 0.37) % 1 });
        this.place.add(figure.group);
      });
    }
    if (what === "trophy") {
      this.place.add(buildSteps());
      if (!leads) {
        this.captain = new Figure(cast.mate);
        this.captain.group.position.set(-APART, this.floor, 0);
        this.place.add(this.captain.group);
      }
    }
    this.player.group.position.set(what === "trophy" && !leads ? APART : 0, this.floor, 0);
    this.prize =
      what === "trophy"
        ? buildCup(colors)
        : what === "promotion"
          ? buildScarf(colors)
          : what === "boot"
            ? buildGoldenBoot()
            : buildGoldenBall();
    this.place.add(this.prize);
    if (!together) {
      const plinth = buildPlinth(STAND[1]);
      plinth.position.set(STAND[0], 0, STAND[2]);
      this.place.add(plinth);
    }

    const rng = createRng(7);
    this.pieces = Array.from({ length: PIECES }, () => ({
      at: [rng.next() * 9 - 4.5, rng.next() * HIGH, rng.next() * 5 - 3],
      turn: rng.next() * 6,
      sway: 0.5 + rng.next(),
    }));
    this.paper = new InstancedMesh(
      new PlaneGeometry(0.075, 0.11),
      new MeshBasicMaterial({ side: DoubleSide }),
      PIECES,
    );
    this.paper.frustumCulled = false;
    const shades = together ? [...colors, PRIZES.confetti[0]] : PRIZES.confetti;
    this.pieces.forEach((_, i) => this.paper.setColorAt(i, new Color(shades[i % shades.length]!)));
    this.place.add(this.paper);
    this.scene.add(this.place);
    this.start();
  }

  replay(): void {
    this.cut();
    this.time = 0;
    this.replaying = true;
    this.quiet = false;
  }

  protected get settled(): boolean {
    return this.still || this.time > this.lifts;
  }

  protected get over(): boolean {
    return this.time > LASTS;
  }

  /** When there is something to cheer. */
  private get lifts(): number {
    return this.what === "promotion" ? 0.5 : LIFT;
  }

  protected step(passed: number): CameraShot {
    this.time += passed;
    if (this.replaying && this.over) {
      this.replaying = false;
      this.onEnd();
    }
    // For those who ask for less motion it is a picture of the best moment.
    const time = this.still ? LIFTED : this.time;
    const since = time - this.lifts;
    this.pose(time, since);
    this.scatter(since);
    this.cheer(since);
    return this.watch(time);
  }

  private pose(time: number, since: number): void {
    const { what, leads, prize, floor } = this;
    if (what === "trophy") {
      this.player.pose(lifterPose("player", time, leads));
      this.captain?.pose(lifterPose("captain", time, leads));
      const [x, y, z] = trophyAt(time, leads);
      prize.position.set(x, y + floor, z);
    } else if (what === "promotion") {
      const pose = scarfPose(time);
      this.player.pose(pose);
      const [left, right] = pose.hands;
      prize.position.set(...mix(left, right, 0.5));
      prize.position.z += 0.05;
    } else {
      this.player.pose(winnerPose(time));
      prize.position.set(...ownPrizeAt(time));
      prize.rotation.y = 0.5 * Math.sin(Math.max(0, time - LIFTED) * 0.9);
    }
    for (const { figure, phase } of this.team) {
      figure.pose(cheeringPose(time, phase, { since }));
    }
  }

  private scatter(since: number): void {
    this.paper.visible = since > 0;
    const matrix = new Matrix4();
    this.pieces.forEach(({ at: [x, y, z], turn, sway }, i) => {
      // It all starts above the picture, and comes round again once it is down.
      const fallen = since * FALLS * (0.8 + sway * 0.3) - y;
      const height = HIGH - (((fallen % HIGH) + HIGH) % HIGH);
      const round = turn + since * 2.5 * sway;
      matrix.compose(
        new Vector3(x + Math.sin(round) * 0.25, height, z),
        new Quaternion().setFromEuler(new Euler(round, turn, round * 0.7)),
        new Vector3().setScalar(fallen > 0 || this.still ? 1 : 0),
      );
      this.paper.setMatrixAt(i, matrix);
    });
    this.paper.instanceMatrix.needsUpdate = true;
  }

  /** Close to whoever lifts it, and then everybody, going slowly round them. */
  private watch(time: number): CameraShot {
    const { what, floor } = this;
    const turn = this.still ? 0.12 : -0.34 + 0.6 * smooth(time, 0, 9) + 0.1 * Math.sin(time * 0.3);
    const facing: Facing = { turn, down: 0.1 };
    const around = (half: number, top: number, back = 0): Vec[] =>
      [-half, half].flatMap((x) => [
        ...standing(x, OUT + back),
        [x * 0.8, floor + top, OUT + back] satisfies Vec,
      ]);
    const near = framed(around(what === "trophy" ? 0.7 : 0.35, 2.2), facing, this.lens);
    if (what === "ball" || what === "boot") {
      const wide = framed(around(0.65, 2.55), facing, this.lens);
      const back = smooth(time, 0.8, 2) * (1 - 0.75 * smooth(time, 4.4, 6));
      return { from: mix(near.from, wide.from, back), at: mix(near.at, wide.at, back) };
    }
    const wide = framed(around(what === "trophy" ? 1.75 : 1.3, 2.75), facing, this.lens);
    const own = playerLifts(this.leads);
    const open =
      what === "promotion"
        ? smooth(time, 0.2, 2)
        : smooth(time, LIFT, LIFT + 1.4) * (1 - 0.35 * smooth(time, own - 0.4, own + 1));
    return { from: mix(near.from, wide.from, open), at: mix(near.at, wide.at, open) };
  }
}
