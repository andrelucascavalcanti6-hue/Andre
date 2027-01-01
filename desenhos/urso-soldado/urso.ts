// Urso 3D: anda em quatro patas (up 0) ou em pé (up 1). Mesmo traço dos bonecos de chars.ts.
import * as THREE from "three";
import { toon, GRADMAP } from "./chars";
import { NOINK } from "../pisa/ink";
export type Cara = "smile" | "happy" | "sad" | "shock" | "neutral" | "sono" | "bravo";
const cache = new Map<string, THREE.CanvasTexture>();
const olhos = (c: Cara, bl: number) => {
  const key = c + bl, hit = cache.get(key); if (hit) return hit;
  const cv = document.createElement("canvas"); cv.width = cv.height = 256; const g = cv.getContext("2d")!; g.strokeStyle = g.fillStyle = "#1a0f14"; g.lineCap = "round"; g.lineWidth = 10;
  for (const s of [-1, 1]) { const x = 128 + s * 52, y = 118, big = c === "shock";
    if (c === "happy" || c === "sono" || bl >= 1) { const d = c === "sono" ? 12 : -18; g.beginPath(); g.moveTo(x - 19, y + 2); g.quadraticCurveTo(x, y + d * 1.4, x + 19, y + 2); g.stroke(); }
    else { const ry = (big ? 25 : 20) * (bl ? 0.45 : 1), rx = big ? 19 : 15; if (big) { g.fillStyle = "#fffaf0"; g.beginPath(); g.ellipse(x, y, rx + 9, ry + 9, 0, 0, 7); g.fill(); } g.fillStyle = "#1a0f14"; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 7); g.fill(); g.fillStyle = "#fff"; g.beginPath(); g.arc(x + 5, y - ry * 0.35, 6, 0, 7); g.fill(); g.fillStyle = "#1a0f14"; }
    const [di, de] = c === "sad" ? [-62, -40] : c === "bravo" ? [-32, -52] : big ? [-64, -58] : [-46, -44]; g.beginPath(); g.moveTo(x - s * 20, y + di); g.lineTo(x + s * 20, y + de); g.stroke(); }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; cache.set(key, t); return t;
};
/** pelo em traços de pincel, multiplicado pela cor */
const pelagem = (rx: number, ry: number) => { const cv = document.createElement("canvas"); cv.width = cv.height = 512; const g = cv.getContext("2d")!; g.fillStyle = "#fff"; g.fillRect(0, 0, 512, 512); g.lineCap = "round"; let s = 7; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 260; i++) { const x = rnd() * 512, y = rnd() * 512, l = 14 + rnd() * 24, esc = rnd() < 0.62; g.strokeStyle = esc ? `rgba(70,30,10,${0.16 + rnd() * 0.2})` : `rgba(255,214,150,${0.25 + rnd() * 0.25})`; g.lineWidth = 2.5 + rnd() * 3; for (const [ox, oy] of [[0, 0], [512, 0], [0, 512], [-512, 0], [0, -512]]) for (let k = 0; k < 2 + (i % 2); k++) { g.beginPath(); g.moveTo(x + ox + k * 9, y + oy + (k % 2) * 5); g.quadraticCurveTo(x + ox + k * 9 + 5, y + oy + l * 0.5, x + ox + k * 9 - 2, y + oy + l); g.stroke(); } }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = 8; return t; };
const cap = (r: number, l: number) => { const g = new THREE.CapsuleGeometry(r, l, 6, 16); g.translate(0, -l / 2, 0); return g; };
type Perna = { r: THREE.Group; m: THREE.Group; p: THREE.Group };
export type PoseU = { t?: number; up?: number; walk?: number; stride?: number; sit?: number; armL?: number; armR?: number; fwdL?: number; fwdR?: number; elbowL?: number; elbowR?: number; foldR?: number; turn?: number; tilt?: number; nod?: number; lean?: number; cara?: Cara; blink?: number; ear?: number; squash?: number; hop?: number };
export class Urso {
  root = new THREE.Group(); hips = new THREE.Group(); torso = new THREE.Group(); head = new THREE.Group(); carga = new THREE.Group(); chapeu = new THREE.Group(); divisa = new THREE.Group();
  armL: Perna; armR: Perna; legL: Perna; legR: Perna; earL = new THREE.Group(); earR = new THREE.Group(); olho: THREE.MeshBasicMaterial; face: THREE.Mesh; boca: THREE.Mesh; bocaO: THREE.Mesh;
  constructor(o: { scale?: number; bebe?: boolean; cor?: string } = {}) {
    const C = (c: string) => toon(o.cor ?? c), pelo = o.cor ? C("") : new THREE.MeshToonMaterial({ color: "#a86c3e", gradientMap: GRADMAP, map: pelagem(3, 1.5) }), peloB = o.cor ? C("") : new THREE.MeshToonMaterial({ color: "#a86c3e", gradientMap: GRADMAP, map: pelagem(1.5, 1) }), claro = C("#d3a574"), esc = C("#5c3a24");
    const ad = (p: THREE.Object3D, g: THREE.BufferGeometry, m: THREE.Material, x = 0, y = 0, z = 0) => { const q = new THREE.Mesh(g, m); q.position.set(x, y, z); q.castShadow = q.receiveShadow = true; p.add(q); return q; };
    const pts = [[0, -0.24], [0.2, -0.22], [0.34, -0.08], [0.4, 0.16], [0.39, 0.42], [0.34, 0.68], [0.27, 0.9], [0.15, 1.04], [0, 1.08]].map(([x, y]) => new THREE.Vector2(x, y));
    const tg = new THREE.LatheGeometry(new THREE.SplineCurve(pts).getPoints(28).map((p) => new THREE.Vector2(Math.max(0, p.x), p.y)), 40); tg.scale(1.07, 1, 0.93); ad(this.torso, tg, pelo);
    ad(this.torso, new THREE.SphereGeometry(0.3, 40, 28), claro, 0, 0.3, 0.145).scale.set(1.0, 1.36, 0.86); const tufo = (p: THREE.Object3D, x: number, y: number, z: number, rx: number, rz: number, r = 0.05, h = 0.17, m: THREE.Material = pelo) => { const q = ad(p, new THREE.ConeGeometry(r, h, 10), m, x, y, z); q.rotation.set(rx, 0, rz); return q; };
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { tufo(this.head, s * (0.315 - i * 0.03), -0.08 - i * 0.075, 0.03, 0, -s * (1.9 + i * 0.25), 0.062, 0.13); }
    const perna = (pai: THREE.Object3D, r: number, l: number, x: number, y: number, z: number): Perna => { const a = new THREE.Group(), m = new THREE.Group(), p = new THREE.Group(); a.position.set(x, y, z); ad(a, cap(r, l), peloB); m.position.y = -l; ad(m, cap(r * 0.92, l), peloB); p.position.y = -l; m.add(p); a.add(m); ad(p, new THREE.SphereGeometry(r * 1.1, 18, 14), esc, 0, 0.005, 0.045).scale.set(1, 0.72, 1.3); for (let i = -1; i <= 1; i++) ad(p, new THREE.SphereGeometry(r * 0.4, 12, 10), esc, i * r * 0.62, -0.01, r * (1.55 - Math.abs(i) * 0.18)); pai.add(a); return { r: a, m, p }; };
    this.armL = perna(this.torso, 0.108, 0.32, -0.29, 0.8, 0.02); this.armR = perna(this.torso, 0.108, 0.32, 0.29, 0.8, 0.02); this.legL = perna(this.hips, 0.13, 0.25, -0.2, 0, 0); this.legR = perna(this.hips, 0.13, 0.25, 0.2, 0, 0);
    const H = this.head; ad(H, new THREE.SphereGeometry(0.34, 40, 28), pelo).scale.set(1.04, 0.95, 0.94); ad(H, new THREE.SphereGeometry(0.17, 28, 20), claro, 0, -0.1, 0.27).scale.set(1.05, 0.8, 1); ad(H, new THREE.SphereGeometry(0.06, 18, 14), C("#1d1218"), 0, -0.035, 0.425).scale.set(1.25, 0.85, 0.8);
    for (const [e, s] of [[this.earL, -1], [this.earR, 1]] as [THREE.Group, number][]) { e.position.set(s * 0.25, 0.22, -0.02); ad(e, new THREE.SphereGeometry(0.11, 18, 14), pelo, 0, 0.04, 0).scale.z = 0.6; ad(e, new THREE.SphereGeometry(0.065, 14, 10), claro, 0, 0.04, 0.045).scale.z = 0.5; H.add(e); }
    this.olho = new THREE.MeshBasicMaterial({ map: olhos("smile", 0), transparent: true, depthWrite: false }); this.face = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.5), this.olho); this.face.position.set(0, 0.05, 0.325); this.face.rotation.x = -0.1; this.face.layers.set(NOINK); this.face.renderOrder = 2; H.add(this.face);
    const ink = new THREE.MeshBasicMaterial({ color: "#1a0f14" }); this.boca = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.011, 8, 18, Math.PI), ink); this.bocaO = new THREE.Mesh(new THREE.SphereGeometry(0.05, 14, 10), ink); for (const b of [this.boca, this.bocaO]) { b.position.set(0, -0.14, 0.43); b.layers.set(NOINK); H.add(b); }
    if (o.cor) this.face.visible = this.boca.visible = this.bocaO.visible = false;
    // boina verde com as cores da Polônia, de ladinho
    const bo = this.chapeu; ad(bo, new THREE.SphereGeometry(0.26, 30, 18), C("#5d6a3c"), 0.03, 0.06, 0).scale.set(1.05, 0.38, 1); ad(bo, new THREE.CylinderGeometry(0.215, 0.215, 0.055, 30), C("#3c4528")); ad(bo, new THREE.BoxGeometry(0.1, 0.045, 0.02), C("#f6f2ea"), -0.06, 0.105, 0.262); ad(bo, new THREE.BoxGeometry(0.1, 0.045, 0.02), C("#d23a3a"), -0.06, 0.06, 0.266); bo.position.set(0.03, 0.29, 0.02); bo.rotation.z = -0.14; H.add(bo);
    for (let i = 0; i < 2; i++) for (const s of [-1, 1]) { const q = ad(this.divisa, new THREE.BoxGeometry(0.025, 0.035, 0.1), C("#ffd24a"), 0.115, -0.1 - i * 0.065, s * 0.035); q.rotation.x = s * 0.6; } this.armR.r.add(this.divisa); this.divisa.visible = false; this.divisa.scale.setScalar(1.7); this.divisa.position.set(-0.08, 0.06, 0);
    this.carga.position.set(0, 0.5, 0.56); this.torso.add(this.carga, H); this.hips.add(this.torso); this.root.add(this.hips); this.root.scale.setScalar(o.scale ?? 1); if (o.bebe) H.scale.setScalar(1.3);
  }
  pose(p: PoseU) {
    const t = p.t ?? 0, up = p.up ?? 1, th = (1 - up) * 1.42, w = p.walk, st = p.stride ?? 1, ph = (w ?? 0) * Math.PI * 2, sw = w === undefined ? 0 : Math.sin(ph) * 0.5 * st, sit = p.sit ?? 0;
    this.hips.position.y = 0.59 - sit * 0.33 + (p.hop ?? 0) + (w === undefined ? 0 : Math.abs(Math.cos(ph)) * 0.045 * st); this.hips.rotation.z = w === undefined ? Math.sin(t * 1.3) * 0.012 : Math.sin(ph) * 0.07 * st;
    this.torso.rotation.x = th - (p.lean ?? 0) * up; const sq = p.squash ?? 0, br = 1 + Math.sin(t * 2.2) * 0.013; this.torso.scale.set(1 + sq * 0.5, br * (1 - sq), 1 + sq * 0.5);
    const kn = (s: number) => (w === undefined ? 0.04 : Math.max(0, Math.cos(ph) * s) * 0.6 * st);
    for (const [l, s] of [[this.legL, -1], [this.legR, 1]] as [Perna, number][]) { l.r.rotation.set(s * sw * (1 - sit) - 1.42 * sit, 0, s * 0.28 * sit); l.m.rotation.x = kn(-s) * (1 - sit); }
    const q = 1 - up;
    for (const [a, s, ab, fw, el] of [[this.armL, -1, p.armL ?? 0.2, p.fwdL ?? 0, p.elbowL ?? 0.3], [this.armR, 1, p.armR ?? 0.2, p.fwdR ?? 0, p.elbowR ?? 0.3]] as [Perna, number, number, number, number][]) { a.r.rotation.set(-th - up * fw - s * sw * (q + up * 0.8), 0, s * ab * up); a.m.rotation.set(-el * up + kn(s) * q * 0.8, 0, s > 0 ? (p.foldR ?? 0) * up : 0); }
    const H = this.head; H.position.set(0, 1.0 + 0.2 * up, -0.34 * q + 0.03 * up); H.rotation.set(-th + (p.lean ?? 0) * up + (p.nod ?? 0), 0, 0); H.rotateY(p.turn ?? 0); H.rotateZ((p.tilt ?? 0) + Math.sin(t * 1.6) * 0.015);
    const e = p.ear ?? 0; this.earL.rotation.z = e * 0.5; this.earR.rotation.z = -e * 0.5; const c = p.cara ?? "smile"; this.olho.map = olhos(c, p.blink ?? 0); const op = c === "shock"; if (this.face.visible) { this.bocaO.visible = op; this.boca.visible = !op; } this.bocaO.scale.set(1.1, c === "shock" ? 1.2 : 0.85, 0.5); const tri = c === "sad" || c === "bravo"; this.boca.scale.setScalar(c === "happy" ? 1.35 : 1); this.boca.rotation.z = tri ? 0 : Math.PI; this.boca.position.y = tri ? -0.185 : -0.13;
  }
}
