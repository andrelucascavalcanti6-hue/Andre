// Bonecos de bloco próprios (sem logotipo nem peças oficiais do Roblox). Rosto vem de chars.ts.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { toon, faceTex, type Face } from "./chars";
import { NOINK } from "../pisa/ink";
export const bloco = (p: THREE.Object3D, w: number, h: number, d: number, cor: string | THREE.Material, x = 0, y = 0, z = 0, r = 0.05) => { const m = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 4, Math.min(r, w / 2.1, h / 2.1, d / 2.1)), typeof cor === "string" ? toon(cor) : cor); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; p.add(m); return m; };
export type Visual = { pele: string; camisa: string; calca: string; cabelo?: string; tipo?: "curto" | "topete" | "vo" | "longo"; oculos?: boolean; bigode?: boolean; suspensorio?: boolean; listra?: string; bone?: string };
export type PoseB = { t?: number; anda?: number; bracoL?: number; bracoR?: number; abreL?: number; abreR?: number; senta?: number; cara?: Face; vira?: number; nod?: number; tilt?: number; lean?: number; blink?: number; mouth?: number };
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
    else { bloco(h, 0.7, 0.2, 0.64, k, 0, 0.56, -0.02, 0.08); bloco(h, 0.7, 0.36, 0.16, k, 0, 0.4, -0.27, 0.06); for (const s of [-1, 1]) bloco(h, 0.09, v.tipo === "longo" ? 0.6 : 0.24, 0.42, k, s * 0.33, v.tipo === "longo" ? 0.26 : 0.46, -0.06, 0.04); for (let i = 0; i < 4; i++) bloco(h, 0.18, 0.15, 0.1, k, -0.24 + i * 0.16, 0.51 + (i % 2) * 0.03, 0.29, 0.04).rotation.z = 0.2 - i * 0.12; if (v.tipo === "topete") for (let i = 0; i < 3; i++) bloco(h, 0.2, 0.22, 0.28, k, -0.16 + i * 0.16, 0.7, 0.08, 0.05).rotation.z = 0.3 - i * 0.3; }
    if (v.bone) { bloco(h, 0.72, 0.2, 0.66, v.bone, 0, 0.62, -0.01, 0.08); bloco(h, 0.6, 0.05, 0.3, v.bone, 0, 0.55, 0.42, 0.02); }
  }
  pose(p: PoseB) {
    const t = p.t ?? 0, a = p.anda === undefined ? 0 : Math.sin(p.anda * Math.PI * 2) * 0.75, s = p.senta ?? 0;
    this.pL.rotation.x = -a - s * 1.5; this.pR.rotation.x = a - s * 1.5; this.aL.rotation.set(a - (p.bracoL ?? 0), 0, -(p.abreL ?? 0.05)); this.aR.rotation.set(-a - (p.bracoR ?? 0), 0, p.abreR ?? 0.05);
    this.corpo.position.y = 0.72 + (p.anda === undefined ? Math.sin(t * 2.6) * 0.008 : Math.abs(Math.cos(p.anda * Math.PI * 2)) * 0.06); this.corpo.rotation.x = p.lean ?? 0;
    this.cab.rotation.set(p.nod ?? 0, p.vira ?? 0, (p.tilt ?? 0) + Math.sin(t * 1.7) * 0.02);
    this.rosto.map = faceTex(p.cara ?? "smile", !!this.v.bigode, p.blink ?? 0, Math.round((p.mouth ?? 0) * 3) / 3, !!this.v.oculos, this.v.tipo === "vo");
  }
}
