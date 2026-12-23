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
import { keeperPose } from "@/game/pitch/keeper";
import { BALL_RADIUS, strikePose } from "@/game/pitch/strike";
import type { Vec } from "@/game/pitch/vec";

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

const target = { x: number("x", 0), y: number("y", 0) };
const flight = keeper ? fly({ from: [1, BALL_RADIUS, 18], target, speed, bend: 0 }) : null;
const OFFSETS = new Map<string, Vec>([
  ["side", [-5.2, 1.3, 0]],
  ["behind", [1.8, 1.9, -4.8]],
  ["front", [0.5, 1.3, 5.2]],
]);

for (let i = 0; i < frames; i++) {
  const time = from + ((to - from) * i) / Math.max(1, frames - 1);
  const pose = flight ? keeperPose(time, flight) : strikePose(time);
  figure.pose(pose);
  if (flight) ball.position.set(...flight.positionAt(time));
  else ball.position.set(0, BALL_RADIUS, Math.max(0, time) * 24);

  const camera = new PerspectiveCamera(flight ? 30 : 26, WIDTH / HEIGHT, 0.1, 100);
  const [x, , z] = flight ? [target.x * 0.5, 0, pose.pelvis[2]] : pose.pelvis;
  const [dx, dy, dz] = flight ? [0, 1.5, 7.5] : OFFSETS.get(view)!;
  camera.position.set(x + dx, dy, z + dz);
  camera.lookAt(x, flight ? 1 : 0.85, z);

  const left = (i % COLUMNS) * WIDTH;
  const bottom = (rows - 1 - Math.floor(i / COLUMNS)) * HEIGHT;
  renderer.setViewport(left, bottom, WIDTH, HEIGHT);
  renderer.setScissor(left, bottom, WIDTH, HEIGHT);
  renderer.render(scene, camera);
}
document.title = "done";
