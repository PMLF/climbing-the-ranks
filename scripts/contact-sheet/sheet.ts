import * as T from "three";
import { Figure } from "@/components/pitch/Figure";
import { strikePose, BALL_RADIUS } from "@/game/pitch/strike";
import { keeperPose } from "@/game/pitch/keeper";
import { fly } from "@/game/pitch/ball";
const q = new URLSearchParams(location.search);
const from = +q.get("from")!,
  to = +q.get("to")!,
  n = +(q.get("n") ?? 12),
  view = q.get("view") ?? "side",
  kx = q.get("x"),
  cols = 6,
  w = 300,
  h = 330;
const r = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
const rows = Math.ceil(n / cols);
r.setSize(cols * w, rows * h);
document.body.append(r.domElement);
r.setScissorTest(true);
r.shadowMap.enabled = true;
r.shadowMap.type = T.PCFShadowMap;
const s = new T.Scene();
s.background = new T.Color("#4f9a63");
s.add(new T.HemisphereLight("#dff", "#354", 1.6));
const d = new T.DirectionalLight("#fff", 2.6);
d.position.set(-3, 8, 3);
d.castShadow = true;
d.shadow.camera.left = -5;
d.shadow.camera.right = 5;
d.shadow.camera.top = 5;
d.shadow.camera.bottom = -5;
s.add(d);
const g = new T.Mesh(new T.PlaneGeometry(40, 40), new T.MeshStandardMaterial({ color: "#3f8a55" }));
g.rotation.x = -Math.PI / 2;
g.receiveShadow = true;
s.add(g);
s.add(new T.GridHelper(40, 80, "#579c6b", "#579c6b"));
const f = new Figure(
  kx
    ? {
        shirt: "#e0b13a",
        trim: "#e0b13a",
        shorts: "#1b1f1d",
        socks: "#e0b13a",
        skin: "#e8b48c",
        hair: "#17120f",
        boots: "#15181a",
        gloves: "#f2f5f0",
      }
    : {
        shirt: "#1f9d63",
        trim: "#f2f5f0",
        shorts: "#f2f5f0",
        socks: "#1f9d63",
        skin: "#e8b48c",
        hair: "#6b4423",
        boots: "#f0b429",
      },
);
s.add(f.group);
const b = new T.Mesh(
  new T.SphereGeometry(BALL_RADIUS, 24, 16),
  new T.MeshStandardMaterial({ color: "#fff" }),
);
s.add(b);
const fl = kx
  ? fly({ from: [1, 0.115, 18], target: { x: +kx, y: +q.get("y")! }, speed: 25, bend: 0 })
  : null;
for (let i = 0; i < n; i++) {
  const t = from + ((to - from) * i) / (n - 1);
  const p = fl ? keeperPose(t, { crossing: fl.crossing, arrival: fl.arrival }) : strikePose(t);
  f.pose(p);
  if (fl) {
    const a = fl.positionAt(t);
    b.position.set(a[0], a[1], a[2]);
  } else b.position.set(0, BALL_RADIUS, Math.max(0, t) * 24);
  const c = new T.PerspectiveCamera(fl ? 30 : 26, w / h, 0.1, 100);
  const px = fl ? +kx! * 0.5 : p.pelvis[0],
    pz = p.pelvis[2];
  const off = fl ? [0, 1.5, 7.5] : view === "side" ? [-5.2, 1.3, 0] : [1.8, 1.9, -4.8];
  c.position.set(px + off[0]!, off[1]!, pz + off[2]!);
  c.lookAt(px, fl ? 1 : 0.85, pz);
  const x = (i % cols) * w,
    y = (rows - 1 - Math.floor(i / cols)) * h;
  r.setViewport(x, y, w, h);
  r.setScissor(x, y, w, h);
  r.render(s, c);
}
document.title = "done";
