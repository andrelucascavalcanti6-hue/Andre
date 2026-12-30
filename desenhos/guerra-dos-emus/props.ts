// Emu 3D, metralhadora, caminhão, fazenda e adereços do desenho "A Guerra dos Emus".
import * as THREE from "three";
import { toon, GRADMAP } from "../dumont3d/chars";
import { NOINK } from "../pisa/ink";

export const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
export const hash = (i: number, s = 0) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };
export const canvasTex = (w: number, h: number, draw: (g: CanvasRenderingContext2D) => void, rep?: [number, number]) => {
  const cv = document.createElement("canvas"); cv.width = w; cv.height = h;
  draw(cv.getContext("2d")!);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); }
  return t;
};
export const M = (g: THREE.BufferGeometry, m: THREE.Material | string, x = 0, y = 0, z = 0, noink = false) => {
  const o = new THREE.Mesh(g, typeof m === "string" ? toon(m) : m);
  o.position.set(x, y, z); o.castShadow = !noink; o.receiveShadow = true;
  if (noink) o.layers.set(NOINK);
  return o;
};
export const box = (a: number, b: number, c: number) => new THREE.BoxGeometry(a, b, c);
export const cyl = (a: number, b: number, h: number, n = 20) => new THREE.CylinderGeometry(a, b, h, n);
export const sph = (r: number, a = 24, b = 16) => new THREE.SphereGeometry(r, a, b);
export const flat = (c: string, op = 1) => new THREE.MeshBasicMaterial({ color: c, transparent: op < 1, opacity: op, toneMapped: false });

// ---------------------------------------------------------------- emu
export type EmuPose = { t: number; run?: number; stride?: number; eat?: number; lid?: number; yaw?: number; tilt?: number; hop?: number; beak?: number; look?: number; stretch?: number };
const NSEG = 7, NLEN = 0.135;
export class Emu {
  root = new THREE.Group(); hips = new THREE.Group(); body = new THREE.Group();
  neck: THREE.Group[] = []; head = new THREE.Group(); lids: THREE.Mesh[] = []; jaw = new THREE.Group(); pupils: THREE.Mesh[] = [];
  legs: { top: THREE.Group; mid: THREE.Group; foot: THREE.Group }[] = [];
  constructor(public seed = 0, scale = 1) {
    const F = ["#7a5638", "#6b4a32", "#86613f"][seed % 3], F2 = "#4a3326", SK = "#7fa0b4";
    const b = M(sph(0.42, 32, 20), F); b.scale.set(0.92, 0.86, 1.25); this.body.add(b);
    // penas: gomos caídos nas costas e no rabo
    const fe = new THREE.ConeGeometry(0.13, 0.42, 7);
    for (let i = 0; i < 17; i++) {
      const row = Math.floor(i / 6), k = i % 6;
      const p = M(fe, i % 2 ? F : F2); const a = (k - 2.5) * 0.42;
      p.position.set(Math.sin(a) * 0.34, 0.12 + Math.cos(a) * 0.12 - row * 0.05, -0.12 - row * 0.19);
      p.rotation.set(-2.05 - row * 0.1, 0, -a * 0.5); this.body.add(p);
    }
    this.hips.add(this.body); this.body.position.y = 1.12;
    let par: THREE.Object3D = this.body;
    for (let i = 0; i < NSEG; i++) {
      const g = new THREE.Group(); if (i === 0) g.position.set(0, 0.16, 0.4); else g.position.y = NLEN;
      const r = 0.105 - i * 0.006;
      const s = new THREE.CapsuleGeometry(r, NLEN, 5, 14); s.translate(0, NLEN / 2, 0);
      g.add(M(s, i < 2 ? F : i > 5 ? F2 : SK)); par.add(g); this.neck.push(g); par = g;
    }
    this.head.position.y = NLEN + 0.07; par.add(this.head);
    const h = M(sph(0.17, 28, 20), F2); h.scale.set(0.95, 0.9, 1.05); this.head.add(h);
    for (let i = 0; i < 6; i++) { const c = M(new THREE.ConeGeometry(0.026, 0.2 + hash(i, seed) * 0.1, 5), F2, (i - 2.5) * 0.045, 0.2, -0.03 - (i % 2) * 0.05); c.rotation.set(-0.3 + hash(i, 3) * 0.3, 0, -(i - 2.5) * 0.2); this.head.add(c); }
    const bk = new THREE.ConeGeometry(0.085, 0.27, 12); bk.rotateX(Math.PI / 2); bk.scale(1.15, 0.55, 1);
    this.head.add(M(bk, "#2f2a30", 0, -0.02, 0.25));
    const jw = M(bk.clone().scale(0.85, 0.6, 0.86), "#51444a", 0, 0, 0.1); this.jaw.position.set(0, -0.055, 0.12); this.jaw.add(jw); this.head.add(this.jaw);
    for (const s of [-1, 1]) {
      const e = new THREE.Group(); e.position.set(0.098 * s, 0.065, 0.1); e.rotation.y = s * 0.42;
      const w = M(sph(0.082, 20, 14), "#fff8ec"); e.add(w);
      const ir = M(sph(0.05, 16, 12), "#ef8a1d", 0, 0, 0.046, true); ir.scale.z = 0.75; e.add(ir);
      const pu = M(sph(0.03, 14, 10), flat("#140d14"), 0, 0, 0.072, true); e.add(pu); this.pupils.push(pu);
      e.add(M(sph(0.011, 8, 6), flat("#ffffff"), 0.014, 0.018, 0.099, true));
      const lid = M(new THREE.SphereGeometry(0.089, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), F); e.add(lid); this.lids.push(lid);
      this.head.add(e);
    }
    for (const s of [-1, 1]) {
      const top = new THREE.Group(), mid = new THREE.Group(), foot = new THREE.Group();
      top.position.set(0.17 * s, 1.0, -0.03);
      const th = M(new THREE.SphereGeometry(0.16, 16, 12), F, 0, -0.1, 0); th.scale.set(0.85, 1.5, 1); top.add(th);
      const a = new THREE.CapsuleGeometry(0.042, 0.42, 4, 10); a.translate(0, -0.27, 0); top.add(M(a, "#5a5560"));
      mid.position.y = -0.5; top.add(mid);
      const c = new THREE.CapsuleGeometry(0.036, 0.42, 4, 10); c.translate(0, -0.23, 0); mid.add(M(c, "#5a5560"));
      foot.position.y = -0.46; mid.add(foot);
      for (const k of [-1, 0, 1]) { const toe = M(new THREE.CapsuleGeometry(0.03, 0.17, 4, 8).rotateX(Math.PI / 2), "#3d3942", k * 0.055, 0, 0.09); toe.rotation.y = k * 0.45; foot.add(toe); }
      this.hips.add(top); this.legs.push({ top, mid, foot });
    }
    this.root.add(this.hips); this.root.scale.setScalar(scale);
  }
  pose(p: EmuPose) {
    const t = p.t + this.seed * 0.73, r = p.run, st = p.stride ?? 1, e = p.eat ?? 0;
    const ph = (r ?? 0) * Math.PI * 2;
    this.legs.forEach((l, i) => {
      const a = ph + i * Math.PI, sw = r === undefined ? 0 : Math.sin(a) * 0.72 * st;
      const k = r === undefined ? 0.12 : Math.max(0, Math.cos(a)) * 1.15 * st + 0.12;
      l.top.rotation.x = -sw - 0.08 - k * 0.35; l.mid.rotation.x = k; l.foot.rotation.x = -l.top.rotation.x - k;
      if ((p.hop ?? 0) > 0.02) l.foot.rotation.x += 0.4;
    });
    const bob = r === undefined ? Math.sin(t * 2.2) * 0.008 : Math.abs(Math.sin(ph)) * 0.1 * st - 0.03;
    this.hips.position.y = bob + (p.hop ?? 0);
    this.hips.rotation.z = r === undefined ? 0 : Math.sin(ph) * 0.05 * st;
    this.body.rotation.x = e * 0.28 + (r === undefined ? 0 : 0.1 + Math.sin(ph * 2) * 0.03);
    this.body.scale.y = 1 + Math.sin(t * 2.2) * 0.012;
    // pescoço: S pra cima; comendo, dobra até o chão com bicadas
    const peck = e > 0.5 ? Math.max(0, Math.sin(t * 8.5)) * 0.09 : 0, sway = Math.sin(t * 1.4) * 0.025;
    const str = p.stretch ?? 0;
    this.neck.forEach((n, i) => {
      const up = i === 0 ? 0.42 : -0.075, dn = i === 0 ? 1.55 : 0.21;
      const lag = r === undefined ? 0 : Math.sin(ph * 2 - i * 0.5) * 0.045 * st;
      n.rotation.set(up + (dn - up) * e + lag + (e > 0.5 ? (i === 0 ? -peck * 2 : -peck * 0.3) : 0), (p.yaw ?? 0) / NSEG, sway + (p.tilt ?? 0) * 0.05);
      n.scale.y = 1 + str * 0.35;
    });
    let sum = 0; this.neck.forEach((n) => (sum += n.rotation.x));
    this.head.rotation.set(-sum - this.body.rotation.x + e * 1.25, 0, p.tilt ?? 0);
    this.head.scale.y = 1 / (1 + str * 0.35);
    const bl = (Math.floor(t * 30) % 97) < 3 ? 1 : 0, lid = Math.max(bl, p.lid ?? 0.3);
    this.lids.forEach((l) => { l.rotation.x = -1.15 + lid * 1.75; });
    this.pupils.forEach((q) => { q.position.x = (p.look ?? 0) * 0.022; });
    this.jaw.rotation.x = (p.beak ?? 0) * 0.5 + (e > 0.5 ? Math.abs(Math.sin(t * 13)) * 0.3 : 0);
  }
}

// ---------------------------------------------------------------- metralhadora com tripé
export const gun = () => {
  const g = new THREE.Group(), top = new THREE.Group(), ST = "#4a5058", DK = "#2c2f36", WD = "#8a5a33";
  const barrel = M(cyl(0.085, 0.085, 0.85), ST, 0, 0, 0.45); barrel.rotation.x = Math.PI / 2;
  const muz = M(cyl(0.05, 0.05, 0.16), DK, 0, 0, 0.94); muz.rotation.x = Math.PI / 2;
  top.add(barrel, muz, M(box(0.13, 0.16, 0.42), DK, 0, 0, -0.1), M(cyl(0.2, 0.2, 0.075, 28), DK, 0, 0.13, 0.02), M(cyl(0.05, 0.05, 0.1), ST, 0, 0.2, 0.02));
  const stock = M(box(0.075, 0.15, 0.36), WD, 0, -0.03, -0.46); stock.rotation.x = 0.12; top.add(stock);
  const flash = new THREE.Group();
  for (let i = 0; i < 5; i++) { const c = M(new THREE.ConeGeometry(0.07, 0.5 - (i % 2) * 0.16, 6).translate(0, 0.22, 0), flat(i % 2 ? "#fff3a8" : "#ffb21f"), 0, 0, 0, true); c.rotation.set(Math.PI / 2 + (i ? Math.cos(i * 1.57) * 0.6 : 0), 0, i ? Math.sin(i * 1.57) * 0.6 : 0); flash.add(c); }
  flash.position.z = 1.05; top.add(flash); top.position.y = 0.82; g.add(top);
  for (let i = 0; i < 3; i++) { const a = (i / 3) * Math.PI * 2 + Math.PI, l = M(cyl(0.024, 0.024, 0.92, 8), DK, Math.sin(a) * 0.2, 0.4, Math.cos(a) * 0.2); l.rotation.set(-Math.cos(a) * 0.46, 0, Math.sin(a) * 0.46); g.add(l); }
  return { g, top, flash };
};

export const truck = () => {
  const g = new THREE.Group(), b = new THREE.Group(), G = "#6f7a45", D = "#4d5631", K = "#26232a"; const wheels: THREE.Object3D[] = [];
  b.add(M(box(1.5, 0.16, 4.5), D, 0, 0.72, 0), M(box(1.12, 0.62, 1.15), G, 0, 1.12, 1.6), M(box(1.2, 0.1, 1.2), D, 0, 1.46, 1.6));
  b.add(M(box(1.5, 0.75, 1.05), G, 0, 1.16, 0.55), M(box(1.62, 0.1, 1.3), D, 0, 2.2, 0.5));
  for (const x of [-0.7, 0.7]) for (const z of [0.05, 1.03]) b.add(M(box(0.08, 0.75, 0.08), D, x, 1.85, z));
  b.add(M(box(1.36, 0.52, 0.03), new THREE.MeshBasicMaterial({ color: "#cfe8f5", transparent: true, opacity: 0.45 }), 0, 1.86, 1.04, true));
  b.add(M(box(0.9, 0.55, 0.06), "#2f3136", 0, 1.1, 2.19)); for (let i = -3; i <= 3; i++) b.add(M(box(0.04, 0.48, 0.03), "#c9c4b4", i * 0.11, 1.1, 2.23));
  for (const s of [-1, 1]) {
    const l = M(cyl(0.16, 0.12, 0.16), "#c9c4b4", s * 0.62, 1.22, 2.16); l.rotation.x = Math.PI / 2; b.add(l);
    const q = M(cyl(0.12, 0.12, 0.02), flat("#fff6c8"), s * 0.62, 1.22, 2.25, true); q.rotation.x = Math.PI / 2; b.add(q);
    b.add(M(box(0.07, 0.42, 2.25), "#9a7045", s * 0.82, 1.05, -1.18), M(box(0.4, 0.07, 1.15), D, s * 0.86, 1.02, 1.55));
  }
  b.add(M(box(1.7, 0.1, 2.3), "#9a7045", 0, 0.84, -1.18), M(box(1.7, 0.42, 0.07), "#9a7045", 0, 1.05, -2.3), M(box(1.5, 0.14, 0.12), "#c9c4b4", 0, 0.66, 2.35));
  g.add(b);
  for (const s of [-1, 1]) for (const z of [1.5, -1.35]) {
    const w = new THREE.Group(); const t = M(new THREE.TorusGeometry(0.36, 0.11, 12, 28), K); t.rotation.y = Math.PI / 2; w.add(t);
    const h = M(cyl(0.1, 0.1, 0.2), "#c9a24a"); h.rotation.z = Math.PI / 2; w.add(h);
    for (let i = 0; i < 4; i++) { const sp = M(box(0.05, 0.68, 0.06), "#c9a24a"); sp.rotation.x = (i / 4) * Math.PI; w.add(sp); }
    w.position.set(s * 0.82, 0.47, z); g.add(w); wheels.push(w);
  }
  return { g, b, wheels };
};

export const crate = (label = "MUNIÇÃO") => {
  const g = new THREE.Group(); g.add(M(box(0.95, 0.55, 0.6), "#a9793f", 0, 0.28, 0));
  for (const y of [0.06, 0.5]) g.add(M(box(1.0, 0.09, 0.65), "#7d5529", 0, y, 0));
  const tx = canvasTex(512, 160, (c) => { c.fillStyle = "#a9793f"; c.fillRect(0, 0, 512, 160); c.fillStyle = "#2f2018"; c.font = "900 92px Arial, sans-serif"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(label, 256, 84, 480); });
  g.add(M(new THREE.PlaneGeometry(0.86, 0.27), new THREE.MeshToonMaterial({ map: tx, gradientMap: GRADMAP }), 0, 0.28, 0.306, true));
  return g;
};
export const bale = () => { const g = new THREE.Group(); const b = M(cyl(0.75, 0.75, 1.3, 32), "#e0b043", 0, 0.75, 0); b.rotation.z = Math.PI / 2; g.add(b); for (const s of [-1, 1]) for (const r of [0.55, 0.32]) { const c = M(new THREE.TorusGeometry(r, 0.022, 6, 32), "#a87622", s * 0.655, 0.75, 0, true); c.rotation.y = Math.PI / 2; g.add(c); } return g; };
export const gum = (s = 1) => { // eucalipto
  const g = new THREE.Group(); const t = M(cyl(0.16, 0.3, 4.2, 10), "#d8cbb8", 0, 2.1, 0); t.rotation.z = 0.06; g.add(t);
  [[0, 5, 0, 1.5], [-1.2, 4.3, 0.2, 1.05], [1.25, 4.6, -0.2, 1.15], [0.3, 5.9, 0.1, 1.0]].forEach(([x, y, z, r], i) => { const c = M(sph(r, 18, 12), i % 2 ? "#6f9a4a" : "#5b8a43", x, y, z); c.scale.y = 0.72; g.add(c); });
  g.scale.setScalar(s); return g;
};
export const house = () => {
  const g = new THREE.Group(); g.add(M(box(7, 3, 5), "#e9d8b4", 0, 1.5, 0));
  const roof = new THREE.Shape(); roof.moveTo(-4.3, 0); roof.lineTo(0, 2.2); roof.lineTo(4.3, 0); roof.closePath();
  g.add(M(new THREE.ExtrudeGeometry(roof, { depth: 6, bevelEnabled: false }), "#b4452f", 0, 3, -3));
  g.add(M(box(1.1, 2.1, 0.1), "#5c3a26", 0, 1.05, 2.53)); for (const x of [-2.2, 2.2]) g.add(M(box(1.3, 1.1, 0.1), "#7fb4cf", x, 1.75, 2.53), M(box(1.5, 0.12, 0.2), "#fff4dc", x, 1.13, 2.56));
  g.add(M(box(7.6, 0.16, 1.8), "#8d6a44", 0, 0.1, 3.4), M(box(7.8, 0.14, 2), "#c65a3f", 0, 2.75, 3.4)); for (const x of [-3.6, -1.2, 1.2, 3.6]) g.add(M(box(0.13, 2.6, 0.13), "#fff4dc", x, 1.4, 4.2));
  return g;
};
export const windmill = () => {
  const g = new THREE.Group(), fan = new THREE.Group();
  for (const x of [-1, 1]) for (const z of [-1, 1]) { const l = M(cyl(0.06, 0.08, 7.3, 8), "#8b8f98", x * 0.5, 3.6, z * 0.5); l.rotation.set(-z * 0.12, 0, x * 0.12); g.add(l); }
  for (const y of [1.6, 3.4, 5.2]) g.add(M(box(1.5 - y * 0.17, 0.07, 1.5 - y * 0.17), "#8b8f98", 0, y, 0));
  for (let i = 0; i < 12; i++) { const b = M(box(0.34, 1.15, 0.03).translate(0, 0.95, 0), i % 2 ? "#e8e4da" : "#c94f3a"); b.rotation.z = (i / 12) * Math.PI * 2; fan.add(b); }
  fan.add(M(sph(0.2), "#5a5e68")); fan.position.set(0, 7.3, 0.5); g.add(fan); g.add(M(box(0.05, 0.8, 1.3), "#c94f3a", 0, 7.3, -1.1));
  return { g, fan };
};
export const board = (w: number, h: number, draw: (g: CanvasRenderingContext2D) => void, frame = "#6b4526") => {
  const g = new THREE.Group(); g.add(M(box(w + 0.24, h + 0.24, 0.1), frame));
  g.add(M(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: canvasTex(Math.round(w * 420), Math.round(h * 420), draw), toneMapped: false }), 0, 0, 0.056, true));
  return g;
};
export const cannon = () => {
  const g = new THREE.Group(), tube = new THREE.Group();
  const pr = [[0, -0.75], [0.42, -0.72], [0.46, -0.4], [0.36, 0.2], [0.3, 1.3], [0.4, 1.42], [0.4, 1.62], [0.22, 1.62], [0.2, 0.9], [0, 0.9]].map(([x, y]) => new THREE.Vector2(x, y));
  const t = M(new THREE.LatheGeometry(pr, 36), "#3b4048"); t.rotation.x = Math.PI / 2; tube.add(t); tube.position.y = 1.0; g.add(tube);
  for (const s of [-1, 1]) { const w = M(new THREE.TorusGeometry(0.62, 0.1, 12, 32), "#6b4526", s * 0.55, 0.72, -0.1); w.rotation.y = Math.PI / 2; g.add(w); for (let i = 0; i < 5; i++) { const q = M(box(0.07, 1.2, 0.08), "#8a5a33", s * 0.55, 0.72, -0.1); q.rotation.x = (i / 5) * Math.PI; g.add(q); } }
  const tr = M(box(0.3, 0.2, 1.7), "#6b4526", 0, 0.5, -0.95); tr.rotation.x = -0.3; g.add(tr);
  return { g, tube };
};
export const mosquito = () => {
  const g = new THREE.Group(); const b = M(new THREE.CapsuleGeometry(0.075, 0.24, 5, 12).rotateX(Math.PI / 2), "#5b4a63", 0, 0, -0.13); g.add(b, M(sph(0.1), "#75617e", 0, 0.03, 0.1));
  const n = M(new THREE.ConeGeometry(0.016, 0.24, 6).rotateX(Math.PI / 2), "#26202c", 0, -0.02, 0.29); g.add(n);
  for (const s of [-1, 1]) { g.add(M(sph(0.055), "#ffffff", s * 0.055, 0.09, 0.155), M(sph(0.026), flat("#140d14"), s * 0.057, 0.092, 0.205, true)); for (let i = 0; i < 3; i++) { const l = M(cyl(0.008, 0.008, 0.26, 5), "#26202c", s * 0.1, -0.12, 0.02 - i * 0.08); l.rotation.z = s * 0.5; g.add(l); } }
  const wings = [-1, 1].map((s) => { const p = new THREE.Group(); const w = M(sph(0.14, 14, 8), new THREE.MeshBasicMaterial({ color: "#e9f6ff", transparent: true, opacity: 0.75 }), s * 0.15, 0, -0.05, true); w.scale.set(1.2, 0.06, 0.6); p.add(w); p.position.y = 0.09; g.add(p); return p; });
  return { g, wings };
};
export const wheat = (n: number, x0: number, x1: number, z0: number, z1: number, seed: number) => {
  const st = new THREE.ConeGeometry(0.022, 0.8, 4).translate(0, 0.4, 0), ear = new THREE.SphereGeometry(0.055, 6, 5).scale(1, 2.6, 1).translate(0, 0.84, 0);
  const g = new THREE.Group(), o = new THREE.Object3D(), c = new THREE.Color();
  const A = new THREE.InstancedMesh(st, new THREE.MeshToonMaterial({ color: "#d9a43a", gradientMap: GRADMAP }), n), B = new THREE.InstancedMesh(ear, new THREE.MeshToonMaterial({ color: "#ffffff", gradientMap: GRADMAP }), n);
  for (let i = 0; i < n; i++) {
    const u = hash(i, seed + 2) ** 1.7;
    o.position.set(x0 + (x1 - x0) * hash(i, seed), 0, z1 + (z0 - z1) * u); o.rotation.set((hash(i, seed + 3) - 0.5) * 0.35, hash(i, seed + 4) * 6, (hash(i, seed + 5) - 0.5) * 0.35); o.scale.setScalar(0.85 + hash(i, seed + 6) * 0.4); o.scale.x *= 1.5; o.scale.z *= 1.5;
    o.updateMatrix(); A.setMatrixAt(i, o.matrix); B.setMatrixAt(i, o.matrix); B.setColorAt(i, c.set(["#f2c14a", "#e8b03a", "#f8d266"][i % 3]));
  }
  for (const m of [A, B]) { m.layers.set(NOINK); m.receiveShadow = true; m.frustumCulled = false; g.add(m); }
  return g;
};
