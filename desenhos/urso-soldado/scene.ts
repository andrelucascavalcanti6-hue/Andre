// "O Soldado de Quatro Patas" — Wojtek em 3D. Cinco lugares num mundo só, separados em x:
// acampamento (0), porto (1000), mesa do alistamento (2000), batalha (3000), zoológico (4000).
// Todos os tempos saem de tempos.json (gerado por voz.py a partir da narração).
import * as THREE from "three";
import { Char, Look, toon, GRADMAP } from "./chars";
import { Urso, PoseU } from "./urso";
import { NOINK } from "../pisa/ink";
import J from "./tempos.json";

export const FPS = 30;
const PAL = J as { total: number; palavras: { w: string; f: number; a: number; z: number }[] };
export const TOTAL = Math.round(PAL.total * FPS);
const W: number[][] = []; for (const p of PAL.palavras) (W[p.f] ??= []).push(p.a);
const S = (i: number, w = 0) => W[i][w];
const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
const sm = (x: number) => { const u = clamp01(x); return u * u * u * (u * (6 * u - 15) + 10); };
const eo = (x: number) => 1 - (1 - clamp01(x)) ** 3;
const lerp = (a: number, b: number, u: number) => a + (b - a) * u;
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const back = (x: number) => { const u = clamp01(x), c1 = 1.9, c3 = c1 + 1; return 1 + c3 * (u - 1) ** 3 + c1 * (u - 1) ** 2; };
const ACA = 0, POR = 1000, MES = 2000, GUE = 3000, ZOO = 4000;

type Clima = { top: string; hor: string; hc: string; hg: string; hi: number; sc: string; si: number; dir: [number, number, number]; fog?: [number, number] };
const CLIMA: Record<string, Clima> = {
  dia: { top: "#3f86d8", hor: "#ffe6bc", hc: "#fff2e0", hg: "#b08a60", hi: 1.0, sc: "#fff0d0", si: 2.4, dir: [0.5, 0.7, 0.6], fog: [35, 220] },
  porto: { top: "#3a80d6", hor: "#cfe6f6", hc: "#f4f8ff", hg: "#90a0a8", hi: 1.0, sc: "#fff4dc", si: 2.3, dir: [0.45, 0.7, 0.65], fog: [40, 260] },
  tarde: { top: "#5a6ab0", hor: "#ffb878", hc: "#ffe0c8", hg: "#9a6a58", hi: 0.95, sc: "#ffc88a", si: 2.1, dir: [0.6, 0.5, 0.6], fog: [30, 180] },
  mesa: { top: "#8a7a60", hor: "#c8b08a", hc: "#fff4e4", hg: "#a88a70", hi: 1.0, sc: "#fff0d8", si: 2.0, dir: [0.5, 0.75, 0.55] },
  guerra: { top: "#1c1824", hor: "#b8482c", hc: "#c88a7c", hg: "#54403e", hi: 0.95, sc: "#ffa070", si: 1.35, dir: [-0.5, 0.5, 0.6], fog: [16, 95] },
  contraluz: { top: "#2a1a24", hor: "#ff9a48", hc: "#a87068", hg: "#4a3038", hi: 0.62, sc: "#ffb870", si: 2.2, dir: [0.25, 0.4, -0.9], fog: [16, 80] },
  solidao: { top: "#44587e", hor: "#a8b4c4", hc: "#b8c6e4", hg: "#5a5c68", hi: 0.85, sc: "#d4e0f4", si: 1.2, dir: [-0.4, 0.7, 0.55], fog: [16, 110] },
  zoo: { top: "#4a90dc", hor: "#ffe8c4", hc: "#fff4e4", hg: "#90a070", hi: 1.0, sc: "#ffecc4", si: 2.3, dir: [0.45, 0.65, 0.6], fog: [30, 200] },
  zooDentro: { top: "#4a90dc", hor: "#ffe8c4", hc: "#fff4e4", hg: "#90a070", hi: 1.0, sc: "#ffecc4", si: 2.3, dir: [0.45, 0.65, -0.6], fog: [30, 200] },
};

type P3 = [number, number, number];
type K = { t: number; p: P3; l: P3; fov: number; r?: number };
type Cena = { id: string; a: number; ox: number; clima: string; blur: number; k: K[] };
const c = (id: string, a: number, ox: number, clima: string, blur: number, ...ks: K[]): Cena => ({ id, a, ox, clima, blur, k: ks });
const k = (t: number, p: P3, l: P3, fov: number, r = 0): K => ({ t, p, l, fov, r });
const fimT = PAL.total;
export const CENAS: Cena[] = [
  c("gancho", 0, ACA, "dia", 6, k(0, [-0.9, 1.35, 4.9], [0.0, 1.22, 0], 42), k(2.9, [0.3, 1.35, 4.5], [0.05, 1.2, 0], 42), k(S(1), [0.9, 1.0, 4.4], [0.1, 0.95, 0], 42, 0.03)),
  c("navio", S(1) - 0.08, POR, "porto", 2, k(S(1), [-4.6, 1.3, 8.6], [-0.3, 2.6, -2], 50, 0.03), k(S(2), [-3.6, 1.5, 7.4], [-0.1, 2.9, -2], 50)),
  c("barrado", S(2) - 0.08, POR, "porto", 7, k(S(2), [-0.5, 1.5, 5.6], [0.38, 1.3, 0], 46), k(S(3), [0.0, 1.45, 5.0], [0.38, 1.3, 0], 46)),
  c("amigo", S(3) - 0.06, POR, "porto", 8, k(S(3), [-1.2, 1.4, 4.1], [-0.4, 1.15, 0], 42), k(S(4), [-0.5, 1.4, 3.6], [-0.4, 1.2, 0], 42)),
  c("carimbo", S(4) - 0.06, MES, "mesa", 7, k(S(4), [0.12, 1.95, 0.95], [0, 0.76, 0.02], 42), k(S(4, 3) - 0.1, [0.05, 1.7, 0.75], [0, 0.76, 0.02], 40, 0.04)),
  c("alistado", S(4, 3) - 0.14, ACA, "dia", 9, k(S(4, 3) - 0.14, [0.3, 1.25, 3.4], [0, 1.5, 0], 40, -0.04), k(S(5), [0.15, 1.3, 3.0], [0, 1.55, 0], 38)),
  c("filhote", S(5) - 0.05, ACA, "tarde", 8, k(S(5), [0.9, 0.95, 3.2], [0.1, 0.62, 0], 38), k(S(6), [0.45, 0.85, 2.5], [0.02, 0.6, 0], 37)),
  c("crescido", S(6) - 0.05, ACA, "tarde", 6, k(S(6), [0.45, 1.15, 4.7], [0.02, 1.0, 0], 42), k(S(6, 4), [0.2, 1.2, 4.3], [0.02, 1.02, 0], 42)),
  c("marcha", S(6, 4) - 0.05, ACA, "dia", 5, k(S(6, 4), [2.0, 0.85, 5.0], [0.1, 1.2, 0.2], 46, 0.03), k(S(7), [1.4, 0.85, 4.6], [0.1, 1.2, 0.6], 46)),
  c("chegou", S(7) - 0.05, ACA, "tarde", 6, k(S(7), [0.3, 1.0, 4.6], [0.05, 1.3, 0], 44), k(S(8), [0.15, 0.85, 3.7], [0.05, 1.45, 0], 44, 0.04)),
  c("bomba", S(8) - 0.06, GUE, "guerra", 2, k(S(8), [-1.6, 1.1, 7.2], [0.2, 2.0, -3], 50, 0.05), k(S(9), [-0.8, 1.2, 6.2], [0.2, 2.0, -3], 50, -0.02)),
  c("espia", S(9) - 0.05, GUE, "guerra", 9, k(S(9), [0.6, 1.25, 3.2], [0.05, 0.98, 0], 36), k(S(9, 4), [0.35, 1.2, 2.6], [0.05, 1.0, 0], 36)),
  c("viu", S(9, 4) - 0.05, GUE, "guerra", 5, k(S(9, 4), [-1.2, 1.2, 4.9], [0, 1.0, 0], 44), k(S(10), [0.5, 1.2, 4.6], [0.25, 1.0, 0], 44)),
  c("levanta", S(10) - 0.06, GUE, "contraluz", 3, k(S(10), [0.5, 0.5, 4.9], [0, 1.0, 0], 46), k(S(10, 4), [0.1, 0.4, 4.3], [0, 1.45, 0], 46)),
  c("ajuda", S(10, 4) - 0.02, GUE, "guerra", 5, k(S(10, 4), [0.9, 1.0, 5.4], [0, 1.25, 0], 42), k(S(11), [0.5, 1.15, 5.2], [0, 1.25, 0.6], 42)),
  c("caixa", S(11) - 0.04, GUE, "guerra", 4, k(S(11), [-0.7, 1.35, 6.3], [-0.15, 1.05, 0], 46), k(S(11, 4), [0.5, 1.35, 5.9], [0.2, 1.1, 0], 46)),
  c("firme", S(11, 4) - 0.05, GUE, "guerra", 8, k(S(11, 4), [-0.5, 1.5, 3.7], [0.05, 1.45, 0], 40), k(S(12), [-0.2, 1.5, 3.0], [0.05, 1.5, 0], 40)),
  c("cabo", S(12) - 0.05, ACA, "dia", 8, k(S(12), [1.3, 1.45, 3.4], [0.15, 1.4, 0], 40), k(S(12, 2) + 0.3, [1.1, 1.45, 3.0], [0.15, 1.42, 0], 40)),
  c("simbolo", S(12, 3) - 0.12, ACA, "dia", 5, k(S(12, 3), [0.5, 1.5, 4.9], [0, 2.2, -1], 42, -0.04), k(S(13), [0.15, 1.9, 4.2], [0, 2.55, -1], 43)),
  c("acabou", S(13) - 0.05, ACA, "dia", 4, k(S(13), [0.2, 0.8, 5.4], [0, 1.5, 0], 46), k(S(13, 3) - 0.02, [0.1, 0.8, 5.0], [0, 1.6, 0], 46)),
  c("pior", S(13, 3) - 0.04, ACA, "tarde", 10, k(S(13, 3), [0.3, 1.6, 2.9], [0, 1.68, 0], 34), k(S(14), [0.15, 1.62, 2.3], [0, 1.72, 0], 34)),
  c("lado", S(14) - 0.05, ACA, "solidao", 3, k(S(14), [0.0, 1.7, 5.4], [0, 1.0, 0], 46), k(S(15), [0.0, 2.3, 7.0], [0, 0.95, 0], 46)),
  c("grades", S(15) - 0.05, ZOO, "solidao", 5, k(S(15), [0.9, 1.3, 5.4], [0, 0.95, -1.5], 42), k(S(16), [0.15, 1.2, 3.9], [0, 0.95, -1.5], 42)),
  c("anos", S(16) - 0.05, ZOO, "zoo", 3, k(S(16), [1.3, 2.0, 7.0], [0, 1.1, 0], 46), k(S(16, 6), [0.5, 1.8, 6.0], [0, 1.1, 0], 46)),
  c("orelha", S(16, 6) - 0.05, ZOO, "zoo", 9, k(S(16, 6), [0.5, 1.55, 1.75], [0.05, 1.5, -1.5], 36), k(S(17), [0.3, 1.5, 1.3], [0.05, 1.52, -1.5], 35)),
  c("acena", S(17) - 0.06, ZOO, "zoo", 5, k(S(17), [0.5, 1.1, 3.6], [0, 1.0, -1.5], 42), k(S(18), [0.15, 1.15, 2.9], [0.08, 1.35, -1.5], 42)),
  c("eles", S(18) - 0.05, ZOO, "zooDentro", 7, k(S(18), [0.4, 1.35, -2.1], [0, 1.25, 1.2], 42), k(S(18, 2), [0.2, 1.35, -1.8], [0, 1.28, 1.2], 42), k(S(19), [0.0, 1.35, -1.55], [0, 1.28, 1.2], 42)),
  c("pula", S(19) - 0.05, ZOO, "zoo", 3, k(S(19), [2.6, 1.3, 4.3], [0.25, 1.3, 0], 46, 0.04), k(S(19, 5), [2.3, 1.3, 3.9], [0.15, 1.35, -0.6], 46)),
  c("abraco", S(19, 5) - 0.05, ZOO, "zoo", 8, k(S(19, 5), [0.45, 1.35, 2.4], [0.05, 1.2, -1.2], 42), k(S(20), [0.2, 1.4, 1.9], [0.03, 1.3, -1.2], 42)),
  c("mundo", S(20) - 0.05, ZOO, "zoo", 2, k(S(20), [-1.0, 1.9, 7.4], [0, 1.1, -0.5], 46), k(S(21), [-0.4, 1.8, 6.4], [0, 1.1, -0.5], 46)),
  c("soldado", S(21) - 0.05, ZOO, "tarde", 3, k(S(21), [-0.9, 1.3, 3.1], [-0.1, 1.25, -1.9], 46), k(S(22), [-0.5, 1.4, 3.6], [0.0, 1.5, -1.9], 46)),
  c("final", S(22) - 0.06, ACA, "dia", 6, k(S(22), [0.5, 1.45, 3.4], [0.0, 1.5, 0], 40), k(fimT, [-0.75, 1.35, 4.9], [0.0, 1.22, 0], 42)),
];
export const cenaEm = (f: number) => { const t = f / FPS; let r = CENAS[0]; for (const x of CENAS) if (t >= x.a) r = x; return r; };
export const FLASHES = ["crescido", "bomba", "anos", "final"].map((id) => Math.round(CENAS.find((x) => x.id === id)!.a * FPS));
const T_JOVEM = S(18, 2) - 0.03, T_VOLTA = S(18, 5) + 0.1;

const canvasTex = (w: number, h: number, draw: (g: CanvasRenderingContext2D) => void, rep?: [number, number]) => { const cv = document.createElement("canvas"); cv.width = w; cv.height = h; draw(cv.getContext("2d")!); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); } return t; };
const luz = (col: string) => new THREE.MeshBasicMaterial({ color: col });
const tmap = (map: THREE.Texture) => new THREE.MeshToonMaterial({ map, gradientMap: GRADMAP });
const box = (w: number, h: number, d: number) => new THREE.BoxGeometry(w, h, d);
const cil = (r0: number, r1: number, h: number, n = 20) => new THREE.CylinderGeometry(r0, r1, h, n);
const esf = (r: number) => new THREE.SphereGeometry(r, 18, 14);
const add = (p: THREE.Object3D, g: THREE.BufferGeometry, m: THREE.Material | string, x = 0, y = 0, z = 0, noink = false) => { const o = new THREE.Mesh(g, typeof m === "string" ? toon(m) : m); o.position.set(x, y, z); o.castShadow = !noink; o.receiveShadow = true; if (noink) o.layers.set(NOINK); p.add(o); return o; };
const manchas = (base: string, cor: string, n = 90) => canvasTex(512, 512, (g) => { g.fillStyle = base; g.fillRect(0, 0, 512, 512); g.fillStyle = cor; for (let i = 0; i < n; i++) { g.beginPath(); g.ellipse((i * 197) % 512, (i * 311) % 512, 5 + (i % 5) * 4, 3 + (i % 3) * 2, 0, 0, 7); g.fill(); } }, [12, 12]);
/** urso de perfil/frente desenhado em 2D, para documento e emblema */
const ursinho = (g: CanvasRenderingContext2D, x: number, y: number, s: number) => { const b = (cx: number, cy: number, r: number, col: string, ry = r) => { g.fillStyle = col; g.beginPath(); g.ellipse(x + cx * s, y + cy * s, r * s, ry * s, 0, 0, 7); g.fill(); }; for (const d of [-1, 1]) { b(d * 0.3, -0.3, 0.14, "#94613a"); b(d * 0.3, -0.3, 0.08, "#d3a574"); } b(0, 0.62, 0.48, "#94613a", 0.42); b(0, 0, 0.42, "#94613a", 0.39); b(0, 0.14, 0.2, "#d3a574", 0.15); b(0, 0.06, 0.07, "#1d1218", 0.05); for (const d of [-1, 1]) { b(d * 0.16, -0.07, 0.045, "#1d1218", 0.06); } g.strokeStyle = "#1d1218"; g.lineWidth = s * 0.025; g.beginPath(); g.arc(x, y + 0.13 * s, 0.08 * s, 0.3, 2.84); g.stroke(); b(0.05, -0.36, 0.33, "#5d6a3c", 0.13); };
const emblema = () => canvasTex(512, 512, (g) => { g.fillStyle = "#c93a3a"; g.beginPath(); g.arc(256, 256, 250, 0, 7); g.fill(); g.fillStyle = "#fbf4e2"; g.beginPath(); g.arc(256, 256, 218, 0, 7); g.fill(); g.fillStyle = "#4a2c1c"; const e = (x: number, y: number, a: number, b: number, r = 0) => { g.beginPath(); g.ellipse(x, y, a, b, r, 0, 7); g.fill(); };
  e(215, 285, 62, 96, 0.2); e(262, 165, 48, 44); e(300, 178, 28, 20); e(232, 126, 16, 16); e(272, 122, 15, 15); e(180, 385, 24, 62, 0.35); e(262, 385, 24, 62, -0.35); e(160, 440, 30, 14); e(296, 440, 30, 14); e(275, 240, 60, 20, 0.15); e(275, 282, 62, 20, -0.1);
  g.fillStyle = "#c8902c"; g.fillRect(306, 200, 46, 130); g.beginPath(); g.moveTo(306, 200); g.quadraticCurveTo(310, 140, 329, 118); g.quadraticCurveTo(348, 140, 352, 200); g.fill(); g.fillStyle = "#4a2c1c"; g.fillRect(300, 228, 58, 12); g.fillRect(300, 282, 58, 12); });
const caixaMun = (s = 1) => { const g = new THREE.Group(); add(g, box(0.78, 0.36, 0.4), "#7d7a48"); for (const x of [-0.28, 0.28]) add(g, box(0.07, 0.38, 0.42), "#5a5632", x); add(g, new THREE.PlaneGeometry(0.34, 0.2), new THREE.MeshBasicMaterial({ map: canvasTex(170, 100, (q) => { q.fillStyle = "#f0c040"; q.fillRect(0, 0, 170, 100); q.fillStyle = "#2a2620"; for (let i = 0; i < 3; i++) { q.fillRect(28 + i * 44, 40, 24, 46); q.beginPath(); q.moveTo(28 + i * 44, 40); q.lineTo(40 + i * 44, 12); q.lineTo(52 + i * 44, 40); q.fill(); } }) }), 0, 0, 0.203, true); g.scale.setScalar(s); return g; };
const barraca = (col: string) => { const g = new THREE.Group(), sh = new THREE.Shape(); sh.moveTo(-1.5, 0); sh.lineTo(0, 2.1); sh.lineTo(1.5, 0); const ge = new THREE.ExtrudeGeometry(sh, { depth: 3, bevelEnabled: false }); add(g, ge, col, 0, 0, -3); const po = new THREE.Shape(); po.moveTo(-0.5, 0); po.lineTo(0, 1.6); po.lineTo(0.5, 0); add(g, new THREE.ShapeGeometry(po), "#4a4632", 0, 0, 0.02); return g; };
const caminhao = () => { const g = new THREE.Group(); add(g, box(1.7, 0.25, 4.2), "#4a4a30", 0, 0.7, 0); add(g, box(1.7, 1.0, 1.1), "#6b6e42", 0, 1.3, 1.0); add(g, box(1.3, 0.6, 0.9), "#6b6e42", 0, 1.05, 1.95); add(g, box(1.4, 0.45, 0.05), "#9ab8c4", 0, 1.5, 1.56); const lo = add(g, cil(0.95, 0.95, 2.4, 20), "#8a8658", 0, 1.35, -0.85); lo.rotation.x = Math.PI / 2; for (const x of [-0.85, 0.85]) for (const z of [1.7, -0.5, -1.5]) { const r = add(g, cil(0.42, 0.42, 0.25), "#2a2826", x, 0.42, z); r.rotation.z = Math.PI / 2; } for (const x of [-0.45, 0.45]) add(g, esf(0.11), luz("#fff0b8"), x, 1.05, 2.4, true); return g; };
const arvore = (h = 1) => { const g = new THREE.Group(); add(g, cil(0.12, 0.18, 1.6), "#7a5236", 0, 0.8, 0); for (const [x, y, z, r] of [[0, 2.3, 0, 0.95], [-0.6, 1.9, 0.2, 0.65], [0.65, 2.0, 0, 0.7]]) add(g, esf(r), "#5a9a4c", x, y, z); g.scale.setScalar(h); return g; };

const PELE = ["#f8d2b0", "#ffe0bf", "#f1c7a0", "#fbd8b8"], FARDA = ["#767a48", "#6c7244", "#80804e", "#727648"];
const soldado = (i: number): Look => ({ shirt: FARDA[i % 4], skin: PELE[i % 4], hair: ["#5a3b2a", "#c08a40", "#2a1d18", "#8a4a2a"][i % 4], hat: i % 3 === 1 ? "bowler" : "cap", hatCol: i % 3 === 1 ? "#6a6c42" : "#565a34", mustache: i % 4 === 0, collar: false, tie: "#3c3e26", scale: 1 });
const idoso = (i: number): Look => ({ shirt: ["#4a6a8a", "#8a5a4a", "#5a7a5a"][i], skin: PELE[i], hair: "#f4f2ee", hat: i === 1 ? "old" : "cap", hatCol: ["#6a5a48", "", "#4a4e5a"][i], mustache: i === 0, collar: true, tie: ["#a83a3a", "#2f5a7a", "#c89a4a"][i], old: true, glasses: i === 2, scale: 0.98 });
const ROU = ["#c8524a", "#3a7ab0", "#e0a040", "#5a9a6a", "#9a5a9a", "#2f8a8a", "#d87a9a"];
const visita = (i: number): Look => ({ shirt: ROU[i % 7], skin: PELE[i % 4], hair: ["#5a3b2a", "#c9893a", "#2a1d18", "#8a4a2a"][(i * 3) % 4], hat: (["bob", "hair", "panama", "bun", "hair", "curly"] as const)[i % 6], hatCol: "#e8d8b0", skirt: i % 3 === 0, scale: i % 3 === 1 ? 0.62 : 0.98 });
type PC = Parameters<Char["pose"]>[0];

export class Mundo {
  root = new THREE.Group(); hemi = new THREE.HemisphereLight(); sun = new THREE.DirectionalLight(); fog = new THREE.Fog("#fff", 40, 260); sky: THREE.Mesh;
  skyMat = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { top: { value: new THREE.Color() }, hor: { value: new THREE.Color() } },
    vertexShader: "varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0);} ",
    fragmentShader: "uniform vec3 top; uniform vec3 hor; varying vec3 vP; void main(){ float u = clamp(vP.y*1.6,0.0,1.0); gl_FragColor = vec4(mix(hor, top, pow(u,0.7)),1.0);} " });
  L: Record<number, THREE.Group> = {}; at = new THREE.Group();
  s: Char[] = []; v: Char[] = []; g: Char[] = []; ofi: Char; b = new Urso(); filho = new Urso({ scale: 0.42, bebe: true }); som = new Urso({ cor: "#2c2540" });
  mamadeira = new THREE.Group(); caneca = new THREE.Group(); fogo = new THREE.Group(); mastro = new THREE.Group(); bandeira: THREE.Mesh; bones: THREE.Mesh[] = [];
  carimbo = new THREE.Group(); marca: THREE.Mesh; caixas: THREE.Group[] = []; expl: THREE.Group[] = []; sacos = new THREE.Group(); balao: THREE.Mesh; port: THREE.Group[] = []; folhas: THREE.Mesh[] = []; parede: THREE.Group = new THREE.Group(); frenteZoo = new THREE.Group(); chao: THREE.Mesh[] = [];

  constructor() {
    const R = this.root; this.sky = new THREE.Mesh(new THREE.SphereGeometry(700, 32, 16), this.skyMat); this.sky.layers.set(NOINK); this.sky.frustumCulled = false; R.add(this.sky, this.hemi, this.sun, this.sun.target, this.at);
    this.sun.castShadow = true; this.sun.shadow.mapSize.set(1536, 1536); this.sun.shadow.bias = -0.0003; this.sun.shadow.normalBias = 0.02;
    for (const x of [ACA, POR, MES, GUE, ZOO]) { const g = new THREE.Group(); g.position.x = x; this.L[x] = g; R.add(g); }
    // elenco
    for (let i = 0; i < 8; i++) this.s.push(new Char(soldado(i))); for (let i = 0; i < 3; i++) this.v.push(new Char(idoso(i))); for (let i = 0; i < 9; i++) this.g.push(new Char(visita(i)));
    this.ofi = new Char({ shirt: "#f2efe6", skin: "#f8d2b0", hair: "#8a5a3a", hat: "cap", hatCol: "#fbfaf4", mustache: true, tie: "#22304a", scale: 1.05 });
    for (const q of [...this.s, ...this.v, ...this.g, this.ofi, this.b, this.filho, this.som]) this.at.add(q.root);
    add(this.mamadeira, cil(0.05, 0.05, 0.16), "#fbfaf4"); add(this.mamadeira, cil(0.02, 0.045, 0.06), "#e0a860", 0, 0.11, 0); this.at.add(this.mamadeira);
    add(this.caneca, cil(0.085, 0.075, 0.16), "#3a7ab0"); const al = add(this.caneca, new THREE.TorusGeometry(0.05, 0.014, 8, 16), "#3a7ab0", 0.1, 0, 0); al.scale.x = 0.8; this.b.armR.p.add(this.caneca); this.caneca.position.set(0, -0.05, 0.14);
    for (let i = 0; i < 3; i++) { const q = caixaMun(); this.caixas.push(q); this.at.add(q); } this.b.carga.add(caixaMun(1.05));
    for (let i = 0; i < 9; i++) { const q = add(this.at, esf(0.2), "#565a34"); q.scale.y = 0.4; this.bones.push(q); }

    // ============ ACAMPAMENTO ============
    const A = this.L[ACA]; add(A, new THREE.PlaneGeometry(300, 300).rotateX(-Math.PI / 2), tmap(manchas("#e2bf86", "rgba(150,100,60,.22)")));
    for (const [x, z, r, q] of [[-4.6, -5, 0.35, 0], [4.8, -5.2, -0.3, 1], [-1.8, -9, 0.1, 1], [2.6, -9.5, -0.1, 0], [8.5, -9, -0.4, 0], [-8.5, -9, 0.4, 1]]) { const b = barraca(q ? "#8a8a58" : "#a09a68"); b.position.set(x, 0, z); b.rotation.y = r; A.add(b); }
    for (const [x, z, h] of [[-16, -40, 7], [-4, -46, 10], [9, -42, 8], [22, -44, 9], [-30, -44, 9]]) add(A, new THREE.ConeGeometry(h * 1.9, h, 7), "#c89a70", x, h / 2 - 0.3, z);
    const ca = caminhao(); ca.position.set(-5.6, 0, -1.8); ca.rotation.y = 0.7; A.add(ca);
    for (const [x, z] of [[3.9, -1.9], [4.5, -2.2], [4.2, -2.0]]) { const q = caixaMun(1.1); q.position.set(x, x === 4.2 ? 0.62 : 0.2, z); q.rotation.y = x; A.add(q); }
    for (let i = 0; i < 5; i++) { const q = add(this.fogo, cil(0.05, 0.05, 0.6), "#6a4630", 0, 0.1, 0); q.rotation.set(1.25, i * 1.26, 0, "YXZ"); } for (const [r, y, col] of [[0.17, 0.3, "#ff8a2a"], [0.11, 0.27, "#ffd24a"]] as [number, number, string][]) add(this.fogo, new THREE.ConeGeometry(r, r * 3, 12), luz(col), 0, y, 0, true); A.add(this.fogo);
    add(this.mastro, cil(0.05, 0.06, 5), "#d8d0c0", -1.05, 2.5, 0); add(this.mastro, esf(0.1), "#ffd24a", -1.05, 5.05, 0);
    const bg = new THREE.PlaneGeometry(2.0, 1.9, 24, 10); this.bandeira = add(this.mastro, bg, new THREE.MeshToonMaterial({ gradientMap: GRADMAP, side: THREE.DoubleSide, map: canvasTex(600, 570, (g) => { g.fillStyle = "#3c5a8a"; g.fillRect(0, 0, 600, 570); g.drawImage(emblema().image as HTMLCanvasElement, 55, 40, 490, 490); }) }), 0, 2.75, 0); this.mastro.position.set(0, 0, -1); A.add(this.mastro);

    // ============ PORTO ============
    const P = this.L[POR]; add(P, box(60, 1, 14), tmap(manchas("#c4bcae", "rgba(90,80,80,.25)", 50)), 0, -0.5, 4.8); add(P, new THREE.PlaneGeometry(500, 300).rotateX(-Math.PI / 2), "#3a86b8", 0, -0.8, -140);
    const nv = new THREE.Group(), cs = new THREE.Shape(); cs.moveTo(-9, 0); cs.lineTo(8, 0); cs.quadraticCurveTo(10.5, 2, 12, 5.2); cs.lineTo(-10, 4.6); cs.closePath(); const ce = new THREE.ExtrudeGeometry(cs, { depth: 4, bevelEnabled: false }); add(nv, ce, "#3c4a62", 0, -0.9, -4); add(nv, box(17.5, 0.9, 4.1), "#b8403c", -0.4, -0.6, -2); add(nv, box(21, 0.25, 4.2), "#f0ece0", 0.3, 4.0, -2);
    add(nv, box(8, 1.7, 3), "#f4f0e6", -1.5, 5.0, -2); add(nv, box(5, 1.4, 2.6), "#f4f0e6", -1.2, 6.5, -2); for (let i = 0; i < 6; i++) add(nv, new THREE.CircleGeometry(0.2, 20), luz("#4a6a88"), -4.4 + i * 1.2, 5.1, -0.48, true); for (let i = 0; i < 10; i++) { add(nv, new THREE.CircleGeometry(0.24, 20), luz("#d8ecf4"), -7.5 + i * 1.6, 2.6, 0.03, true); add(nv, new THREE.TorusGeometry(0.26, 0.05, 8, 24), "#d8ac4c", -7.5 + i * 1.6, 2.6, 0.03); } for (const x of [-2.8, 0.2]) { add(nv, cil(0.6, 0.7, 2.4), "#c8453c", x, 8.2, -2); add(nv, cil(0.62, 0.62, 0.5), "#22222a", x, 9.3, -2); for (let i = 0; i < 4; i++) add(nv, esf(0.5 + i * 0.28), new THREE.MeshToonMaterial({ color: "#e8e6e2", gradientMap: GRADMAP }), x - 0.5 * i, 10.1 + i * 0.75, -2, true).castShadow = false; } nv.position.set(0, 0, -2.6); P.add(nv);
    const rampa = new THREE.Group(); add(rampa, box(1.5, 0.1, 4.6), "#a8764a"); for (let i = 0; i < 7; i++) add(rampa, box(1.5, 0.05, 0.07), "#6a4630", 0, 0.07, -2 + i * 0.65); for (const x of [-0.72, 0.72]) { add(rampa, box(0.06, 0.06, 4.6), "#f0ece0", x, 0.85, 0); for (let i = 0; i < 5; i++) add(rampa, box(0.05, 0.8, 0.05), "#f0ece0", x, 0.45, -2.1 + i * 1.05); } rampa.rotation.x = 0.5; rampa.position.set(1.9, 1.0, -1.9); P.add(rampa);
    const pl = new THREE.Group(); add(pl, cil(0.045, 0.05, 2.3), "#5a4a40", 0, 1.15, 0); add(pl, box(0.9, 0.9, 0.07), "#fbf6e8", 0, 2.15, 0.05); add(pl, new THREE.PlaneGeometry(0.84, 0.84), new THREE.MeshBasicMaterial({ map: canvasTex(256, 256, (g) => { g.fillStyle = "#fbf6e8"; g.fillRect(0, 0, 256, 256); g.fillStyle = "#2a2026"; g.beginPath(); g.ellipse(128, 158, 42, 34, 0, 0, 7); g.fill(); for (const [x, y] of [[74, 112], [106, 84], [150, 84], [182, 112]]) { g.beginPath(); g.ellipse(x, y, 16, 22, 0, 0, 7); g.fill(); } g.strokeStyle = "#d8322e"; g.lineWidth = 22; g.beginPath(); g.arc(128, 128, 104, 0, 7); g.moveTo(56, 56); g.lineTo(200, 200); g.stroke(); }) }), 0, 2.15, 0.09, true); pl.position.set(0.95, 0, -0.75); P.add(pl);
    for (const [x, z] of [[-3.6, -0.6], [-4.3, -0.4], [4.6, -0.5]]) { const q = caixaMun(1.5); q.position.set(x, 0.28, z); q.rotation.y = x; P.add(q); } for (const x of [-6, 6.5]) add(P, cil(0.22, 0.28, 0.6), "#3a3a44", x, 0.3, -1.6);

    // ============ MESA DO ALISTAMENTO ============
    const M = this.L[MES]; add(M, box(4, 0.1, 3), tmap(canvasTex(512, 512, (g) => { g.fillStyle = "#9a6a40"; g.fillRect(0, 0, 512, 512); g.strokeStyle = "rgba(60,30,20,.5)"; g.lineWidth = 5; for (let i = 0; i < 5; i++) { g.beginPath(); g.moveTo(0, i * 110); g.lineTo(512, i * 110 + 6); g.stroke(); } })), 0, 0.7, 0);
    add(M, new THREE.PlaneGeometry(0.72, 0.98).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: canvasTex(720, 980, (g) => { g.fillStyle = "#f4ead0"; g.fillRect(0, 0, 720, 980); g.strokeStyle = "#8a6a4a"; g.lineWidth = 8; g.strokeRect(22, 22, 676, 936); g.fillStyle = "#3a2a2a"; g.textAlign = "center"; g.font = "900 60px Arial, sans-serif"; g.fillText("ALISTAMENTO", 360, 112); g.fillStyle = "#b8ccd8"; g.fillRect(60, 160, 270, 330); g.save(); g.beginPath(); g.rect(60, 160, 270, 330); g.clip(); ursinho(g, 195, 320, 270); g.restore(); g.strokeStyle = "#fffaf0"; g.lineWidth = 12; g.strokeRect(60, 160, 270, 330); g.textAlign = "left"; g.fillStyle = "#3a2a2a"; for (const [i, [a, b]] of ([["NOME", "WOJTEK"], ["POSTO", "SOLDADO"], ["PATAS", "4"]] as [string, string][]).entries()) { g.font = "700 28px Arial, sans-serif"; g.fillText(a, 366, 196 + i * 112); g.font = "900 54px Arial, sans-serif"; g.fillText(b, 366, 250 + i * 112); } g.fillStyle = "rgba(60,40,40,.45)"; for (let i = 0; i < 7; i++) g.fillRect(60, 560 + i * 50, 600 - (i % 3) * 110, 12); }) }), 0, 0.757, 0.02, true);
    this.marca = add(M, new THREE.PlaneGeometry(0.34, 0.34).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ transparent: true, map: canvasTex(256, 256, (g) => { g.strokeStyle = g.fillStyle = "#c8322e"; g.lineWidth = 16; g.beginPath(); g.arc(128, 128, 108, 0, 7); g.stroke(); g.lineWidth = 6; g.beginPath(); g.arc(128, 128, 88, 0, 7); g.stroke(); g.lineWidth = 26; g.lineCap = g.lineJoin = "round"; g.beginPath(); g.moveTo(82, 132); g.lineTo(116, 166); g.lineTo(178, 94); g.stroke(); }) }), 0.12, 0.762, 0.24, true); this.marca.rotation.y = 0.2;
    add(this.carimbo, cil(0.16, 0.16, 0.07), "#4a2e20", 0, 0.03, 0); add(this.carimbo, cil(0.04, 0.06, 0.18), "#a8643a", 0, 0.15, 0); add(this.carimbo, esf(0.075), "#a8643a", 0, 0.27, 0); M.add(this.carimbo); add(M, cil(0.11, 0.09, 0.2), "#4a6a5a", -0.62, 0.85, -0.45); add(M, box(0.5, 0.05, 0.36), "#c8b48a", 0.72, 0.77, -0.4).rotation.y = 0.3;

    // ============ BATALHA ============
    const B = this.L[GUE]; add(B, new THREE.PlaneGeometry(300, 300).rotateX(-Math.PI / 2), tmap(manchas("#8a6a50", "rgba(50,30,30,.35)", 120)));
    for (const [x, z, h, r] of [[0, -34, 13, 17], [-20, -38, 10, 15], [20, -40, 11, 16]]) add(B, new THREE.ConeGeometry(r, h, 9), "#6a5048", x, h / 2 - 0.5, z);
    const ru = new THREE.Group(); for (let i = 0; i < 7; i++) add(ru, box(1.3, 1.6 + ((i * 7) % 4) * 0.5, 1.2), i % 2 ? "#c8b49a" : "#b8a48c", -3.9 + i * 1.3, 0.8, 0); ru.position.set(0, 9.6, -32.5); B.add(ru);
    for (const [x, z, r] of [[-3.2, -3.5, 1.1], [3.4, -5.5, 1.4], [-5.5, -9, 1.7]]) { add(B, new THREE.TorusGeometry(r, 0.25, 10, 26).rotateX(-Math.PI / 2), "#6a4e3e", x, 0, z); add(B, new THREE.CircleGeometry(r, 26).rotateX(-Math.PI / 2), "#4a342c", x, 0.03, z); }
    for (const [x, z, h] of [[-4.2, -6.5, 3.4], [4.9, -8, 4], [2.6, -12, 3.6]]) { const q = add(B, cil(0.07, 0.17, h, 8), "#3e2e2a", x, h / 2, z); q.rotation.z = x * 0.02; const r = add(B, cil(0.03, 0.07, 1.2, 6), "#3e2e2a", x + 0.35, h * 0.72, z); r.rotation.z = -0.9; } const c2 = caminhao(); c2.position.set(3.7, 0, -2.6); c2.rotation.y = -0.9; B.add(c2);
    for (let r = 0; r < 3; r++) for (let i = 0; i < 6 - r; i++) { const q = add(this.sacos, new THREE.CapsuleGeometry(0.13, 0.34, 6, 14), ["#b8a07a", "#a8906c"][(i + r) % 2], -1.35 + i * 0.52 + r * 0.26, 0.13 + r * 0.22, 0); q.rotation.z = Math.PI / 2; } B.add(this.sacos);
    for (let n = 0; n < 7; n++) { const g = new THREE.Group(); for (let i = 0; i < 9; i++) add(g, esf(0.5), new THREE.MeshBasicMaterial({ color: ["#ffd24a", "#ff8a2a", "#e8502a"][i % 3], transparent: true }), Math.sin(i * 2.4) * 0.55, 0.3 + (i % 4) * 0.35, Math.cos(i * 2.4) * 0.3, true); this.expl.push(g); B.add(g); }

    // ============ ZOOLÓGICO ============ (toca em z<0, grade em z=0, público em z>1)
    const Z = this.L[ZOO]; add(Z, new THREE.PlaneGeometry(120, 120).rotateX(-Math.PI / 2), tmap(manchas("#86b866", "rgba(60,110,50,.3)"))); add(Z, box(30, 0.04, 5), "#dccaa6", 0, 0.0, 3.1); add(Z, box(9, 0.05, 4.6), "#c8b898", 0, 0.0, -2.35);
    const pa = this.parede; add(pa, box(9, 3.6, 0.6), "#a8a09a", 0, 1.8, -4.1); for (let i = 0; i < 15; i++) { const q = add(pa, new THREE.DodecahedronGeometry(0.75 + (i % 4) * 0.16), ["#98908c", "#b0a8a0", "#8c8684"][i % 3], -4.6 + i * 0.66, i % 2 ? 3.5 : 3.9, -4.2); q.rotation.set(i, i * 2, 0); } for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const q = add(pa, new THREE.DodecahedronGeometry(0.8), "#98908c", s * 4.1, 0.4 + (i % 2) * 0.9, -3.6 + i * 0.95); q.rotation.set(i, i, 0); } Z.add(pa);
    for (const s of [-1, 1]) { const g = new THREE.Group(); add(g, box(4.4, 0.1, 0.1), "#39424a", s * 2.2, 2.02, 0); add(g, box(4.4, 0.1, 0.1), "#39424a", s * 2.2, 0.18, 0); for (let i = 0; i < 12; i++) { add(g, cil(0.03, 0.03, 2.1, 10), "#39424a", s * (0.19 + i * 0.37), 1.08, 0); add(g, new THREE.ConeGeometry(0.06, 0.16, 8), "#d8ac4c", s * (0.19 + i * 0.37), 2.2, 0); } this.port.push(g); Z.add(g); }
    const f = this.frenteZoo; for (const [x, z, h] of [[-4, 8, 1.3], [-1.2, 9.5, 1.5], [1.8, 9, 1.35], [4.4, 7.6, 1.2], [7, 10, 1.6], [-7, 10, 1.6]]) { const a = arvore(h); a.position.set(x, 0, z); f.add(a); } Z.add(f); for (const [x, z, h] of [[-5.5, -7, 1.6], [0.5, -8, 1.8], [5.6, -7, 1.7], [-9, -6, 1.5], [9, -6, 1.5]]) { const a = arvore(h); a.position.set(x, 0, z); Z.add(a); }
    for (let i = 0; i < 14; i++) this.folhas.push(add(Z, new THREE.PlaneGeometry(0.12, 0.08), new THREE.MeshToonMaterial({ color: ["#e0883a", "#d8b03a", "#c85a30"][i % 3], gradientMap: GRADMAP, side: THREE.DoubleSide })));
    this.balao = add(Z, new THREE.PlaneGeometry(0.95, 0.6), new THREE.MeshBasicMaterial({ transparent: true, map: canvasTex(456, 288, (g) => { g.fillStyle = "#fffdf6"; g.strokeStyle = "#241726"; g.lineWidth = 12; g.lineJoin = "round"; g.beginPath(); g.roundRect(14, 14, 428, 186, 60); g.fill(); g.stroke(); g.beginPath(); g.moveTo(300, 196); g.lineTo(384, 272); g.lineTo(366, 196); g.fill(); g.stroke(); g.fillRect(308, 180, 52, 16); g.fillStyle = "#c8322e"; g.font = "900 104px Arial, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("Cześć!", 228, 112); }) }), 0, 0, 0, true); this.balao.castShadow = false; this.balao.renderOrder = 5;
  }

  update(f: number, cam: THREE.PerspectiveCamera, scene: THREE.Scene): THREE.Vector3 {
    const t = f / FPS, s = cenaEm(f), id = s.id, ox = s.ox, is = (...x: string[]) => x.includes(id);
    let i = 0; while (i < s.k.length - 2 && t >= s.k[i + 1].t) i++; const a = s.k[i], b = s.k[i + 1], ul = clamp01((t - a.t) / (b.t - a.t)), w = 0.45 * ul + 0.55 * sm(ul);
    const m3 = (p: P3, q: P3) => V(ox + lerp(p[0], q[0], w), lerp(p[1], q[1], w), lerp(p[2], q[2], w)), pos = m3(a.p, b.p), look = m3(a.l, b.l);
    const BOMBAS = [S(8) + 0.05, S(8, 1) + 0.3, S(8, 4), S(9, 1), S(9, 5) + 0.2, S(10, 1), S(11, 2), S(11, 4) + 0.35];
    for (const kt of [S(0, 9), S(4, 1) + 0.14, S(15, 7), ...BOMBAS]) { const d = t - kt; if (d >= 0 && d < 0.25) pos.y += (1 - d / 0.25) * 0.035 * (Math.round(d * FPS) % 2 ? 1 : -1); }
    cam.position.copy(pos); cam.up.set(0, 1, 0); cam.lookAt(look); cam.rotateZ(lerp(a.r ?? 0, b.r ?? 0, w)); cam.fov = lerp(a.fov, b.fov, w); cam.near = 0.15; cam.far = 1500; cam.updateProjectionMatrix(); cam.updateMatrixWorld(); cam.layers.enable(NOINK);
    for (const q of [ACA, POR, MES, GUE, ZOO]) this.L[q].visible = q === ox;
    let C1 = CLIMA[s.clima], C2 = C1, m = 0;
    if (id === "chegou") { C2 = CLIMA.guerra; m = sm((t - S(7, 3)) / 0.8); } if (id === "grades") { C2 = CLIMA.solidao; }
    const mc = (p: string, q: string) => new THREE.Color(p).lerp(new THREE.Color(q), m), mn = (p: number, q: number) => lerp(p, q, m);
    this.skyMat.uniforms.top.value.copy(mc(C1.top, C2.top)); this.skyMat.uniforms.hor.value.copy(mc(C1.hor, C2.hor)); this.sky.position.copy(pos);
    this.hemi.color.copy(mc(C1.hc, C2.hc)); this.hemi.groundColor.copy(mc(C1.hg, C2.hg)); this.hemi.intensity = mn(C1.hi, C2.hi); this.sun.color.copy(mc(C1.sc, C2.sc)); this.sun.intensity = mn(C1.si, C2.si);
    this.sun.position.copy(look).addScaledVector(V(...C1.dir).normalize(), 40); this.sun.target.position.copy(look); const sc = this.sun.shadow.camera, Rr = 9; sc.left = sc.bottom = -Rr; sc.right = sc.top = Rr; sc.near = 5; sc.far = 80; sc.updateProjectionMatrix();
    this.fog.color.copy(mc(C1.hor, C2.hor)); this.fog.near = C1.fog?.[0] ?? 30; this.fog.far = C1.fog?.[1] ?? 200; scene.fog = this.fog; scene.background = null;

    // ---------- atores: todos somem e cada cena chama só os seus ----------
    this.at.position.x = ox; for (const o of this.at.children) o.visible = false; this.caneca.visible = false;
    const blink = (n: number) => { const q = (f + n * 37) % 71; return q === 0 || q === 3 ? 0.5 : q === 1 || q === 2 ? 1 : 0; };
    const gest = (t0: number, d = 0.32) => (t < t0 - 0.14 ? 0 : t < t0 ? -0.18 * sm((t - (t0 - 0.14)) / 0.14) : back((t - t0) / d));
    let nb = 0;
    const por = (ch: Char, x: number, y: number, z: number, ry: number, p: PC, cont = 0) => { ch.root.visible = true; ch.root.position.set(x, y, z); ch.root.rotation.set(0, ry, 0); ch.pose({ t: t + nb, blink: blink(nb++), ...p }); if (cont) { ch.armR.root.rotation.set(-0.25 * cont, 0, lerp(0.18, 1.6, cont)); ch.armR.mid.rotation.set(0, 0, 1.95 * cont); } else ch.armR.mid.rotation.z = 0; return ch; };
    const bicho = (u: Urso, x: number, y: number, z: number, ry: number, p: PoseU, o: { boina?: boolean; carga?: boolean; divisa?: boolean } = {}) => { u.root.visible = true; u.root.position.set(x, y, z); u.root.rotation.set(0, ry, 0); u.chapeu.visible = !!o.boina; u.carga.visible = !!o.carga; u.divisa.visible = !!o.divisa; u.pose({ t, blink: blink(9), ...p }); };
    const coisa = (o: THREE.Object3D, x: number, y: number, z: number, ry = 0) => { o.visible = true; o.position.set(x, y, z); o.rotation.set(0, ry, 0); };
    const CONT: PoseU = { armR: 1.7, foldR: 1.75, elbowR: 0, fwdR: 0.15 }, CARGA: PoseU = { fwdL: 1.0, fwdR: 1.0, elbowL: 0.75, elbowR: 0.75, armL: 0.1, armR: 0.1 }, U = this.b, s8 = this.s;
    this.mastro.visible = id === "simbolo"; this.fogo.visible = is("crescido", "chegou");

    if (is("gancho", "final")) {
      const fim = id === "final", cai = fim ? 0 : gest(S(0, 8) + 0.1, 0.3), up = 1 - cai, xs = [-2.7, -1.8, -0.9, 0.95, 1.85, 2.75];
      xs.forEach((x, n) => por(s8[n], x, 0, 0, 0, { face: !fim && cai > 0.5 ? (Math.abs(x) < 1 ? "shock" : "neutral") : fim ? "smile" : "neutral", turn: !fim && cai > 0.5 && Math.abs(x) < 1 ? -Math.sign(x) * 0.7 : 0 }, 1));
      bicho(U, 0, 0, lerp(0, -0.45, cai), 0, { ...CONT, up: clamp01(up), cara: fim ? "happy" : cai > 0.5 ? "smile" : "neutral", squash: 0.12 * Math.max(0, 1 - Math.abs(t - S(0, 8) - 0.42) / 0.12), turn: fim ? 0 : 0.1 * Math.sin(t * 1.4) }, { boina: true, divisa: fim });
    } else if (id === "navio") {
      const x0 = -2.6 + (t - S(1)) * 0.9; por(s8[0], x0 - 1.0, 0, 0.9, Math.PI / 2, { walk: t * 1.5, face: "smile" }); por(s8[1], x0 + 2.0, 0, 0.5, Math.PI / 2, { walk: t * 1.5 + 0.3, face: "grin" }); por(s8[2], x0 - 1.9, 0, 0.4, Math.PI / 2, { walk: t * 1.5 + 0.6 }); bicho(U, x0 + 0.3, 0, 0.3, Math.PI / 2, { up: 0, walk: t * 1.3, cara: "happy" });
    } else if (id === "barrado") {
      const g = gest(S(2, 1), 0.25), tr = sm((t - S(2, 2)) / 0.3); por(this.ofi, 1.12, 0, 0.45, -1.15, { face: "neutral", fwdR: 1.5 * g, elbowR: 0.05, fwdL: 1.5 * g, elbowL: 0.05, nod: 0.05, turn: 0.25 * Math.sin((t - S(2, 2)) * 11) * tr });
      bicho(U, -0.35, 0, -0.1, 1.05, { up: 1, cara: tr > 0.4 ? "sad" : "shock", ear: tr, lean: 0.16 * g, nod: 0.12 * tr, armL: 0.25, armR: 0.25 });
    } else if (id === "amigo") {
      const g = gest(S(3, 3), 0.3), n = Math.sin((t - S(3, 3)) * 12) * 0.35 * sm((t - S(3, 3)) / 0.2); bicho(U, -0.4, 0, 0, 0.05, { up: 1, cara: t > S(3, 6) ? "smile" : "sad", ear: 1 - sm((t - S(3, 6)) / 0.3), nod: 0.1 });
      por(s8[0], -1.18, 0, 0.32, 0.55, { face: "proud", turn: n, armR: 0.5 + 0.9 * g, fwdR: 0.5 * g, elbowR: 0.2 }); por(s8[1], 0.38, 0, 0.32, -0.55, { face: "neutral", turn: -n, armL: 0.5 + 0.9 * g, fwdL: 0.5 * g, elbowL: 0.2 }); por(s8[2], 1.15, 0, -0.5, -0.4, { face: "neutral", turn: n }); por(s8[3], -1.9, 0, -0.5, 0.4, { face: "neutral", turn: -n });
    } else if (id === "carimbo") {
      const d = t - S(4, 1) - 0.14; this.carimbo.position.set(0.12 + (d > 0.2 ? eo((d - 0.2) / 0.35) * 0.35 : 0), 0.765 + (d < 0 ? Math.min(0.85, (-d / 0.2) ** 1.5 * 0.5) : d > 0.16 ? eo((d - 0.16) / 0.3) * 0.5 : 0), 0.24); this.marca.visible = d >= 0;
    } else if (id === "alistado") {
      const g = gest(s.a + 0.12, 0.25); bicho(U, 0, 0, 0, 0, { up: 1, ...CONT, armR: 1.7 * g, foldR: 1.75 * g, cara: "happy", squash: 0.1 * Math.max(0, 1 - Math.abs(t - s.a - 0.1) / 0.14) }, { boina: true }); por(s8[1], -1.1, 0, -0.5, 0.3, { face: "cheer", armL: 2.6, armR: 2.6, hop: Math.abs(Math.sin(t * 9)) * 0.1 }); por(s8[0], 1.15, 0, -0.5, -0.3, { face: "cheer", armL: 2.6, armR: 2.6, hop: Math.abs(Math.cos(t * 9)) * 0.1 });
    } else if (id === "filhote") {
      const mm = sm((t - S(5, 2)) / 0.4); bicho(this.filho, 0.12, 0, 0.35, -0.25, { up: 1, sit: 1, cara: mm > 0.6 ? "happy" : "sad", ear: 1 - mm, fwdL: 1.5, fwdR: 1.5, elbowL: 0.6, elbowR: 0.6, armL: -0.1, armR: -0.1, nod: -0.25 * mm, tilt: 0.05 * Math.sin(t * 6) * mm });
      por(s8[0], -0.52, 0, 0.1, 0.75, { sit: 1, face: "smile", lean: -0.1, nod: 0.25, fwdR: 1.0, elbowR: 0.25, fwdL: 0.7, elbowL: 0.5, armR: 0.1 }); coisa(this.mamadeira, lerp(0.1, 0.05, mm), lerp(0.72, 0.6, mm), lerp(0.72, 0.62, mm)); this.mamadeira.rotation.set(-2.1, 0, 0.1);
      por(s8[1], 0.95, 0, -0.7, -0.45, { face: "grin", lean: -0.12, nod: 0.2, fwdL: 0.3, fwdR: 0.3 });
    } else if (id === "crescido") {
      const g = gest(S(6) + 0.1, 0.3); this.fogo.position.set(0.1, 0, 1.3); this.fogo.scale.set(1, 1 + 0.15 * Math.sin(t * 19), 1); bicho(U, 0.05, 0, 0.1, 0, { up: 1, sit: 1, cara: "happy", fwdR: 0.95, elbowR: 1.25, armR: 0.0, fwdL: 0.5, elbowL: 0.6, squash: 0.12 * (1 - g), tilt: 0.06 * Math.sin(t * 4) });
      this.caneca.visible = true; this.caneca.rotation.x = 1.9; for (const [n, x, r] of [[0, -0.95, 0.55], [1, 1.02, -0.55]]) por(s8[n], x, 0, 0.25, r, { sit: 1, face: "laugh", turn: r * 0.3, fwdR: 1.2, elbowR: 0.8, fwdL: 0.5, elbowL: 0.6, hop: 0, tilt: 0.08 * Math.sin(t * 9 + n) }); por(s8[3], -0.6, 0, -1.1, 0.2, { face: "smile" }); por(s8[2], 0.85, 0, -1.1, -0.2, { face: "grin" });
    } else if (id === "marcha") {
      const z = (t - s.a) * 0.9 - 0.5, wk = t * 1.7; for (const [n, x, dz] of [[0, -0.95, 0.2], [1, 1.0, 0.1], [2, -0.95, -1.3], [3, 1.0, -1.4], [4, 0.0, -1.5]]) por(s8[n], x, 0, z + dz, 0, { walk: wk, face: n % 2 ? "smile" : "proud", stride: 1.3 }); bicho(U, 0.02, 0, z, 0, { up: 1, walk: wk, stride: 0.8, cara: "happy" }, { boina: true });
    } else if (id === "chegou") {
      const g = sm((t - S(7, 3)) / 0.35); this.fogo.position.set(-1.6, 0, 0.7); bicho(U, 0.05, 0, 0, 0, { up: 1, cara: g > 0.4 ? "shock" : "smile", nod: -0.3 * g, turn: 0.35 * g, ear: 0.6 * g }); por(s8[0], -0.95, 0, 0.1, 0.3, { face: g > 0.5 ? "shock" : "laugh", nod: -0.3 * g, turn: 0.2 * g, squash: 0.06 * g }); por(s8[1], 1.0, 0, 0.1, -0.3, { face: g > 0.5 ? "shock" : "grin", nod: -0.3 * g, turn: 0.5 * g, squash: 0.06 * g }); por(s8[2], -0.7, 0, -1.1, 0, { face: g > 0.5 ? "shock" : "smile", nod: -0.3 * g }); por(s8[3], 0.95, 0, -1.2, 0, { face: g > 0.5 ? "shock" : "smile", nod: -0.3 * g });
    } else if (id === "bomba") {
      const d = t - s.a; for (const [n, x, z, dir] of [[0, -2.0, 0.6, 1], [1, 1.9, -0.6, -1], [4, -0.6, -1.9, 1], [7, 1.0, 1.4, -1]]) por(s8[n], x + dir * d * 1.7, 0, z, dir * Math.PI / 2, { walk: t * 2.6 + n, stride: 1.3, face: "shock", lean: -0.28, fwdL: 0.5, fwdR: 0.5, elbowL: 1.2, elbowR: 1.2 });
    } else if (id === "espia") {
      const sb = sm((t - S(9) + 0.05) / 0.35); bicho(U, 0.05, lerp(-0.75, -0.42, sb), -0.65, 0.05, { up: 1, cara: "shock", turn: 0.3 * Math.sin((t - S(9)) * 4), ear: 0.2, fwdL: 1.2, fwdR: 1.2, elbowL: 0.6, elbowR: 0.6 }, { boina: true });
    } else if (id === "viu") {
      const d = t - s.a; for (const [n, x, z] of [[0, -0.9, 0.2], [2, 0.7, -1.9]]) { const q = x + d * 0.55, h = 0.86 + 0.03 * Math.sin(t * 15 + n); por(s8[n], q - 0.62, 0, z, Math.PI / 2, { walk: t * 1.6 + n, stride: 0.7, face: "shock", lean: 0.1, fwdL: 0.9, fwdR: 0.9, elbowL: 0.3, elbowR: 0.3 }); por(s8[n + 1], q + 0.72, 0, z, -Math.PI / 2, { walk: -t * 1.6 + n, stride: 0.7, face: "sad", lean: 0.12, fwdL: 0.9, fwdR: 0.9, elbowL: 0.3, elbowR: 0.3 }); coisa(this.caixas[n ? 1 : 0], q + 0.05, h, z); }
    } else if (id === "levanta") {
      const g = sm((t - S(10) + 0.02) / 0.95); bicho(U, 0, 0, lerp(-0.5, 0, g), 0.12, { up: g, cara: "bravo", armL: 0.35, armR: 0.35, elbowL: 0.5, elbowR: 0.5 }, { boina: true });
    } else if (id === "ajuda") {
      const z = -1.4 + (t - s.a) * 1.7; bicho(U, 0, 0, z, 0, { up: 1, walk: t * 1.7, stride: 0.9, cara: "smile", ...CARGA, lean: 0.06 }, { boina: true, carga: true }); por(s8[0], -0.95, 0, -0.9, 0.5, { face: "shock", turn: 0.3 }); por(s8[1], 1.0, 0, -1.0, -0.5, { face: "shock", turn: -0.3, fwdL: 2.2, elbowL: 1.6 });
    } else if (id === "caixa") {
      const d = t - s.a, q = 0.55 - d * 0.18, tr = Math.sin(t * 24) * 0.015; por(s8[2], q - 0.68 - 0.5, 0, -0.6, Math.PI / 2, { walk: t * 1.1, stride: 0.45, face: "sad", lean: 0.2, fwdL: 0.75, fwdR: 0.75, elbowL: 0.3, elbowR: 0.3, squash: 0.06 }); por(s8[3], q + 0.72 - 0.5, 0, -0.6, -Math.PI / 2, { walk: -t * 1.1, stride: 0.45, face: "shock", lean: 0.2, fwdL: 0.75, fwdR: 0.75, elbowL: 0.3, elbowR: 0.3, squash: 0.06 }); coisa(this.caixas[0], q - 0.47, 0.72 + tr, -0.6);
      bicho(U, -2.0 + d * 1.05, 0, 0.75, 1.15, { up: 1, walk: t * 1.6, stride: 0.9, cara: "happy", ...CARGA, lean: 0.05 }, { boina: true, carga: true });
    } else if (id === "firme") {
      const e = t - S(11, 4) - 0.35, p = Math.max(0, 1 - Math.abs(e - 0.12) / 0.2); bicho(U, 0.05, 0, 0, 0.1, { up: 1, cara: e > 0 && e < 0.45 ? "shock" : e >= 0.45 ? "happy" : "neutral", ...CARGA, lean: 0.05, squash: 0.1 * p, tilt: 0.1 * Math.sin(e * 20) * p }, { boina: true, carga: true }); por(s8[0], -1.0, 0, -0.5, 0.5, { face: e > 0.45 ? "grin" : "shock", squash: 0.15 * p, turn: 0.2 }); por(s8[1], 1.05, 0, -0.6, -0.5, { face: e > 0.45 ? "cheer" : "shock", squash: 0.15 * p, armL: e > 0.45 ? 2.5 : 0.2, armR: e > 0.45 ? 2.5 : 0.2 });
    } else if (id === "cabo") {
      const g = sm((t - S(12)) / 0.3); bicho(U, -0.1, 0, 0, 0.35, { up: 1, cara: "happy", turn: 0.25, armR: 0.25 }, { boina: true, divisa: t > S(12, 1) - 0.05 }); por(s8[0], 0.95, 0, 0.1, -1.0, { face: "proud", fwdR: 1.55 * g, elbowR: 0.1, fwdL: 0.2, armR: 0.05 }); por(s8[1], -1.05, 0, -0.5, 0.4, { face: "cheer", armL: 2.5 + 0.2 * Math.sin(t * 12), armR: 2.5 });
    } else if (id === "simbolo") {
      const pb = (this.bandeira.geometry as THREE.PlaneGeometry).attributes.position; for (let n = 0; n < pb.count; n++) { const x = pb.getX(n); pb.setZ(n, Math.sin(x * 3.2 - t * 6) * 0.11 * (x + 1.0) / 2); } pb.needsUpdate = true; this.bandeira.geometry.computeVertexNormals(); this.bandeira.position.y = lerp(2.5, 3.3, eo((t - s.a) / 0.9));
      bicho(U, 0.02, 0, 0.6, 0.0, { up: 1, ...CONT, cara: "happy", nod: 0 }, { boina: true, divisa: true }); por(s8[0], -0.95, 0, 0.5, 0, { face: "proud" }, 1); por(s8[1], 0.98, 0, 0.5, 0, { face: "proud" }, 1);
    } else if (id === "acabou") {
      const d = t - S(13, 1); for (const [n, x, z] of [[0, -0.95, 0.1], [1, 1.0, 0.1], [2, -1.7, -0.7], [3, 1.8, -0.8], [4, -0.55, -1.2], [5, 0.65, -1.3]]) por(s8[n], x, 0, z, 0, { face: "cheer", armL: 2.6 + 0.2 * Math.sin(t * 11 + n), armR: 2.6 + 0.2 * Math.cos(t * 11 + n), hop: Math.abs(Math.sin(t * 8 + n)) * 0.16 }); bicho(U, 0, 0, 0, 0, { up: 1, cara: "happy", armL: 2.5 + 0.15 * Math.sin(t * 10), armR: 2.5, hop: Math.abs(Math.sin(t * 7)) * 0.07 }, { divisa: true });
      this.bones.forEach((q, n) => { const e = d - (n % 3) * 0.06; if (e < 0) return; coisa(q, -2.0 + n * 0.5 + Math.sin(n * 5) * 0.3 * e, Math.max(0.1, 1.7 + (4.4 + (n % 3)) * e - 4.6 * e * e), -0.5 - (n % 3) * 0.4); q.rotation.set(t * 7 + n, 0, t * 5); });
    } else if (id === "pior") {
      const g = sm((t - S(13, 4)) / 0.5); bicho(U, 0, 0, 0, 0, { up: 1, cara: g > 0.45 ? "sad" : "smile", ear: g, nod: 0.12 * g, turn: 0.15 * (1 - g), tilt: 0.06 * g }, { divisa: true });
    } else if (id === "lado") {
      const d = t - s.a; for (const [n, x, z, ry] of [[0, -0.8, 0.1, -1.9], [1, 0.8, 0.1, 1.9], [2, -0.5, -0.9, -2.7], [3, 0.55, -0.9, 2.7]]) por(s8[n], x + Math.sin(ry) * d * 1.25, 0, z + Math.cos(ry) * d * 1.25, ry, { walk: t * 1.4 + n * 0.2, face: "sad", nod: 0.15 }); bicho(U, 0, 0, 0, 0, { up: 1, sit: sm((d - 0.7) / 0.5), cara: "sad", ear: 1, turn: 0.55 * Math.sin(d * 3.4), nod: 0.12 }, { divisa: true });
    }

    if (ox === GUE) {
      this.sacos.visible = id === "espia"; const pts: Record<string, [number, number, number][]> = { bomba: [[1.6, -4, 0], [-2.2, -5.5, 1], [0.4, -7, 2]], espia: [[-2.6, -7, 3]], viu: [[-2.2, -7.5, 4]], levanta: [[2.1, -9, 5]], caixa: [[2.2, -8, 6]], firme: [[-1.5, -5, 7]] };
      this.expl.forEach((g, n) => { const q = pts[id]?.[n]; g.visible = false; if (!q) return; const d = (t - BOMBAS[q[2]]) / 0.9; if (d < 0 || d > 1) return; g.visible = true; g.position.set(q[0], 0, q[1]); g.scale.setScalar(0.5 + 2.0 * eo(d * 1.6)); g.children.forEach((o, k2) => { const mt = (o as THREE.Mesh).material as THREE.MeshBasicMaterial; mt.opacity = 1 - sm((d - 0.35) / 0.65); mt.color.set(d > 0.4 && k2 % 3 === 2 ? "#5a4844" : ["#ffd24a", "#ff8a2a", "#e8502a"][k2 % 3]); }); });
    }
    if (ox === ZOO) {
      const ab = id === "grades" ? 1 - sm((t - S(15, 4)) / (S(15, 7) - S(15, 4))) ** 1.5 : 0; this.port[0].position.x = -2.6 * ab; this.port[1].position.x = 2.6 * ab; const dentro = is("orelha", "abraco", "soldado", "acena"); for (const q of this.port) q.visible = !is("orelha", "abraco", "soldado");
      this.frenteZoo.visible = id === "eles"; this.parede.visible = id !== "eles"; this.balao.visible = false; this.folhas.forEach((q, n) => { q.visible = is("anos", "orelha"); const u = (t * 0.35 + n * 0.137) % 1; q.position.set(-2.4 + ((n * 0.73) % 4.8) + Math.sin(t * 2 + n) * 0.25, 3.6 * (1 - u), id === "orelha" ? -2.2 : -1 + (n % 4) * 0.6); q.rotation.set(t * 3 + n, t * 2, n); });
      const publico = (lista: number[][]) => lista.forEach(([n, x, z]) => por(this.g[n], x, 0, z, Math.PI, { turn: 0.25 * Math.sin(t * 0.8 + n * 2), tilt: 0.06 * Math.sin(t + n), armR: n % 4 === 1 ? 1.9 + 0.1 * Math.sin(t * 7) : 0.2 }));
      if (id === "grades") { const d = sm((t - S(15, 2)) / 0.8), tr = Math.max(0, 1 - Math.abs(t - S(15, 7) - 0.1) / 0.16); bicho(U, 0, 0, -1.5, 0, { up: 1, sit: d, cara: tr > 0 ? "shock" : "sad", ear: 1, nod: 0.1, hop: 0.06 * tr, squash: 0 }); }
      if (id === "anos") { publico([[0, -1.35, 1.5], [1, -0.72, 1.7], [3, 1.2, 1.5], [4, 0.62, 1.9]]); bicho(U, 0, 0, -1.6, 0.9, { up: 1, sit: 1, cara: "sono", ear: 1, nod: 0.25 }); }
      if (id === "orelha") { const e = S(16, 7), tw = t > e ? Math.sin((t - e) * 30) * Math.exp(-(t - e) * 4) : 0, ac = sm((t - e - 0.4) / 0.15); bicho(U, 0.1, 0, -1.6, 0.2, { up: 1, sit: 1, cara: ac > 0.5 ? "shock" : "sono", ear: (1 - sm((t - e) / 0.2)) + tw * 0.7, nod: 0.25 * (1 - ac), turn: 0.1 * ac }); const pb = back((t - e + 0.1) / 0.25); this.balao.visible = t > e - 0.1; this.balao.scale.setScalar(Math.max(0.01, pb) * 0.72); this.balao.position.set(-0.02, 2.02, -1.2); this.balao.quaternion.copy(cam.quaternion); }
      if (id === "acena") { const g = sm((t - S(17, 1)) / 0.55), ac = gest(S(17, 3), 0.3); bicho(U, 0, 0, -1.5, 0, { up: 1, sit: 1 - g, cara: ac > 0.5 ? "happy" : "shock", armR: 0.25 + 2.25 * ac + (ac > 0.9 ? 0.28 * Math.sin((t - S(17, 3)) * 13) : 0), foldR: 0.3 * ac, elbowR: 0.1 }); }
      if (id === "eles") { const jov = t >= T_JOVEM && t < T_VOLTA, L = jov ? s8 : this.v, pop = Math.max(0, 1 - Math.abs(t - (t < (T_JOVEM + T_VOLTA) / 2 ? T_JOVEM : T_VOLTA) - 0.06) / 0.16); [[-0.78, 1.0], [0, 0.75], [0.78, 1.0]].forEach(([x, z], n) => { por(L[n], x, 0, z, Math.PI, { face: jov ? "cheer" : n === 1 ? "tear" : "smile", squash: 0.2 * pop, hop: 0.08 * pop, armL: n === 2 ? 2.5 + 0.25 * Math.sin(t * 11) : 0.3, armR: n === 0 ? 2.5 + 0.25 * Math.sin(t * 11) : 0.3 }); }); publico([]); }
      if (id === "pula") { const d = clamp01((t - S(19, 2) + 0.15) / 0.95), y = Math.sin(Math.PI * d) * 2.35; por(this.v[1], 0.35, y, lerp(1.3, -0.95, sm(d)), Math.PI, { face: "cheer", hop: d > 0 && d < 1 ? 0.01 : 0, armL: d > 0 ? 2.5 : 0.5, armR: d > 0 ? 2.5 : 0.5, walk: d > 0 && d < 1 ? t * 2 : undefined, squash: d === 0 ? 0.15 * sm((t - S(19) - 0.05) / 0.2) : 0 }); por(this.v[0], -0.55, 0, 1.5, Math.PI - 0.3, { face: "shock", armR: 1.5 }); this.g[3].root.visible = false; por(this.v[2], -1.35, 0, 1.3, Math.PI - 0.4, { face: "cheer", armL: 2.4, armR: 2.4 }); bicho(U, -0.05, 0, -2.0, 0.1, { up: 1, cara: "happy", fwdL: 1.1 * d, fwdR: 1.1 * d, armL: 0.6, armR: 0.6 }); }
      if (id === "abraco") { const g = sm((t - s.a) / 0.35), ba = Math.sin(t * 5) * 0.05; bicho(U, -0.3, 0, -1.5, 1.05, { up: 1, cara: "happy", fwdL: 1.2, fwdR: 1.2, armL: lerp(0.7, 0.0, g), armR: lerp(0.7, 0.0, g), elbowL: 0.4 + 0.5 * g, elbowR: 0.4 + 0.5 * g, tilt: -0.1 * g + ba, turn: -0.45, nod: 0.12 }); por(this.v[1], lerp(0.75, 0.36, g), 0.04 * g, lerp(-1.0, -1.15, g), -1.95, { face: "tear", fwdL: 1.7, fwdR: 1.7, armL: 0.35, armR: 0.35, elbowL: 0.2, elbowR: 0.2, tilt: 0.12 * g, turn: 0.95 }); }
      if (id === "mundo") { publico([[0, -1.55, 1.6], [1, -0.95, 1.3], [3, 1.25, 1.6], [7, 0.75, 1.3], [5, 2.1, 1.9], [4, -2.3, 1.9]]); bicho(U, 0, 0, -1.6, 0.25, { up: 1, sit: 1, cara: "neutral", turn: 0.25 * Math.sin(t) }); }
      if (id === "soldado") { const g = sm((t - S(21, 2)) / 0.5); bicho(U, -0.75, 0, -2.0, 0.35, { up: 1, sit: 1, cara: g > 0.5 ? "happy" : "smile", nod: -0.05 }); this.som.root.visible = true; bicho(this.som, 0.45, 0.05, -3.77, 0, { up: 1, ...CONT, armR: lerp(0.2, 1.7, g), foldR: 1.75 * g }, { boina: true }); const e = lerp(0.85, 1.02, eo((t - s.a) / 0.9)); this.som.root.scale.set(e, e, 0.02); }
      void dentro;
    }
    const foco: Record<string, P3> = { navio: [0, 1, 0.5], simbolo: [0, 2.5, -1], eles: [0, 1.3, 0.9], pula: [0.3, 1.4, 0], mundo: [0, 1, 0], soldado: [0, 1.2, -2.6] }; return foco[id] ? V(ox + foco[id][0], foco[id][1], foco[id][2]) : look;
  }
}
