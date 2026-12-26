import {
  Color,
  DirectionalLight,
  GridHelper,
  HemisphereLight,
  Mesh,
  MeshStandardMaterial,
  PCFShadowMap,
  PerspectiveCamera,
  PlaneGeometry,
  Scene,
  WebGLRenderer,
} from "three";
import { Figure } from "@/components/pitch/Figure";
import { HOME_LOOK, KEEPER_LOOK } from "@/components/pitch/looks";
import { buildBall } from "@/components/pitch/scenery";
import { fly } from "@/game/pitch/ball";
import { buildSkeleton } from "@/game/pitch/body";
import { BEST, crossAt, decideHeader, headerFrom, headerPose } from "@/game/pitch/header";
import { ballAtFeet, kickerBody, struckAt } from "@/game/pitch/kick";
import { keeperPose } from "@/game/pitch/keeper";
import { BALL_RADIUS, strikePose } from "@/game/pitch/strike";
import {
  decideTackle,
  defenderPose,
  forwardPose,
  tackledBall,
  type Duel,
} from "@/game/pitch/tackle";
import type { Vec } from "@/game/pitch/vec";
import { createRng } from "@/game/rng";

const query = new URLSearchParams(location.search);
const number = (name: string, fallback: number) => Number(query.get(name) ?? fallback);
const from = number("from", -0.5);
const to = number("to", 0.5);
const frames = number("n", 12);
const view = query.get("view") ?? "side";
const keeper = query.has("x");
const speed = number("speed", 25);

const COLUMNS = 6;
const WIDTH = 300;
const HEIGHT = 330;
const rows = Math.ceil(frames / COLUMNS);

const renderer = new WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setSize(COLUMNS * WIDTH, rows * HEIGHT);
renderer.setScissorTest(true);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = PCFShadowMap;
document.body.append(renderer.domElement);

const scene = new Scene();
scene.background = new Color("#4f9a63");
scene.add(new HemisphereLight("#dff", "#354", 1.6));
const sun = new DirectionalLight("#fff", 2.6);
sun.position.set(-3, 8, 3);
sun.castShadow = true;
Object.assign(sun.shadow.camera, { left: -5, right: 5, top: 5, bottom: -5 });
scene.add(sun);
const ground = new Mesh(new PlaneGeometry(40, 40), new MeshStandardMaterial({ color: "#3f8a55" }));
ground.rotation.x = -Math.PI / 2;
ground.receiveShadow = true;
scene.add(ground, new GridHelper(40, 80, "#579c6b", "#579c6b"));

const figure = new Figure(keeper ? KEEPER_LOOK : HOME_LOOK);
const ball = buildBall();
scene.add(figure.group, ball);

/** With `tackle`, the time the slide starts, both players of a tackle are drawn. */
const duel: Duel = {
  style: query.has("stand") ? "stand" : "slide",
  window: number("window", 0.35),
  strides: (query.get("strides") ?? "2,2,2").split(",").map(Number),
  mirrored: false,
  across: 0,
  out: 0,
};
const tackle = query.has("tackle") ? decideTackle(number("tackle", 0), duel) : null;
const other = new Figure(KEEPER_LOOK);
other.group.visible = tackle !== null;
scene.add(other.group);

/** With `header`, how many seconds early (below 0) or late the jump is. */
const chance = headerFrom(0, 7.5, 0.5);
const header = query.has("header")
  ? decideHeader(
      { at: BEST + number("header", 0), aim: { x: -2, y: 1 } },
      0.2,
      chance,
      createRng(1),
    )
  : null;
/** From the pitch to the player's own directions, in which the movement is worked out. */
const own = ([x, y, z]: Vec): Vec => [chance.spot[0] - x, y, chance.spot[2] - z];
const headed = (time: number): Vec =>
  own(header?.flight && time > 0 ? header.flight.positionAt(time) : crossAt(time, chance));

/** With `kick`, a run with the ball that ends in a shot, or in a pass with `inside`. */
const kick = query.has("kick")
  ? { time: number("kick", 1.5), yaw: number("yaw", 0), inside: query.has("inside") }
  : null;
const jogging = (time: number) => time * number("rate", 1);
function kicked(time: number): Vec {
  if (time <= kick!.time) return ballAtFeet(time, jogging, kick);
  const [x, y, z] = struckAt(jogging, kick!);
  const [angle, far] = [(kick!.yaw * Math.PI) / 180, (time - kick!.time) * 12];
  return [x - Math.sin(angle) * far, y, z + Math.cos(angle) * far];
}

const target = { x: number("x", 0), y: number("y", 0) };
const flight = keeper ? fly({ from: [1, BALL_RADIUS, 18], target, speed, bend: 0 }) : null;
const OFFSETS = new Map<string, Vec>([
  ["side", [-5.2, 1.3, 0]],
  ["behind", [1.8, 1.9, -4.8]],
  ["front", [0.5, 1.3, 5.2]],
]);

for (let i = 0; i < frames; i++) {
  const time = from + ((to - from) * i) / Math.max(1, frames - 1);
  const pose = kick
    ? buildSkeleton(kickerBody(time, jogging, kick))
    : header
      ? headerPose(time, header, headed(time))
      : tackle
        ? defenderPose(time, tackle, duel)
        : flight
          ? keeperPose(time, flight)
          : strikePose(time);
  figure.pose(pose);
  if (kick) ball.position.set(...kicked(time));
  else if (header) ball.position.set(...headed(time));
  else if (tackle) {
    other.pose(forwardPose(time, tackle, duel));
    ball.position.set(...tackledBall(time, tackle, duel));
  } else if (flight) ball.position.set(...flight.positionAt(time));
  else ball.position.set(0, BALL_RADIUS, Math.max(0, time) * 24);

  const camera = new PerspectiveCamera(flight ? 30 : 26, WIDTH / HEIGHT, 0.1, 100);
  const [x, , z] = flight ? [target.x * 0.5, 0, pose.pelvis[2]] : pose.pelvis;
  const [dx, dy, dz] = flight ? [0, 1.5, 7.5] : OFFSETS.get(view)!;
  camera.position.set(x + dx, dy, z + dz);
  camera.lookAt(x, flight ? 1 : 0.85, z);

  if (header && view === "side") {
    camera.position.set(-5.6, 1.5, z);
    camera.lookAt(0, 1.35, z);
  }
  if (tackle && view === "side") {
    camera.fov = 34;
    camera.updateProjectionMatrix();
    camera.position.set(-5.5, 1.7, z + 2.6);
    camera.lookAt(0.4, 0.7, z);
  }

  const left = (i % COLUMNS) * WIDTH;
  const bottom = (rows - 1 - Math.floor(i / COLUMNS)) * HEIGHT;
  renderer.setViewport(left, bottom, WIDTH, HEIGHT);
  renderer.setScissor(left, bottom, WIDTH, HEIGHT);
  renderer.render(scene, camera);
}
document.title = "done";
