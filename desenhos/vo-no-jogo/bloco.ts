// Bonecos de bloco próprios (sem logotipo nem peças oficiais do Roblox). Rosto vem de chars.ts.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { toon, faceTex, type Face } from "./chars";
import { NOINK } from "../pisa/ink";
export const bloco = (p: THREE.Object3D, w: number, h: number, d: number, cor: string | THREE.Material, x = 0, y = 0, z = 0, r = 0.05) => { const m = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 4, Math.min(r, w / 2.1, h / 2.1, d / 2.1)), typeof cor === "string" ? toon(cor) : cor); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; p.add(m); return m; };
/** cara de susto exagerada: olhos enormes e boca aberta com dentes */
let SUSTO: THREE.CanvasTexture | null = null;
const susto = () => { if (SUSTO) return SUSTO; const cv = document.createElement("canvas"); cv.width = cv.height = 1024; const g = cv.getContext("2d")!; g.translate(0, 20); g.scale(2, 1.72); g.lineCap = g.lineJoin = "round"; g.strokeStyle = "#241726"; g.lineWidth = 11;
  for (const [x, r] of [[166, 74], [346, 82]]) { g.fillStyle = "#ffffff"; g.beginPath(); g.ellipse(x, 196, r, r * 1.14, 0, 0, 7); g.fill(); g.stroke(); g.fillStyle = "#241726"; g.beginPath(); g.arc(x + (256 - x) * 0.14, 204, 21, 0, 7); g.fill(); g.fillStyle = "#fff"; g.beginPath(); g.arc(x + (256 - x) * 0.14 + 7, 196, 7, 0, 7); g.fill(); }
  g.lineWidth = 19; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(256 + s * 148, 92); g.lineTo(256 + s * 54, 58); g.stroke(); } g.lineWidth = 11;
  const boca = () => { g.beginPath(); g.moveTo(166, 338); g.quadraticCurveTo(256, 286, 346, 338); g.quadraticCurveTo(378, 486, 256, 490); g.quadraticCurveTo(134, 486, 166, 338); g.closePath(); }; boca(); g.fillStyle = "#4a1024"; g.fill(); g.save(); g.clip(); g.fillStyle = "#ffffff"; g.fillRect(150, 290, 212, 58); g.fillStyle = "#f0606e"; g.beginPath(); g.ellipse(256, 490, 76, 52, 0, 0, 7); g.fill(); g.restore(); boca(); g.stroke();
  g.fillStyle = "#6fc8f8"; g.lineWidth = 7; g.strokeStyle = "#2f86c0"; for (const [x, y] of [[54, 210], [462, 176]]) { g.beginPath(); g.moveTo(x, y - 46); g.quadraticCurveTo(x + 32, y + 12, x, y + 20); g.quadraticCurveTo(x - 32, y + 12, x, y - 46); g.fill(); g.stroke(); }
  SUSTO = new THREE.CanvasTexture(cv); SUSTO.colorSpace = THREE.SRGBColorSpace; SUSTO.anisotropy = 8; return SUSTO; };
/** cara de mau: sobrancelha em V, olhar cortado, dentes cerrados, barba por fazer e cicatriz */
let MAU: THREE.CanvasTexture | null = null;
const mau = () => { if (MAU) return MAU; const cv = document.createElement("canvas"); cv.width = cv.height = 1024; const g = cv.getContext("2d")!, I = "#241726"; g.translate(0, 52); g.scale(2, 1.72); g.lineCap = g.lineJoin = "round";
  g.fillStyle = "rgba(70,50,60,.30)"; g.beginPath(); g.moveTo(20, 300); g.quadraticCurveTo(90, 330, 130, 318); g.quadraticCurveTo(256, 262, 382, 318); g.quadraticCurveTo(422, 330, 492, 300); g.quadraticCurveTo(478, 500, 380, 506); g.lineTo(132, 506); g.quadraticCurveTo(34, 500, 20, 300); g.fill();
  g.fillStyle = "rgba(50,34,44,.55)"; for (let i = 0; i < 90; i++) { const r = (n: number) => { const v = Math.sin(n * 12.9898) * 43758.5453; return v - Math.floor(v); }, x = 66 + r(i + 1) * 380, y = 352 + r(i + 200) * 138; if ((Math.abs(x - 256) < 140 && y < 476) || Math.abs(x - 256) > 190 - Math.max(0, y - 430)) continue; g.beginPath(); g.arc(x, y, 3.6, 0, 7); g.fill(); }
  for (const s of [-1, 1]) { const x = 256 + s * 92; g.save(); g.beginPath(); g.moveTo(x - s * 100, 250); g.lineTo(x - s * 100, 196); g.lineTo(x + s * 90, 118); g.lineTo(x + s * 90, 290); g.lineTo(x - s * 100, 290); g.closePath(); g.clip(); g.fillStyle = "#fff"; g.beginPath(); g.ellipse(x, 196, 70, 72, 0, 0, 7); g.fill(); g.strokeStyle = I; g.lineWidth = 12; g.stroke(); g.fillStyle = I; g.beginPath(); g.arc(x - s * 20, 208, 25, 0, 7); g.fill(); g.fillStyle = "#fff"; g.beginPath(); g.arc(x - s * 20 + 8, 200, 8, 0, 7); g.fill(); g.restore();
    g.strokeStyle = I; g.lineWidth = 12; g.beginPath(); g.moveTo(x - s * 58, 176); g.lineTo(x + s * 62, 130); g.stroke(); g.lineWidth = 32; g.beginPath(); g.moveTo(x - s * 66, 152); g.lineTo(x + s * 74, 92); g.stroke(); g.lineWidth = 8; g.beginPath(); g.moveTo(x - s * 40, 292); g.quadraticCurveTo(x, 306, x + s * 40, 288); g.stroke(); }
  g.lineWidth = 8; g.strokeStyle = I; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(256 + s * 9, 118); g.lineTo(256 + s * 13, 146); g.stroke(); }
  const b = () => { g.beginPath(); g.moveTo(138, 432); g.quadraticCurveTo(150, 364, 256, 362); g.quadraticCurveTo(362, 364, 374, 432); g.quadraticCurveTo(376, 462, 344, 458); g.quadraticCurveTo(256, 436, 168, 458); g.quadraticCurveTo(136, 462, 138, 432); g.closePath(); }; b(); g.fillStyle = "#fff"; g.fill(); g.save(); g.clip(); g.strokeStyle = I; g.lineWidth = 7; for (let i = 0; i < 6; i++) { g.beginPath(); g.moveTo(171 + i * 34, 350); g.lineTo(171 + i * 34, 470); g.stroke(); } g.beginPath(); g.moveTo(130, 424); g.quadraticCurveTo(256, 386, 382, 424); g.stroke(); g.restore(); g.lineWidth = 13; b(); g.stroke();
  g.strokeStyle = "#b0584e"; g.lineWidth = 9; g.beginPath(); g.moveTo(424, 262); g.lineTo(458, 352); g.stroke(); g.lineWidth = 7; for (const k of [0.25, 0.55, 0.82]) { g.beginPath(); g.moveTo(424 + 34 * k - 17, 262 + 90 * k + 7); g.lineTo(424 + 34 * k + 17, 262 + 90 * k - 7); g.stroke(); }
  MAU = new THREE.CanvasTexture(cv); MAU.colorSpace = THREE.SRGBColorSpace; MAU.anisotropy = 8; return MAU; };
export type Visual = { pele: string; camisa: string; calca: string; cabelo?: string; tipo?: "curto" | "topete" | "vo" | "longo" | "avo" | "gorro"; oculos?: boolean; bigode?: boolean; suspensorio?: boolean; listra?: string; bone?: string };
export type PoseB = { t?: number; anda?: number; bracoL?: number; bracoR?: number; abreL?: number; abreR?: number; senta?: number; cara?: Face | "susto" | "mau"; vira?: number; nod?: number; tilt?: number; lean?: number; blink?: number; mouth?: number };
export class Bloco {
  root = new THREE.Group(); corpo = new THREE.Group(); cab = new THREE.Group(); aL = new THREE.Group(); aR = new THREE.Group(); pL = new THREE.Group(); pR = new THREE.Group(); mao = new THREE.Group(); rosto: THREE.MeshBasicMaterial;
  constructor(public v: Visual) {
    const c = this.corpo; c.position.y = 0.72; this.root.add(c); bloco(c, 0.72, 0.74, 0.38, v.camisa, 0, 0.37, 0); if (v.listra) bloco(c, 0.735, 0.16, 0.395, v.listra, 0, 0.4, 0, 0.03);
    if (v.suspensorio) for (const s of [-1, 1]) { bloco(c, 0.08, 0.75, 0.4, "#7a3a2a", s * 0.2, 0.375, 0.004, 0.02); bloco(c, 0.1, 0.07, 0.03, "#e0b040", s * 0.2, 0.1, 0.205, 0.01); }
    for (const [g, s] of [[this.aL, -1], [this.aR, 1]] as [THREE.Group, number][]) { g.position.set(s * 0.53, 0.68, 0); bloco(g, 0.31, 0.36, 0.34, v.camisa, 0, -0.12, 0, 0.06); bloco(g, 0.285, 0.42, 0.315, v.pele, 0, -0.47, 0, 0.06); c.add(g); }
    this.mao.position.set(0, -0.68, 0.1); this.aR.add(this.mao);
    for (const [g, s] of [[this.pL, -1], [this.pR, 1]] as [THREE.Group, number][]) { g.position.set(s * 0.185, 0.72, 0); bloco(g, 0.35, 0.58, 0.37, v.calca, 0, -0.29, 0); bloco(g, 0.36, 0.16, 0.44, "#33303c", 0, -0.64, 0.03); this.root.add(g); }
    const h = this.cab; h.position.y = 0.76; c.add(h); bloco(h, 0.64, 0.6, 0.58, v.pele, 0, 0.3, 0, 0.15);
    this.rosto = new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false }); const f = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.6), this.rosto); f.position.set(0, 0.27, 0.296); f.layers.set(NOINK); f.renderOrder = 2; h.add(f);
    const k = v.cabelo ?? "#4a2c1c";
    if (v.tipo === "vo") { for (const s of [-1, 1]) bloco(h, 0.12, 0.3, 0.46, k, s * 0.325, 0.3, -0.06, 0.05); bloco(h, 0.66, 0.32, 0.12, k, 0, 0.3, -0.27, 0.05); for (const s of [-1, 1]) bloco(h, 0.2, 0.06, 0.06, k, s * 0.14, 0.44, 0.3, 0.025).rotation.z = -s * 0.12; bloco(h, 0.34, 0.09, 0.07, k, 0, 0.165, 0.3, 0.035); bloco(h, 0.1, 0.1, 0.08, v.pele, 0, 0.24, 0.31, 0.04); }
    else if (v.tipo === "avo") { bloco(h, 0.7, 0.2, 0.64, k, 0, 0.57, -0.02, 0.09); bloco(h, 0.7, 0.44, 0.16, k, 0, 0.38, -0.27, 0.07); for (const s of [-1, 1]) { bloco(h, 0.1, 0.34, 0.44, k, s * 0.335, 0.42, -0.06, 0.05); bloco(h, 0.34, 0.13, 0.1, k, s * 0.17, 0.53, 0.29, 0.05).rotation.z = -s * 0.22; bloco(h, 0.07, 0.07, 0.07, "#ffe9a8", s * 0.34, 0.17, 0.08, 0.03); } bloco(h, 0.36, 0.28, 0.34, k, 0, 0.78, -0.06, 0.13); bloco(h, 0.2, 0.08, 0.36, "#e8557a", 0, 0.68, -0.05, 0.03); }
    else if (v.tipo !== "gorro") { bloco(h, 0.7, 0.2, 0.64, k, 0, 0.56, -0.02, 0.08); bloco(h, 0.7, 0.36, 0.16, k, 0, 0.4, -0.27, 0.06); for (const s of [-1, 1]) bloco(h, 0.09, v.tipo === "longo" ? 0.6 : 0.24, 0.42, k, s * 0.33, v.tipo === "longo" ? 0.26 : 0.46, -0.06, 0.04); for (let i = 0; i < 4; i++) bloco(h, 0.18, 0.15, 0.1, k, -0.24 + i * 0.16, 0.51 + (i % 2) * 0.03, 0.29, 0.04).rotation.z = 0.2 - i * 0.12; if (v.tipo === "topete") for (let i = 0; i < 3; i++) bloco(h, 0.2, 0.22, 0.28, k, -0.16 + i * 0.16, 0.7, 0.08, 0.05).rotation.z = 0.3 - i * 0.3; }
    if (v.bone) { bloco(h, 0.72, 0.2, 0.66, v.bone, 0, 0.62, -0.01, 0.08); bloco(h, 0.6, 0.05, 0.3, v.bone, 0, 0.55, 0.42, 0.02); }
  }
  pose(p: PoseB) {
    const t = p.t ?? 0, a = p.anda === undefined ? 0 : Math.sin(p.anda * Math.PI * 2) * 0.75, s = p.senta ?? 0;
    this.pL.rotation.x = -a - s * 1.5; this.pR.rotation.x = a - s * 1.5; this.aL.rotation.set(a - (p.bracoL ?? 0), 0, -(p.abreL ?? 0.05)); this.aR.rotation.set(-a - (p.bracoR ?? 0), 0, p.abreR ?? 0.05);
    this.corpo.position.y = 0.72 + (p.anda === undefined ? Math.sin(t * 2.6) * 0.008 : Math.abs(Math.cos(p.anda * Math.PI * 2)) * 0.06); this.corpo.rotation.x = p.lean ?? 0;
    this.cab.rotation.set(p.nod ?? 0, p.vira ?? 0, (p.tilt ?? 0) + Math.sin(t * 1.7) * 0.02);
    this.rosto.map = p.cara === "susto" ? susto() : p.cara === "mau" ? mau() : faceTex(p.cara ?? "smile", !!this.v.bigode, p.blink ?? 0, Math.round((p.mouth ?? 0) * 3) / 3, !!this.v.oculos, this.v.tipo === "vo" || this.v.tipo === "avo");
  }
}
