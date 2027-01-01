// "Quem está do seu lado?" — Nicholas Winton em 3D. Cinco lugares num mundo só, separados em x:
// estúdio de TV (0), estação (1000), escritório/casa (2000), sótão (3000), casa da família (4000).
// Todos os tempos saem de tempos.json (gerado por voz.py a partir da narração).
import * as THREE from "three";
import { Char, Look, suitcase, toon, GRADMAP } from "./chars";
import { NOINK } from "../pisa/ink";
import J from "./tempos.json";

export const FPS = 30;
const PAL = (J as { total: number; palavras: { w: string; f: number; a: number; z: number }[] });
export const TOTAL = Math.round(PAL.total * FPS);
const W: number[][] = []; const Z: number[] = [];
for (const p of PAL.palavras) { (W[p.f] ??= []).push(p.a); Z[p.f] = p.z; }
const S = (i: number, w = 0) => W[i][w];

const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
const sm = (x: number) => { const u = clamp01(x); return u * u * u * (u * (6 * u - 15) + 10); };
const eo = (x: number) => 1 - (1 - clamp01(x)) ** 3;
const lerp = (a: number, b: number, u: number) => a + (b - a) * u;
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const back = (x: number) => { const u = clamp01(x), c1 = 1.9, c3 = c1 + 1; return 1 + c3 * (u - 1) ** 3 + c1 * (u - 1) ** 2; };
const EST = 1000, ESC = 2000, SOT = 3000, CASA = 4000;

// ------------------------------------------------------------------ luz por clima
type Clima = { top: string; hor: string; hc: string; hg: string; hi: number; sc: string; si: number; dir: [number, number, number]; spot?: number; fog?: [number, number] };
const CLIMA: Record<string, Clima> = {
  palcoEscuro: { top: "#141127", hor: "#2a2348", hc: "#7f86d8", hg: "#33264a", hi: 0.62, sc: "#9aa0ff", si: 0.35, dir: [0.3, 0.8, 0.6], spot: 1 },
  palco: { top: "#2a2050", hor: "#4a3a70", hc: "#fff0e0", hg: "#8a6a80", hi: 1.0, sc: "#fff0d8", si: 2.1, dir: [0.35, 0.75, 0.6] },
  palcoCostas: { top: "#2a2050", hor: "#4a3a70", hc: "#fff0e0", hg: "#8a6a80", hi: 1.0, sc: "#fff0d8", si: 2.1, dir: [0.4, 0.7, -0.6] },
  frio: { top: "#6f8fb4", hor: "#c3d2de", hc: "#d4e4f6", hg: "#7f8088", hi: 1.0, sc: "#f4f1ea", si: 1.9, dir: [0.4, 0.75, 0.5], fog: [18, 120] },
  guerra: { top: "#1c1824", hor: "#a8402c", hc: "#c07a78", hg: "#4a3646", hi: 0.85, sc: "#ff9468", si: 1.0, dir: [-0.5, 0.45, 0.5], fog: [14, 90] },
  vazio: { top: "#2c3852", hor: "#7486a0", hc: "#9fb4dc", hg: "#40445a", hi: 0.72, sc: "#bcd0f4", si: 0.95, dir: [-0.4, 0.7, 0.5], fog: [10, 70] },
  manha: { top: "#4a90dc", hor: "#ffe3b8", hc: "#fff0dc", hg: "#a08a70", hi: 1.0, sc: "#ffe2b0", si: 2.5, dir: [0.5, 0.6, 0.55], fog: [30, 200] },
  sala: { top: "#8ab4e0", hor: "#dfe9f2", hc: "#fff4e4", hg: "#a88a70", hi: 1.0, sc: "#fff0d8", si: 2.0, dir: [0.5, 0.75, 0.55] },
  noite: { top: "#1e2444", hor: "#3a4470", hc: "#a8a8dc", hg: "#4a3a50", hi: 0.72, sc: "#ffc890", si: 1.35, dir: [-0.5, 0.6, 0.55] },
  sotao: { top: "#2a2236", hor: "#4a3a44", hc: "#d8c0c0", hg: "#6a4a40", hi: 0.85, sc: "#ffd9a0", si: 1.5, dir: [0.25, 0.75, 0.6] },
};

// ------------------------------------------------------------------ cenas: começo, clima, desfoque e câmera (relativa ao lugar)
type K = { t: number; p: [number, number, number]; l: [number, number, number]; fov: number; r?: number };
type Cena = { id: string; a: number; ox: number; clima: string; blur: number; k: K[] };
const c = (id: string, a: number, ox: number, clima: string, blur: number, ...k: K[]): Cena => ({ id, a, ox, clima, blur, k });
const k = (t: number, p: K["p"], l: K["l"], fov: number, r = 0): K => ({ t, p, l, fov, r });
const fimT = PAL.total;
export const CENAS: Cena[] = [
  c("gancho", 0, 0, "palcoEscuro", 7, k(0, [0.44, 1.5, 4.8], [0.44, 1.2, 0], 40), k(1.7, [0.44, 1.48, 4.5], [0.44, 1.2, 0], 39), k(S(1), [0.6, 1.48, 4.0], [0.48, 1.24, 0], 39)),
  c("gancho2", S(1) - 0.05, 0, "palcoEscuro", 8, k(S(1), [-1.0, 1.45, 2.5], [0.05, 1.24, 0], 34, 0.04), k(S(2), [-0.7, 1.42, 2.2], [0.08, 1.27, 0], 32, 0.02)),
  c("fila", S(2) - 0.08, EST, "frio", 5, k(S(2), [-3.4, 1.15, 4.6], [-0.9, 0.95, -0.4], 42), k(S(2, 9), [1.5, 1.2, 4.3], [0.9, 1.05, -0.4], 42), k(S(3), [1.5, 1.7, 5.8], [0.8, 1.9, -0.6], 50, -0.03)),
  c("bolsa", S(3) - 0.08, ESC, "sala", 7, k(S(3), [0.5, 1.55, 3.5], [0, 1.3, -0.7], 36), k(S(5), [0.25, 1.5, 2.9], [0, 1.35, -0.7], 36)),
  c("trem", S(5) - 0.05, EST, "manha", 3, k(S(5), [5.9, 0.95, 4.8], [2.2, 1.5, -3.0], 46, 0.05), k(S(5, 4), [6.7, 1.05, 3.9], [3.1, 1.55, -3.0], 48, 0.02)),
  c("carimbo", S(5, 4) - 0.1, ESC, "sala", 9, k(S(5, 4), [0.1, 1.75, 0.85], [0, 0.76, 0.0], 40), k(S(5, 5) + 0.1, [0.05, 1.6, 0.75], [0, 0.76, 0.0], 38, 0.04)),
  c("familia", S(5, 5) - 0.02, CASA, "manha", 5, k(S(5, 5), [-1.3, 1.1, 5.6], [0.1, 0.95, 0], 38), k(S(6), [-0.5, 1.1, 4.5], [0.3, 0.95, 0], 36)),
  c("oito", S(6) - 0.1, EST, "manha", 3, k(S(6), [-2.6, 1.5, 3.6], [0.4, 1.5, -3.0], 48, -0.03), k(S(7), [-1.3, 1.6, 2.7], [0.7, 1.75, -3.0], 48)),
  c("placa", S(7) - 0.08, EST, "manha", 5, k(S(7), [0.0, 1.9, 5.0], [0, 2.9, -1.0], 40), k(S(8), [0, 2.2, 3.9], [0, 2.95, -1.0], 38)),
  c("nono", S(8) - 0.08, EST, "frio", 4, k(S(8), [2.3, 1.4, 4.4], [0.3, 1.5, -3.0], 50), k(S(9), [1.2, 1.5, 3.5], [0.1, 1.55, -3.0], 49)),
  c("guerra", S(9) - 0.05, EST, "guerra", 3, k(S(9), [-0.9, 0.8, 5.6], [0.2, 2.0, -2.0], 50, 0.06), k(S(10), [-0.5, 0.8, 5.0], [0.2, 2.1, -2.0], 48, 0.03)),
  c("vazio", S(10) - 0.06, EST, "vazio", 5, k(S(10), [0.7, 0.75, 3.6], [0.05, 0.72, -0.2], 42), k(S(11), [0.9, 1.1, 5.2], [0.1, 1.2, -0.4], 46)),
  c("album", S(11) - 0.06, ESC, "sala", 8, k(S(11), [0.35, 2.0, 1.75], [0, 1.0, -0.25], 44), k(S(12) - 0.05, [0.25, 1.65, 2.5], [0, 1.15, -0.5], 40), k(S(13), [0.1, 1.5, 3.2], [0, 1.2, -0.6], 38)),
  c("sotao", S(13) - 0.06, SOT, "sotao", 6, k(S(13), [1.3, 1.6, 4.0], [0, 0.95, 0], 42), k(S(14), [0.5, 1.45, 2.5], [0, 1.15, 0], 38)),
  c("leitura", S(14) - 0.06, 0, "palcoCostas", 8, k(S(14), [0.7, 1.55, 2.2], [0, 1.28, 5.5], 36), k(S(14, 7) - 0.03, [0.45, 1.5, 2.9], [0, 1.36, 5.5], 35)),
  c("vera", S(14, 7) - 0.06, 0, "palco", 9, k(S(14, 7), [1.25, 1.45, 2.6], [0.9, 1.3, 0], 30), k(S(15, 2), [1.1, 1.42, 2.15], [0.88, 1.33, 0], 30)),
  c("lado", S(15, 2) + 0.1, 0, "palco", 8, k(S(15, 3), [0.75, 1.5, 2.6], [0.75, 1.26, 0], 34), k(S(15, 9), [0.43, 1.45, 4.0], [0.43, 1.22, 0], 38), k(S(16), [0.43, 1.42, 3.7], [0.43, 1.22, 0], 38)),
  c("olhos", S(16) - 0.06, 0, "palco", 10, k(S(16), [-0.6, 1.42, 2.4], [0.02, 1.26, 0], 32), k(S(18), [-0.35, 1.4, 1.95], [0.02, 1.3, 0], 31)),
  c("volta", S(18) - 0.06, 0, "palcoCostas", 4, k(S(18), [0.42, 2.15, -3.3], [0.34, 1.3, 1.5], 42), k(S(19), [0.42, 2.0, -2.7], [0.3, 1.35, 2.5], 42)),
  c("pergunta", S(19) - 0.06, 0, "palcoCostas", 8, k(S(19), [-0.5, 1.5, 2.7], [0, 1.38, 5.5], 34), k(S(20), [-0.3, 1.5, 3.1], [0, 1.4, 5.5], 32)),
  c("depe", S(20) - 0.06, 0, "palco", 6, k(S(20), [0.0, 1.35, 2.9], [0.05, 1.3, 0], 36), k(S(21, 1), [0.0, 1.4, 3.1], [0.05, 1.36, 0], 37), k(S(22), [0.1, 1.5, 3.4], [0.05, 1.5, 0], 39)),
  c("dezenas", S(22) - 0.1, 0, "palco", 0, k(S(22), [0.4, 2.4, 5.0], [0.1, 1.9, -1.8], 46), k(S(23), [0.1, 3.3, 7.4], [0.1, 2.3, -2.2], 46)),
  c("criancas", S(23) - 0.08, 0, "palco", 3, k(S(23), [-0.9, 2.5, 3.9], [0, 2.05, -1.8], 42), k(S(25), [0.7, 2.7, 4.2], [0, 2.35, -1.8], 42)),
  c("final", S(25) - 0.08, 0, "palco", 7, k(S(25), [0.56, 1.48, 4.0], [0.44, 1.22, 0], 38), k(fimT, [0.44, 1.5, 4.8], [0.44, 1.2, 0], 40)),
];
export const cenaEm = (f: number) => { const t = f / FPS; let r = CENAS[0]; for (const x of CENAS) if (t >= x.a) r = x; return r; };
export const FLASHES = ["fila", "sotao", "leitura", "criancas"].map((id) => Math.round(CENAS.find((x) => x.id === id)!.a * FPS));

// ------------------------------------------------------------------ utilidades de desenho
const canvasTex = (w: number, h: number, draw: (g: CanvasRenderingContext2D) => void, rep?: [number, number]) => {
  const cv = document.createElement("canvas"); cv.width = w; cv.height = h; draw(cv.getContext("2d")!);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); }
  return t;
};
const luz = (col: string) => new THREE.MeshBasicMaterial({ color: col });
const tmap = (map: THREE.Texture) => new THREE.MeshToonMaterial({ map, gradientMap: GRADMAP });
const box = (w: number, h: number, d: number) => new THREE.BoxGeometry(w, h, d);
const cil = (r0: number, r1: number, h: number, n = 20) => new THREE.CylinderGeometry(r0, r1, h, n);
const add = (p: THREE.Object3D, g: THREE.BufferGeometry, m: THREE.Material | string, x = 0, y = 0, z = 0, noink = false) => {
  const o = new THREE.Mesh(g, typeof m === "string" ? toon(m) : m); o.position.set(x, y, z);
  o.castShadow = !noink; o.receiveShadow = true; if (noink) o.layers.set(NOINK); p.add(o); return o;
};
const tabuas = (base: string, linha: string) => canvasTex(512, 512, (g) => {
  g.fillStyle = base; g.fillRect(0, 0, 512, 512); g.strokeStyle = linha; g.lineWidth = 6;
  for (let i = 0; i < 4; i++) { const y = i * 128; g.beginPath(); g.moveTo(0, y); g.lineTo(512, y); g.stroke(); const x = (i * 190) % 512; g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + 128); g.stroke(); }
});
const carinha = (g: CanvasRenderingContext2D, x: number, y: number, s: number, i: number) => {
  const pele = ["#ffe0bf", "#f6d3b0", "#f1c7a0"][i % 3], cab = ["#5a3b2a", "#c9893a", "#2a1d18", "#8a4a2a"][i % 4];
  g.fillStyle = ["#9db8c8", "#c8b89d", "#b8a0b0"][i % 3]; g.fillRect(x, y, s, s * 1.2);
  g.fillStyle = ["#c8453c", "#3a6ab0", "#4a8a5a", "#d8a83c"][(i * 3) % 4]; g.beginPath(); g.ellipse(x + s / 2, y + s * 1.2, s * 0.36, s * 0.34, 0, Math.PI, 0); g.fill();
  g.fillStyle = cab; g.beginPath(); g.arc(x + s / 2, y + s * 0.5, s * 0.31, 0, 7); g.fill();
  g.fillStyle = pele; g.beginPath(); g.arc(x + s / 2, y + s * 0.56, s * 0.26, 0, 7); g.fill();
  g.fillStyle = "#241726"; for (const d of [-1, 1]) { g.beginPath(); g.arc(x + s / 2 + d * s * 0.1, y + s * 0.55, s * 0.035, 0, 7); g.fill(); }
  g.strokeStyle = "#241726"; g.lineWidth = s * 0.03; g.beginPath(); g.arc(x + s / 2, y + s * 0.61, s * 0.09, 0.3, 2.8); g.stroke();
  g.strokeStyle = "#fbf6e8"; g.lineWidth = s * 0.06; g.strokeRect(x, y, s, s * 1.2);
};
const pagina = (seed: number) => canvasTex(420, 560, (g) => {
  g.fillStyle = "#f0e3c4"; g.fillRect(0, 0, 420, 560);
  for (let r = 0; r < 3; r++) for (let q = 0; q < 3; q++) { const x = 26 + q * 128, y = 22 + r * 178; carinha(g, x, y, 108, seed + r * 3 + q); g.fillStyle = "rgba(60,40,40,.55)"; g.fillRect(x + 6, y + 140, 92, 5); g.fillRect(x + 6, y + 152, 62, 5); }
});
/** álbum: aberto = 1 mostra as fotos, 0 = fechado */
const fazAlbum = () => {
  const g = new THREE.Group(), capa = toon("#8a2f35"), L = 0.34, H = 0.46;
  add(g, box(L, 0.025, H), capa, L / 2, 0.012, 0); add(g, box(L - 0.03, 0.03, H - 0.03), "#f0e3c4", L / 2, 0.038, 0);
  add(g, new THREE.PlaneGeometry(L - 0.03, H - 0.03).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: pagina(4) }), L / 2, 0.056, 0, true);
  const folha = new THREE.Group(); folha.position.y = 0.055; g.add(folha);
  add(folha, box(L, 0.022, H), capa, L / 2, 0.012, 0);
  add(folha, new THREE.PlaneGeometry(L - 0.03, H - 0.03).rotateX(Math.PI / 2).rotateY(0), new THREE.MeshBasicMaterial({ map: (() => { const t = pagina(1); t.wrapT = THREE.RepeatWrapping; t.repeat.y = -1; return t; })() }), L / 2, -0.001, 0, true);
  add(folha, box(0.2, 0.004, 0.09), "#e8c878", L / 2, 0.025, -0.08);
  const abre = (u: number) => { folha.rotation.z = u * Math.PI * 0.985; };
  return { g, abre };
};
const fumaca = (n: number) => { const g = new THREE.Group(); for (let i = 0; i < n; i++) add(g, new THREE.SphereGeometry(1, 14, 10), new THREE.MeshToonMaterial({ color: "#f6f4f0", gradientMap: GRADMAP, transparent: true, opacity: 0.9 }), 0, 0, 0, true).castShadow = false; return g; };

// ------------------------------------------------------------------ elenco
const PELES = ["#ffe0bf", "#f6d3b0", "#f1c7a0", "#fbd8b8"];
const CABK = ["#5a3b2a", "#c9893a", "#2a1d18", "#8a4a2a", "#3a2418"];
const ROUPAK = ["#b8453c", "#3a6a9a", "#5a7a4a", "#c8963c", "#7a5a8a", "#8a5a3c", "#2f7a7a"];
const crianca = (i: number): Look => ({ shirt: ROUPAK[(i * 3) % 7], skin: PELES[i % 4], hair: CABK[(i * 2) % 5], hat: (["hair", "bob", "cap", "bob", "hair", "bun"] as const)[i % 6], hatCol: ["#5a4a3c", "#3a4458"][i % 2], skirt: i % 6 === 1 || i % 6 === 3 || i % 6 === 5, scale: 0.62 + (i % 4) * 0.045 });
const BRANCOS = ["#f4f2ee", "#e4e2e2", "#d8d6d8", "#fbfaf6"];
const ROUPAV = ["#4a6a9a", "#a8524a", "#5a8a6a", "#c89a4a", "#7a5a9a", "#3a7a8a", "#b86a8a", "#6a6a78"];
const velho = (i: number): Look => ({ shirt: ROUPAV[(i * 5) % 8], skin: PELES[(i + 1) % 4], hair: BRANCOS[i % 4], hat: (["bob", "old", "hair", "curly", "bun", "hair"] as const)[(i * 5) % 6], skirt: [0, 4].includes((i * 5) % 6), lips: [0, 3, 4].includes((i * 5) % 6), old: true, glasses: i % 4 === 1, collar: [1, 2, 5].includes((i * 5) % 6), tie: (i * 5) % 6 === 1 ? "#8a2f35" : undefined, scale: 0.95 + (i % 3) * 0.03 });
const maleta = (i: number) => { const s = suitcase(["#8a5a33", "#6a4a3a", "#a87848", "#5a5448"][i % 4]); s.scale.setScalar(0.85); return s; };
/** plaquinha com número que as crianças levavam no pescoço */
const plaquinha = (ch: Char, n: number) => { const t = canvasTex(128, 96, (g) => { g.fillStyle = "#fbf6e8"; g.fillRect(0, 0, 128, 96); g.strokeStyle = "#5a4a3c"; g.lineWidth = 8; g.strokeRect(4, 4, 120, 88); g.fillStyle = "#2a2026"; g.font = "800 58px Arial, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(String(n), 64, 52); });
  const p = add(ch.body, new THREE.PlaneGeometry(0.19, 0.14), new THREE.MeshBasicMaterial({ map: t }), 0, 0.33, ch.look.skirt ? 0.285 : 0.2, true); p.rotation.x = ch.look.skirt ? -0.25 : -0.02; };

export class Mundo {
  root = new THREE.Group(); hemi = new THREE.HemisphereLight(); sun = new THREE.DirectionalLight(); spot = new THREE.SpotLight("#ffe2b0", 0, 14, 0.24, 0.55, 0); fog = new THREE.Fog("#fff", 40, 260); sky: THREE.Mesh;
  skyMat = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { top: { value: new THREE.Color() }, hor: { value: new THREE.Color() } },
    vertexShader: "varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0);} ",
    fragmentShader: "uniform vec3 top; uniform vec3 hor; varying vec3 vP; void main(){ float u = clamp(vP.y*1.6,0.0,1.0); gl_FragColor = vec4(mix(hor, top, pow(u,0.7)),1.0);} " });
  L: Record<number, THREE.Group> = {};
  win: Char; win2: Char; vera: Char; sombra: Char; apres: Char; jovem: Char; idosoCasa: Char; esposa: Char;
  plateia: { v: Char; k: Char; x: number; y: number; z: number; r: number }[] = []; cadeiras: THREE.Group[] = [];
  interroga: THREE.Mesh; albTV = fazAlbum(); albMesa = fazAlbum(); albSot = fazAlbum();
  fila: Char[] = []; trem = new THREE.Group(); janela: Char[] = []; fum = fumaca(16); rodas: THREE.Object3D[] = []; placa: THREE.Mesh; placaG = new THREE.Group(); texN: Record<string, THREE.MeshBasicMaterial> = {}; sinal: THREE.Mesh; malaSo: THREE.Group; urso = new THREE.Group();
  bolsaG = new THREE.Group(); casaG = new THREE.Group(); papeis: THREE.Mesh[] = []; carimbo = new THREE.Group(); marca: THREE.Mesh; doc: THREE.Mesh; lenco: THREE.Mesh; postes = new THREE.Group();
  pai: Char; mae: Char; filho: Char; tampa = new THREE.Group(); brilho: THREE.Mesh; poeira: THREE.Points; brilhos: THREE.Mesh[] = []; olofote = new THREE.Mesh();

  constructor() {
    const R = this.root; this.sky = new THREE.Mesh(new THREE.SphereGeometry(700, 32, 16), this.skyMat); this.sky.layers.set(NOINK); this.sky.frustumCulled = false;
    R.add(this.sky, this.hemi, this.sun, this.sun.target, this.spot, this.spot.target);
    this.sun.castShadow = true; this.sun.shadow.mapSize.set(1536, 1536); this.sun.shadow.bias = -0.0003; this.sun.shadow.normalBias = 0.02;
    for (const x of [0, EST, ESC, SOT, CASA]) { const g = new THREE.Group(); g.position.x = x; this.L[x] = g; R.add(g); }

    // ============ ESTÚDIO ============
    const E = this.L[0];
    add(E, box(16, 0.1, 26), tmap(tabuas("#8a5a6a", "rgba(50,20,40,.4)")), 0, -0.05, 2);
    for (let r = 0; r < 6; r++) { const h = 0.24 + 0.5 * r; add(E, box(9.4, h, 1.1), r % 2 ? "#5a3a5c" : "#6a4668", 0, h / 2, -1.1 * r + 0.02); }
    for (let i = 0; i < 19; i++) add(E, cil(0.5, 0.5, 8, 10), i % 2 ? "#4a3a8a" : "#3c3078", -8 + i * 0.9, 4, -7.4);
    for (let i = 0; i < 12; i++) { add(E, new THREE.SphereGeometry(0.16, 12, 10), luz(["#ffd27a", "#ff9a8a", "#8ad0ff"][i % 3]), -5.5 + i, 5.0 + Math.sin(i * 1.1) * 0.25, -6.7, true); }
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const h = add(E, cil(0.16, 0.24, 0.45, 14), "#2a2634", s * (1.3 + i * 1.3), 5.6, -4.6); h.rotation.x = 0.7; add(h, cil(0.2, 0.2, 0.02, 14), luz("#fff4cc"), 0, -0.235, 0, true); }
    // fundo do palco (atrás da apresentadora)
    add(E, box(16, 8, 0.3), "#e88a5a", 0, 4, 9); for (let i = 0; i < 5; i++) add(E, new THREE.TorusGeometry(1.3 + i * 0.8, 0.28, 10, 40, Math.PI), ["#ffd27a", "#f4f0e6", "#4aa0a8", "#3c5a9a", "#c8453c"][i], 0, 0.3, 8.7);
    add(E, box(2.0, 0.86, 0.6), "#3c5a9a", 0, 0.43, 4.6); add(E, box(2.2, 0.08, 0.7), "#f4f0e6", 0, 0.88, 4.6);
    for (const s of [-1, 1]) { const g = new THREE.Group(); add(g, box(0.5, 0.45, 0.8), "#3a3a48", 0, 1.55, 0); add(g, cil(0.13, 0.16, 0.35), "#22222c", 0, 1.55, -0.55).rotation.x = Math.PI / 2; add(g, cil(0.07, 0.09, 1.3), "#55556a", 0, 0.7, 0); add(g, cil(0.45, 0.5, 0.12), "#2a2a36", 0, 0.08, 0); add(g, new THREE.SphereGeometry(0.05, 10, 8), luz("#ff3a30"), 0.15, 1.83, -0.3, true); g.position.set(s * 2.3, 0, 3.4); g.rotation.y = s * 0.35; E.add(g); }
    const cadeira = (x: number, y: number, z: number) => { const g = new THREE.Group(); add(g, box(0.66, 0.1, 0.5), "#a83a4a", 0, 0.18, 0.05); add(g, box(0.66, 0.66, 0.1), "#b8455a", 0, 0.5, -0.27); add(g, box(0.5, 0.14, 0.4), "#3a2a3c", 0, 0.07, 0); g.position.set(x, y, z); E.add(g); return g; };
    let n = 0;
    for (let r = 0; r < 6; r++) for (let q = -4; q <= 4; q++) {
      const x = q * 0.85 + (r % 2 ? 0.2 : 0), y = 0.24 + r * 0.5, z = -r * 1.1; const cad = cadeira(x, y, z); if (r) this.cadeiras.push(cad);
      if (r === 0 && (q === 0 || q === 1)) continue;
      const i = n++; const v = new Char(velho(i)), kk = new Char(crianca(i)); plaquinha(kk, 11 + i * 13); kk.hold.add(maleta(i));
      v.root.position.set(x, y, z); kk.root.position.set(x, y, z + 0.2); E.add(v.root, kk.root); this.plateia.push({ v, k: kk, x, y, z, r });
    }
    const winL: Look = { shirt: "#5c6678", skin: "#f8d2b0", hair: "#f4f2ee", hat: "old", glasses: true, old: true, collar: true, tie: "#a83a3a" };
    this.win = new Char(winL); this.win2 = new Char({ ...winL, shirt: "#8a6a4a", tie: "#2f5a7a" });
    this.vera = new Char({ shirt: "#d2486a", skin: "#ffe0bf", hair: "#e9e4de", hat: "bob", lips: true, old: true, skirt: true, scale: 0.95 });
    this.sombra = new Char({ shirt: "#0e0c16", skin: "#0e0c16", hair: "#0e0c16", hat: "bob", skirt: true, noface: true, scale: 0.95 });
    this.apres = new Char({ shirt: "#2f9a8f", skin: "#ffe0bf", hair: "#6a3c26", hat: "bob", lips: true, skirt: true, collar: true });
    E.add(this.win.root, this.win2.root, this.vera.root, this.sombra.root, this.apres.root, this.albTV.g);
    this.lenco = add(this.win.armR.tip, new THREE.SphereGeometry(0.075, 12, 10), "#fbfbf8", 0, -0.06, 0.02); this.lenco.scale.set(1.1, 1.2, 0.6);
    this.interroga = add(E, new THREE.PlaneGeometry(0.42, 0.56), new THREE.MeshBasicMaterial({ alphaTest: 0.5, map: canvasTex(192, 256, (g) => { g.font = "900 240px Arial, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.lineWidth = 26; g.lineJoin = "round"; g.strokeStyle = "#1a1226"; g.strokeText("?", 96, 136); g.fillStyle = "#ffd24a"; g.fillText("?", 96, 136); }) }), 0.85, 2.0, 0.1, true); this.interroga.castShadow = false;
    for (let i = 0; i < 26; i++) { const b = add(E, new THREE.OctahedronGeometry(0.06), luz("#fff0a8"), 0, 0, 0, true); b.castShadow = false; this.brilhos.push(b); }

    // ============ ESTAÇÃO ============
    const T = this.L[EST]; T.add(this.postes);
    add(T, box(60, 0.9, 9), tmap(canvasTex(512, 512, (g) => { g.fillStyle = "#b8b0a4"; g.fillRect(0, 0, 512, 512); g.strokeStyle = "rgba(70,60,60,.35)"; g.lineWidth = 5; for (let i = 0; i < 512; i += 128) { g.strokeRect(i, 0, 128, 512); g.strokeRect(0, i, 512, 128); } }, [6, 2])), 0, -0.45, 2.9);
    add(T, box(60, 0.03, 0.22), "#f2e6c0", 0, 0.015, -1.35); add(T, box(60, 0.2, 6), "#5a5250", 0, -0.95, -4.2); for (const z of [-2.5, -3.7]) add(T, box(60, 0.12, 0.1), "#8a8a92", 0, -0.78, z);
    add(T, box(60, 7.5, 0.5), "#b88a6a", 0, 2.8, -7.4);
    for (let i = -6; i <= 6; i++) { add(T, box(0.6, 7.5, 0.5), "#8a5c48", i * 4, 2.8, -7.1); const sh = new THREE.Shape(); sh.moveTo(-1.1, 0); sh.lineTo(-1.1, 2.6); sh.absarc(0, 2.6, 1.1, Math.PI, 0, true); sh.lineTo(1.1, 0); add(T, new THREE.ShapeGeometry(sh, 16), luz("#cfe2ee"), i * 4 + 2, 1.6, -7.1, true); add(T, box(0.08, 3.6, 0.05), "#5a4038", i * 4 + 2, 3.4, -7.05); add(T, box(2.2, 0.08, 0.05), "#5a4038", i * 4 + 2, 3.9, -7.05); }
    for (let i = -4; i <= 4; i++) { add(this.postes, cil(0.09, 0.13, 4.6), "#3c5a52", i * 5 + 2.5, 2.3, -1.9); add(this.postes, box(0.14, 0.14, 6), "#3c5a52", i * 5 + 2.5, 4.6, -3.6); } add(T, box(60, 0.14, 1.6), "#4a6a62", 0, 4.75, -1.9);
    // placa pendurada com o contador
    add(this.placaG, box(2.3, 1.15, 0.16), "#2a2c34"); for (const s of [-1, 1]) add(this.placaG, box(0.05, 1.3, 0.05), "#3a3a42", s * 0.8, 1.2, 0); this.placa = add(this.placaG, new THREE.PlaneGeometry(2.12, 0.98), luz("#14161c"), 0, 0, 0.09, true); this.placaG.position.set(0, 2.95, -1.0); T.add(this.placaG);
    const post = new THREE.Group(); add(post, cil(0.06, 0.08, 3.2), "#3a3a42", 0, 1.6, 0); add(post, box(0.42, 0.8, 0.2), "#22222a", 0, 3.3, 0); this.sinal = add(post, new THREE.SphereGeometry(0.15, 16, 12), luz("#6ae07a"), 0, 3.3, 0.1, true); post.position.set(-1.35, 0, -1.2); T.add(post);
    // trem
    const verm = "#a8323a", pr = "#2e333c", lat = "#d8ac4c"; const lo = new THREE.Group();
    add(lo, cil(0.85, 0.85, 4.2, 28), pr, 0.8, 1.5, 0).rotation.z = Math.PI / 2; add(lo, cil(0.87, 0.87, 0.35, 28), verm, 2.9, 1.5, 0).rotation.z = Math.PI / 2; add(lo, cil(0.7, 0.7, 0.1, 28), "#4a505c", 3.1, 1.5, 0).rotation.z = Math.PI / 2; add(lo, new THREE.SphereGeometry(0.17, 16, 12), luz("#fff0b0"), 3.15, 2.25, 0, true); add(lo, cil(0.24, 0.24, 0.25), lat, 3.0, 2.25, 0).rotation.z = Math.PI / 2;
    add(lo, cil(0.28, 0.2, 0.9), pr, 2.3, 2.7, 0); add(lo, cil(0.34, 0.28, 0.15), lat, 2.3, 3.15, 0); add(lo, new THREE.SphereGeometry(0.34, 18, 12), lat, 0.9, 2.35, 0); add(lo, box(1.9, 1.3, 1.9), verm, -2.1, 1.0, 0); add(lo, box(0.15, 1.1, 1.9), verm, -1.25, 2.2, 0); for (const z of [-0.88, 0.88]) add(lo, box(0.14, 1.1, 0.14), verm, -2.95, 2.2, z); add(lo, box(2.3, 0.16, 2.2), pr, -2.1, 2.8, 0); add(lo, box(6.3, 0.25, 1.9), verm, 0, 0.45, 0); const qm = add(lo, new THREE.ConeGeometry(0.95, 0.9, 4), verm, 3.5, 0.1, 0); qm.rotation.set(0, 0, -Math.PI / 2);
    for (const x of [2.1, 0.5, -1.1]) { const w = new THREE.Group(); add(w, new THREE.TorusGeometry(0.55, 0.09, 10, 28), pr); for (let i = 0; i < 4; i++) { const b = add(w, box(0.07, 1.05, 0.06), verm); b.rotation.z = i * Math.PI / 4; } w.position.set(x, 0.0, 0.98); lo.add(w); this.rodas.push(w); } add(lo, box(3.4, 0.1, 0.07), lat, 0.5, -0.1, 1.1);
    lo.position.x = 0; this.trem.add(lo);
    for (let v = 0; v < 3; v++) { const g = new THREE.Group(), cor = ["#2f6a5a", "#35507a", "#2f6a5a"][v]; add(g, box(7.2, 1.15, 0.1), cor, 0, 0.75, 1); add(g, box(7.2, 0.55, 0.1), cor, 0, 2.45, 1); add(g, box(7.2, 0.1, 0.13), lat, 0, 1.33, 1.0); add(g, box(7.2, 2.5, 0.1), "#4a3a34", 0, 1.45, -1); for (let i = 0; i <= 5; i++) add(g, box(0.26, 0.9, 0.1), cor, -3.47 + i * 1.388, 1.75, 1); for (const s of [-1, 1]) add(g, box(0.1, 2.5, 2), cor, s * 3.6, 1.45, 0); const teto = add(g, cil(1.15, 1.15, 7.4, 24), "#4a4e58", 0, 2.45, 0); teto.rotation.z = Math.PI / 2; teto.scale.x = 0.5; add(g, box(7, 0.25, 1.6), pr, 0, 0.1, 0);
      for (const x of [-2.5, -1.7, 1.7, 2.5]) { const w = add(g, cil(0.34, 0.34, 0.14, 20), pr, x, -0.2, 0.95); w.rotation.x = Math.PI / 2; }
      for (let i = 0; i < 5; i++) { const ch = new Char(crianca(v * 5 + i + 2)); ch.root.scale.setScalar(0.8); ch.root.position.set(-2.78 + i * 1.388, 0.52, 0.55); g.add(ch.root); this.janela.push(ch); }
      g.position.x = -7.0 - v * 7.6; this.trem.add(g); }
    this.trem.position.z = -3.1; T.add(this.trem, this.fum);
    for (let i = 0; i < 16; i++) { const ch = new Char(crianca(i)); plaquinha(ch, 101 + i * 37); ch.hold.add(maleta(i)); const fr = i < 9; ch.root.position.set(fr ? -3.2 + i * 0.85 : -2.9 + (i - 9) * 0.95, 0, fr ? 0.3 - (i % 2) * 0.25 : -0.75); T.add(ch.root); this.fila.push(ch); }
    this.malaSo = suitcase("#a87848"); this.malaSo.scale.setScalar(1.25); this.malaSo.position.set(0.25, 0.45, 0.0); this.malaSo.rotation.y = 0.25; T.add(this.malaSo);
    const u = this.urso, um = "#b07a48"; add(u, new THREE.SphereGeometry(0.15, 18, 14), um, 0, 0.15, 0); add(u, new THREE.SphereGeometry(0.12, 18, 14), um, 0, 0.37, 0.02); for (const s of [-1, 1]) { add(u, new THREE.SphereGeometry(0.05, 12, 10), um, s * 0.09, 0.47, 0); add(u, new THREE.SphereGeometry(0.06, 12, 10), um, s * 0.1, 0.06, 0.14); add(u, new THREE.SphereGeometry(0.05, 12, 10), um, s * 0.15, 0.2, 0.06); add(u, new THREE.SphereGeometry(0.017, 8, 8), luz("#1a1216"), s * 0.045, 0.4, 0.13, true); } add(u, new THREE.SphereGeometry(0.045, 10, 8), "#e0b888", 0, 0.34, 0.12); u.position.set(-0.3, 0, 0.1); u.rotation.y = 0.2; u.scale.setScalar(1.15); T.add(u);

    // ============ ESCRITÓRIO / CASA ============
    const O = this.L[ESC];
    add(O, box(9, 0.1, 9), tmap(tabuas("#a8764a", "rgba(60,30,20,.4)")), 0, -0.05, 1); add(O, box(9, 5, 0.2), "#7a9a92", 0, 2.5, -2.6); add(O, box(9, 1.0, 0.1), "#6a4430", 0, 0.5, -2.47);
    add(O, box(2.0, 0.1, 1.0), "#7a4a2c", 0, 0.7, 0); for (const s of [-1, 1]) add(O, box(0.4, 0.66, 0.9), "#6a3e26", s * 0.75, 0.33, 0);
    add(O, box(2.0, 0.5, 0.06), "#6a3e26", 0, 0.42, 0.42);
    const lamp = new THREE.Group(); add(lamp, cil(0.1, 0.12, 0.04), "#d8ac4c", 0, 0.77, 0); add(lamp, cil(0.02, 0.02, 0.4), "#d8ac4c", 0, 0.97, 0); add(lamp, cil(0.1, 0.19, 0.17), "#2f8a5a", 0, 1.2, 0); lamp.position.set(-0.78, 0, -0.18); O.add(lamp);
    const B = this.bolsaG; add(B, box(3.3, 1.7, 0.1), "#4a2e20", 0, 2.6, -2.4); add(B, new THREE.PlaneGeometry(3.1, 1.5), new THREE.MeshBasicMaterial({ map: canvasTex(930, 450, (g) => { g.fillStyle = "#1f3a34"; g.fillRect(0, 0, 930, 450); g.strokeStyle = "rgba(255,255,255,.14)"; g.lineWidth = 3; for (let i = 0; i < 930; i += 93) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 450); g.stroke(); } for (let i = 0; i < 450; i += 90) { g.beginPath(); g.moveTo(0, i); g.lineTo(930, i); g.stroke(); } g.strokeStyle = "#ffd27a"; g.lineWidth = 15; g.lineJoin = "round"; g.beginPath(); [330, 290, 320, 220, 260, 170, 210, 120, 160, 70].forEach((y, i) => (i ? g.lineTo(40 + i * 94, y) : g.moveTo(40, y))); g.stroke(); }) }), 0, 2.6, -2.34, true); O.add(B);
    const H = this.casaG; add(H, box(2.5, 2.9, 0.4), "#5a3826", 1.5, 1.45, -2.25); for (let r = 0; r < 4; r++) { add(H, box(2.3, 0.56, 0.05), "#3a2418", 1.5, 0.45 + r * 0.68, -2.06); for (let i = 0; i < 11; i++) add(H, box(0.14, 0.36 + ((i * 7 + r) % 4) * 0.04, 0.2), ["#a83a3a", "#3a5a8a", "#c8963c", "#4a7a5a", "#7a5a8a"][(i * 3 + r) % 5], 0.52 + i * 0.196, 0.4 + r * 0.68, -1.98); }
    add(H, box(1.4, 1.7, 0.1), "#f4ece0", -1.3, 2.3, -2.46); add(H, new THREE.PlaneGeometry(1.2, 1.5), luz("#e8a860"), -1.3, 2.3, -2.4, true); add(H, box(0.07, 1.5, 0.05), "#f4ece0", -1.3, 2.3, -2.38); add(H, box(1.2, 0.07, 0.05), "#f4ece0", -1.3, 2.3, -2.38); O.add(H);
    this.jovem = new Char({ shirt: "#3a4a6a", skin: "#f8d2b0", hair: "#4a2e1e", hat: "hair", glasses: true, collar: true, tie: "#a83a3a" }); this.idosoCasa = new Char({ ...winL, shirt: "#7a5a48" });
    this.jovem.root.position.set(0, 0, -0.75); this.idosoCasa.root.position.set(0, 0, -0.75); O.add(this.jovem.root, this.idosoCasa.root, this.albMesa.g);
    for (let i = 0; i < 16; i++) { const p = add(O, new THREE.PlaneGeometry(0.26, 0.34), new THREE.MeshToonMaterial({ color: "#fbf6ea", gradientMap: GRADMAP, side: THREE.DoubleSide })); this.papeis.push(p); }
    this.doc = add(O, new THREE.PlaneGeometry(0.5, 0.68).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: canvasTex(500, 680, (g) => { g.fillStyle = "#f4ead0"; g.fillRect(0, 0, 500, 680); g.strokeStyle = "#8a6a4a"; g.lineWidth = 8; g.strokeRect(18, 18, 464, 644); carinha(g, 50, 60, 170, 1); g.fillStyle = "rgba(60,40,40,.6)"; for (let i = 0; i < 5; i++) g.fillRect(250, 80 + i * 36, 190 - (i % 2) * 50, 10); for (let i = 0; i < 9; i++) g.fillRect(50, 320 + i * 34, 390 - (i % 3) * 70, 9); }) }), 0, 0.757, 0.02, true);
    this.marca = add(O, new THREE.PlaneGeometry(0.27, 0.27).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ transparent: true, map: canvasTex(256, 256, (g) => { g.strokeStyle = g.fillStyle = "#c8322e"; g.lineWidth = 16; g.beginPath(); g.arc(128, 128, 108, 0, 7); g.stroke(); g.lineWidth = 6; g.beginPath(); g.arc(128, 128, 88, 0, 7); g.stroke(); g.lineWidth = 26; g.lineCap = "round"; g.lineJoin = "round"; g.beginPath(); g.moveTo(82, 132); g.lineTo(116, 166); g.lineTo(178, 94); g.stroke(); }) }), 0.07, 0.762, 0.16, true); this.marca.rotation.y = 0.25;
    add(this.carimbo, cil(0.13, 0.13, 0.06), "#4a2e20", 0, 0.03, 0); add(this.carimbo, cil(0.035, 0.05, 0.16), "#a8643a", 0, 0.14, 0); add(this.carimbo, new THREE.SphereGeometry(0.065, 16, 12), "#a8643a", 0, 0.25, 0); O.add(this.carimbo);

    // ============ SÓTÃO ============
    const A = this.L[SOT];
    add(A, box(8, 0.1, 9), tmap(tabuas("#7a5238", "rgba(40,20,16,.5)")), 0, -0.05, 0.5); add(A, box(8, 5, 0.2), "#6a4a3a", 0, 2.5, -2.6);
    for (const s of [-1, 1]) { const te = add(A, box(0.15, 5.4, 9), "#5a3c30", s * 2.0, 2.3, 0.5); te.castShadow = false; te.rotation.z = s * 0.62; for (let z = -2; z < 2; z += 1.1) { const v = add(A, box(0.18, 5.2, 0.18), "#8a5c3e", s * 1.86, 2.3, z); v.castShadow = false; v.rotation.z = s * 0.62; } } add(A, box(0.25, 0.25, 9), "#8a5c3e", 0, 4.05, 0.5).castShadow = false;
    add(A, new THREE.CircleGeometry(0.55, 32), luz("#ffe6b0"), 0, 2.75, -2.48, true); add(A, new THREE.TorusGeometry(0.57, 0.07, 10, 36), "#4a2e22", 0, 2.75, -2.45); add(A, box(0.05, 1.1, 0.05), "#4a2e22", 0, 2.75, -2.44); add(A, box(1.1, 0.05, 0.05), "#4a2e22", 0, 2.75, -2.44);
    const cone = add(A, new THREE.PlaneGeometry(1.5, 3.9), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, map: canvasTex(64, 256, (g) => { const d = g.createLinearGradient(0, 0, 0, 256); d.addColorStop(0, "rgba(255,210,130,.2)"); d.addColorStop(1, "rgba(255,210,130,0)"); g.fillStyle = d; g.beginPath(); g.moveTo(20, 0); g.lineTo(44, 0); g.lineTo(64, 256); g.lineTo(0, 256); g.fill(); }) }), 0, 1.5, -1.1, true); cone.rotation.x = -0.6; cone.castShadow = false;
    const bau = new THREE.Group(); add(bau, box(1.15, 0.5, 0.65), "#8a5a33", 0, 0.25, 0); for (const s of [-1, 0, 1]) add(bau, box(0.08, 0.52, 0.68), "#d8ac4c", s * 0.45, 0.25, 0); this.tampa.position.set(0, 0.5, -0.32); add(this.tampa, box(1.17, 0.14, 0.67), "#9a683c", 0, 0.07, 0.33); bau.add(this.tampa); bau.position.set(0, 0, 0.62); A.add(bau);
    for (const [x, y, z, s] of [[-1.15, 0.25, -1.2, 0.5], [-1.25, 0.68, -1.25, 0.36], [1.2, 0.3, -1.3, 0.6], [1.15, 0.22, 0.1, 0.44], [-1.2, 0.2, 0.3, 0.4]]) add(A, box(s, s, s), ["#b8905c", "#a87e50"][Math.round(s * 10) % 2], x, y, z).rotation.y = x * 0.3;
    this.esposa = new Char({ shirt: "#5a8a6a", skin: "#ffe0bf", hair: "#cfc6c0", hat: "bun", lips: true, old: true, skirt: true, scale: 0.95 }); A.add(this.esposa.root, this.albSot.g);
    this.brilho = add(A, new THREE.PlaneGeometry(1.5, 1.5), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, map: canvasTex(128, 128, (g) => { const d = g.createRadialGradient(64, 64, 4, 64, 64, 64); d.addColorStop(0, "rgba(255,210,130,.34)"); d.addColorStop(1, "rgba(255,200,100,0)"); g.fillStyle = d; g.fillRect(0, 0, 128, 128); }) }), 0, 1.05, 0.2, true); this.brilho.castShadow = false;
    const pg = new THREE.BufferGeometry(), pp: number[] = []; for (let i = 0; i < 90; i++) pp.push(((i * 73) % 100) / 28 - 1.8, ((i * 37) % 100) / 30 + 0.2, ((i * 53) % 100) / 30 - 1.6); pg.setAttribute("position", new THREE.Float32BufferAttribute(pp, 3)); this.poeira = new THREE.Points(pg, new THREE.PointsMaterial({ color: "#ffe6b0", size: 0.022, transparent: true, opacity: 0.8 })); this.poeira.layers.set(NOINK); A.add(this.poeira);

    // ============ CASA DA FAMÍLIA ============
    const C = this.L[CASA];
    add(C, new THREE.PlaneGeometry(120, 120).rotateX(-Math.PI / 2), "#7ab85a", 0, 0, 0); add(C, box(1.5, 0.04, 9), "#d8c8a8", 0.5, 0.02, 3); add(C, box(7, 4, 3), "#c8785a", 0.5, 2, -3.2);
    for (let r = 0; r < 9; r++) for (let i = 0; i < 9; i++) if ((r * 5 + i * 3) % 4 === 0) add(C, box(0.42, 0.16, 0.03), "#b0644a", -2.6 + i * 0.75 + (r % 2) * 0.3, 0.4 + r * 0.4, -1.69, true);
    const tel = add(C, cil(0.1, 3.4, 2.2, 4), "#5a4450", 0.5, 5.1, -3.2); tel.rotation.y = Math.PI / 4; tel.scale.set(1.6, 1, 0.9); add(C, box(1.15, 2.2, 0.12), "#f4ece0", 0.5, 1.1, -1.7); add(C, box(0.95, 2.05, 0.1), "#2f6a8a", 0.5, 1.02, -1.64); add(C, new THREE.SphereGeometry(0.05, 10, 8), "#ffd27a", 0.85, 1.0, -1.56);
    for (const x of [-1.3, 2.3]) { add(C, box(1.15, 1.3, 0.1), "#f4ece0", x, 2.0, -1.7); add(C, new THREE.PlaneGeometry(0.95, 1.1), luz("#ffe6a8"), x, 2.0, -1.64, true); add(C, box(0.06, 1.1, 0.04), "#f4ece0", x, 2.0, -1.62); } for (let i = 0; i < 9; i++) if (i < 3 || i > 4) { add(C, new THREE.SphereGeometry(0.42, 14, 10), "#4a8a45", -2.9 + i * 0.95, 0.3, -1.2); add(C, new THREE.SphereGeometry(0.07, 10, 8), ["#ff8a9a", "#ffd27a"][i % 2], -2.8 + i * 0.95, 0.5, -0.82); }
    this.pai = new Char({ shirt: "#5a6a4a", skin: "#f8d2b0", hair: "#5a3a26", hat: "hair", mustache: true, collar: true }); this.mae = new Char({ shirt: "#e0a040", skin: "#ffe0bf", hair: "#8a4a2a", hat: "bun", lips: true, skirt: true }); this.filho = new Char({ ...crianca(0), scale: 0.66 }); plaquinha(this.filho, 86); C.add(this.pai.root, this.mae.root, this.filho.root);
    for (const key of Object.keys(CLIMA)) void key;
  }
  numero(txt: string, cor: string) {
    const kk = txt + cor; return (this.texN[kk] ??= new THREE.MeshBasicMaterial({ map: canvasTex(636, 294, (g) => { g.fillStyle = "#14161c"; g.fillRect(0, 0, 636, 294); const cs = txt.split(""); cs.forEach((ch, i) => { const x = 318 + (i - (cs.length - 1) / 2) * 190; g.fillStyle = "#272b36"; g.beginPath(); g.roundRect(x - 88, 20, 176, 254, 16); g.fill(); g.fillStyle = cor; g.font = "900 220px Arial, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(ch, x, 156); g.fillStyle = "rgba(0,0,0,.5)"; g.fillRect(x - 88, 144, 176, 5); }); }) }));
  }

  update(f: number, cam: THREE.PerspectiveCamera, scene: THREE.Scene): THREE.Vector3 {
    const t = f / FPS, s = cenaEm(f), id = s.id, ox = s.ox;
    // câmera
    let i = 0; while (i < s.k.length - 2 && t >= s.k[i + 1].t) i++; const a = s.k[i], b = s.k[i + 1], ul = clamp01((t - a.t) / (b.t - a.t)), w = 0.45 * ul + 0.55 * sm(ul);
    const m3 = (p: number[], q: number[]) => V(ox + lerp(p[0], q[0], w), lerp(p[1], q[1], w), lerp(p[2], q[2], w)); const pos = m3(a.p, b.p), look = m3(a.l, b.l);
    for (const kt of [S(5, 4), S(7, 0) + 1.25, S(9, 1), S(15, 1), S(3, 1)]) { const d = t - kt; if (d >= 0 && d < 0.23) pos.y += (1 - d / 0.23) * 0.03 * (Math.round(d * FPS) % 2 ? 1 : -1); }
    cam.position.copy(pos); cam.up.set(0, 1, 0); cam.lookAt(look); cam.rotateZ(lerp(a.r ?? 0, b.r ?? 0, w)); cam.fov = lerp(a.fov, b.fov, w); cam.near = 0.15; cam.far = 1500; cam.updateProjectionMatrix(); cam.updateMatrixWorld(); cam.layers.enable(NOINK);
    for (const q of [0, EST, ESC, SOT, CASA]) this.L[q].visible = q === ox;
    // luz (com transição no escurecer da fila, no envelhecer e no fim que volta ao começo)
    let C1 = CLIMA[s.clima], C2 = C1, m = 0;
    if (id === "fila") { C2 = CLIMA.guerra; m = sm((t - S(2, 12)) / 0.9) * 0.85; }
    if (id === "album") { C2 = CLIMA.noite; m = sm((t - S(12) + 0.1) / 0.8); }
    if (id === "final") { C2 = CLIMA.palcoEscuro; m = sm((t - (fimT - 0.85)) / 0.7); }
    const mc = (p: string, q: string) => new THREE.Color(p).lerp(new THREE.Color(q), m), mn = (p: number, q: number) => lerp(p, q, m);
    this.skyMat.uniforms.top.value.copy(mc(C1.top, C2.top)); this.skyMat.uniforms.hor.value.copy(mc(C1.hor, C2.hor)); this.sky.position.copy(pos);
    this.hemi.color.copy(mc(C1.hc, C2.hc)); this.hemi.groundColor.copy(mc(C1.hg, C2.hg)); this.hemi.intensity = mn(C1.hi, C2.hi); this.sun.color.copy(mc(C1.sc, C2.sc)); this.sun.intensity = mn(C1.si, C2.si);
    this.sun.position.copy(look).addScaledVector(V(...C1.dir).normalize(), 40); this.sun.target.position.copy(look); const sc = this.sun.shadow.camera, Rr = 9; sc.left = sc.bottom = -Rr; sc.right = sc.top = Rr; sc.near = 5; sc.far = 80; sc.updateProjectionMatrix();
    this.spot.intensity = mn(C1.spot ?? 0, C2.spot ?? 0) * 3.4; this.spot.position.set(-0.5, 6.5, 4.5); this.spot.target.position.set(-0.02, 1.0, 0);
    this.fog.color.copy(mc(C1.hor, C2.hor)); this.fog.near = C1.fog?.[0] ?? 30; this.fog.far = C1.fog?.[1] ?? 200; scene.fog = this.fog; scene.background = null;

    const blink = (n: number) => { const q = (f + n * 37) % 71; return q === 0 || q === 3 ? 0.5 : q === 1 || q === 2 ? 1 : 0; };
    const gest = (t0: number, d = 0.32) => (t < t0 - 0.14 ? 0 : t < t0 ? -0.18 * sm((t - (t0 - 0.14)) / 0.14) : back((t - t0) / d));
    const fala = Math.abs(Math.sin(t * 17));

    if (ox === 0) {
      const costas = s.clima === "palcoCostas", seg = ["volta", "pergunta", "depe", "dezenas", "criancas"].includes(id), wi = seg ? this.win2 : this.win; this.win.root.visible = !seg && id !== "leitura"; this.win2.root.visible = seg && id !== "pergunta";
      const escuro = id.startsWith("gancho") || (id === "final" && t > fimT - 0.42);
      this.sombra.root.visible = escuro; this.vera.root.visible = !escuro && id !== "leitura" && id !== "pergunta"; for (const ch of this.cadeiras) ch.visible = !costas;
      this.interroga.visible = escuro; const ps = id === "final" ? eo((t - fimT + 0.42) / 0.3) : 1; this.interroga.scale.setScalar(ps * (1 + 0.07 * Math.sin(t * 5))); this.interroga.position.set(0.86, 1.98 + Math.sin(t * 2.6) * 0.03, 0.15); this.interroga.quaternion.copy(cam.quaternion);
      // Winton e Vera
      let wp: Parameters<Char["pose"]>[0] = { t, sit: 1, blink: blink(1), fwdL: 0.55, fwdR: 0.55, elbowL: 0.75, elbowR: 0.75, armL: 0.02, armR: 0.02 }, vp: typeof wp = { ...wp, t: t + 1, blink: blink(5) }; let wy = 0, vy = 0; this.lenco.visible = false;
      if (escuro || id.startsWith("gancho")) { const o = Math.sin((t - 0.4) * 1.5); wp = { ...wp, face: id === "gancho2" ? "grin" : "smile", turn: id === "gancho2" ? -0.15 : -0.12 * o, tilt: 0.05 * o }; vp = { ...vp, turn: id === "gancho" ? -0.55 * sm((t - 1.5) / 0.7) : -0.5, nod: 0.05 }; }
      if (id === "vera") { const g = gest(S(14, 7), 0.25); vp = { ...vp, face: "shock", lean: 0.08 * g, hop: 0 }; wp = { ...wp, face: "neutral" }; }
      if (id === "lado") { const g = sm((t - S(15, 9) + 0.15) / 0.45), ab = sm((t - Z[15] + 0.1) / 0.5); wp = { ...wp, face: g > 0.5 ? "shock" : "neutral", turn: 0.75 * g, fwdR: 0.55 + ab * 0.75, elbowR: 0.75 - ab * 0.5, armR: ab * 0.7 }; vp = { ...vp, face: ab > 0.3 ? "tear" : "shock", turn: -0.75 * g, fwdL: 0.55 + ab * 0.75, elbowL: 0.75 - ab * 0.5, armL: ab * 0.7 }; wy = ab * 0.35; vy = -ab * 0.35; }
      if (id === "olhos") { const g = gest(S(16, 1), 0.35) * (1 - sm((t - S(17, 1)) / 0.4)), esf = Math.sin(t * 11) * 0.06 * clamp01(g); this.lenco.visible = true; wp = { ...wp, face: "tear", fwdR: 0.55 + 1.75 * g, elbowR: 0.75 - 0.5 * g, armR: -0.28 * g + esf, nod: 0.16 * clamp01(g), turn: 0.1 }; vp = { ...vp, face: "tear", turn: -0.5 }; }
      if (id === "volta") { wp = { ...wp }; vp = { ...vp }; }
      if (id === "depe") { const g = sm((t - S(21, 1) + 0.1) / 0.45); wp = { ...wp, face: g > 0.4 ? "shock" : "neutral", turn: -0.65 * g }; wy = -0.35 * g; vp = { ...vp, face: "smile", turn: 0.2 }; }
      if (id === "dezenas" || id === "criancas") { wy = -2.3; wp = { ...wp, face: "shock", turn: -0.5 }; vp = { ...vp, sit: id === "criancas" ? 0 : 1 - sm((t - S(22) - 0.2) / 0.5), fwdL: 0.1, fwdR: 0.1, elbowL: 0.3, elbowR: 0.3, face: "smile" }; }
      if (id === "final" && !escuro) { const g = sm((t - S(25)) / 0.6); wp = { ...wp, face: t > S(25, 4) ? "smile" : "tear", turn: 0.55 * (1 - sm((t - fimT + 1.0) / 0.5)), fwdR: 1.0, elbowR: 0.35, armR: 0.5 * g }; vp = { ...vp, face: "smile", turn: -0.55, fwdL: 1.0, elbowL: 0.35, armL: 0.5 * g }; }
      wi.root.position.set(0, 0.24, 0); wi.root.rotation.y = wy; wi.pose(wp); for (const v of [this.vera, this.sombra]) { v.root.position.set(0.85, 0.24, vp.sit ? 0 : 0.3); v.root.rotation.y = vy; v.pose(vp); }
      // plateia
      const ini = (p: { r: number }, n: number) => (p.r === 1 ? S(20, 2) + 0.25 + (n % 4) * 0.12 : S(22) - 0.05 + p.r * 0.16 + ((n * 7) % 5) * 0.09), virou = S(23, 1) - 0.05, volta = S(24) - 0.02, kid = id === "criancas" && t >= virou && t < volta;
      for (let n = 0; n < this.plateia.length; n++) {
        const p = this.plateia[n], p0 = ini(p, n); let sit = 1; if (["dezenas", "criancas"].includes(id) || id === "depe") sit = 1 - sm((t - p0) / 0.5); if (id === "criancas") sit = 0;
        const vis = !(costas && p.r > 0) && !(id === "pergunta" || id === "leitura"); p.v.root.visible = vis && !kid; p.k.root.visible = vis && kid; if (!vis) continue; p.v.root.position.z = p.z + 0.3 * (1 - sit); p.k.root.position.z = p.z + 0.42;
        const pop = id === "criancas" ? Math.max(0, 1 - Math.abs(t - (kid || t < virou ? virou : volta) - 0.06) / 0.16) : 0;
        if (kid) { const u2 = (t - virou) / 0.25; p.k.pose({ t: t + n, face: n % 3 ? "smile" : "grin", blink: blink(n), hop: Math.max(0, Math.sin(clamp01(u2) * Math.PI)) * 0.14, armL: n % 3 === 0 ? 2.5 + Math.sin(t * 9 + n) * 0.25 : 0.2, squash: pop * 0.2 }); }
        else p.v.pose({ t: t + n, sit, blink: blink(n + 3), face: id === "criancas" ? (n % 4 === 0 ? "tear" : "smile") : n % 3 ? "smile" : "neutral", fwdL: lerp(0.05, 0.55, sit), fwdR: lerp(0.05, 0.55, sit), elbowL: lerp(0.25, 0.75, sit), elbowR: lerp(0.25, 0.75, sit), armL: 0.1, armR: 0.1, turn: 0.12 * Math.sin(n * 2.3 + t * 0.5), squash: pop * 0.2, hop: pop * 0.08, nod: 0.05 });
      }
      this.brilhos.forEach((b2, n) => { const d = t - (t < volta ? virou : volta), on = id === "criancas" && d > -0.05 && d < 0.7; b2.visible = on; if (!on) return; const p = this.plateia[(n * 5) % this.plateia.length], q = clamp01((d + 0.05) / 0.75); b2.position.set(p.x + Math.sin(n * 9) * 0.35 * (0.4 + q), p.y + 0.9 + ((n * 7) % 10) / 12 + q * 0.5, p.z + 0.45); b2.scale.setScalar(Math.sin(q * Math.PI) * 1.3); b2.rotation.set(t * 5 + n, t * 4, 0); });
      // apresentadora
      const lendo = id === "leitura", per = id === "pergunta"; this.apres.root.position.set(0, 0, 5.5); this.apres.root.rotation.y = Math.PI; const ab = lendo ? 1 : 0; const gp = per ? gest(S(19, 1)) : 0;
      this.apres.pose({ t, face: lendo ? (t < S(14, 2) ? "neutral" : "talk") : per ? "talk" : "smile", mouth: lendo || per ? fala : 0, blink: blink(8), nod: lendo ? 0.16 : 0, fwdL: ab ? 0.75 : 0.3 + gp * 0.9, fwdR: ab ? 0.75 : 0.3 + gp * 0.9, elbowL: ab ? 0.95 : 0.9 - gp * 0.4, elbowR: ab ? 0.95 : 0.9 - gp * 0.4, armL: ab ? 0.02 : 0.15 + gp * 0.55, armR: ab ? 0.02 : 0.15 + gp * 0.55 });
      this.albTV.g.visible = lendo; this.albTV.g.position.set(0, 1.04, 5.0); this.albTV.g.scale.setScalar(0.85); this.albTV.g.rotation.set(-0.95, Math.PI, 0); this.albTV.abre(1);
    } else if (ox === EST) {
      const filaOn = ["fila", "guerra"].includes(id), anda = id === "trem" ? -1.7 + (t - S(5)) * 3.0 : id === "oito" ? 9 + (t - S(6)) * 4.2 : id === "placa" ? 14 + (t - S(7)) * 4.5 : 7.9; this.trem.visible = id !== "fila"; this.trem.position.x = anda;
      for (const r of this.rodas) r.rotation.z = -anda / 0.55; this.trem.position.y = id === "nono" || filaOn || id === "vazio" ? 0 : Math.sin(t * 22) * 0.012;
      this.postes.visible = !["trem", "nono"].includes(id); this.fum.visible = ["trem", "oito", "placa", "nono"].includes(id); this.fum.children.forEach((o, n) => { const q = ((t * 0.9 + n / 16) % 1), mv = id === "nono" ? 0.3 : 1; o.position.set(anda + 2.3 - q * 4 * mv, 3.3 + q * 2.4, -3.1 + Math.sin(n * 5) * 0.5 * q); o.scale.setScalar(0.18 + q * 0.75); ((o as THREE.Mesh).material as THREE.MeshToonMaterial).opacity = 0.92 * (1 - q * q); });
      this.janela.forEach((ch, n) => { ch.root.visible = id !== "vazio" && id !== "fila"; const ac = id === "oito" || id === "placa"; ch.pose({ t: t + n, face: id === "nono" ? (n % 3 ? "smile" : "neutral") : id === "guerra" ? "shock" : n % 2 ? "smile" : "grin", blink: blink(n), armR: ac && n % 2 ? 2.3 + Math.sin(t * 9 + n) * 0.35 : 0.2, armL: ac && !(n % 2) ? 2.3 + Math.sin(t * 8 + n) * 0.35 : 0.2, turn: Math.sin(n * 3) * 0.2 }); });
      const medo = id === "guerra" ? 1 : sm((t - S(2, 12)) / 0.4);
      this.fila.forEach((ch, n) => { ch.root.visible = filaOn; if (!filaOn) return; ch.root.rotation.y = 0.1 * Math.sin(n * 2); ch.pose({ t: t + n, face: id === "guerra" ? (n % 3 ? "shock" : "sad") : medo > 0.5 ? "sad" : n % 3 ? "neutral" : "sad", blink: blink(n * 3), nod: medo > 0.3 ? -0.18 * medo : 0.04, turn: medo * 0.35 * Math.sin(n * 2.1), squash: 0.05 * medo, armL: 0.15 }); });
      const sol = id === "vazio"; this.malaSo.visible = this.urso.visible = sol; this.placaG.visible = ["placa", "oito"].includes(id);
      const u2 = eo((t - S(7)) / 1.25), num = id === "placa" ? Math.round(669 * u2) : 0; this.placa.material = this.numero(String(num).padStart(3, "0"), num === 669 ? "#ffd24a" : "#f4f0e6"); this.placaG.scale.setScalar(1 + (num === 669 ? 0.12 * Math.max(0, 1 - (t - S(7) - 1.25) / 0.3) : 0));
      (this.sinal.material as THREE.MeshBasicMaterial).color.set(id === "guerra" ? (Math.sin(t * 14) > -0.3 ? "#ff3020" : "#701410") : id === "vazio" ? "#e03020" : "#6ae07a");
    } else if (ox === ESC) {
      const casa = id === "album"; this.bolsaG.visible = !casa; this.casaG.visible = casa; const velhoOn = casa && t >= S(12) + 0.05; this.jovem.root.visible = id !== "carimbo" && !velhoOn; this.idosoCasa.root.visible = velhoOn;
      const jg = gest(S(4, 2), 0.25); this.papeis.forEach((p, n) => { p.visible = id === "bolsa"; const d = t - S(4, 2) - (n % 5) * 0.03, x0 = -0.45 + (n % 4) * 0.3, z0 = 0.05 + (n % 3) * 0.1; if (d < 0) { p.position.set(x0, 0.765 + n * 0.004, z0); p.rotation.set(-Math.PI / 2, 0, n * 0.5); } else { const vx = Math.sin(n * 4.7) * 1.3, vy = 2.6 + (n % 4) * 0.5; p.position.set(x0 + vx * d, Math.max(0.05, 0.8 + vy * d - 3.0 * d * d), z0 + 0.2 * d); p.rotation.set(d * 5 + n, d * 4, n); } });
      if (id === "bolsa") this.jovem.pose({ t, face: t < S(3, 1) ? "smile" : t < S(4) ? "neutral" : "proud", turn: t > S(3, 1) && t < S(4) - 0.1 ? Math.sin((t - S(3, 1)) * 9) * 0.3 : 0, blink: blink(1), fwdL: 0.7 + jg * 0.9, fwdR: 0.7 + jg * 0.9, elbowL: 0.8 - jg * 0.5, elbowR: 0.8 - jg * 0.5, armL: 0.1 + jg * 0.8, armR: 0.1 + jg * 0.8, hop: 0 });
      const ct = id === "carimbo", tc = S(5, 4) + 0.12; this.doc.visible = ct; this.carimbo.visible = ct; const d = t - tc; this.carimbo.position.set(0.07 + (d > 0.18 ? eo((d - 0.18) / 0.35) * 0.3 : 0), 0.765 + (d < 0 ? Math.min(0.75, (-d / 0.2) ** 1.5 * 0.5) : d > 0.14 ? eo((d - 0.14) / 0.3) * 0.5 : 0), 0.16); this.carimbo.rotation.z = d > 0.2 ? -0.4 * eo((d - 0.2) / 0.3) : 0; this.marca.visible = ct && d >= 0;
      this.albMesa.g.visible = casa; this.albMesa.g.position.set(0, 0.755, 0.08); const fecha = sm((t - S(11, 4)) / 0.55); this.albMesa.abre(1 - fecha);
      if (casa) { const h = sm((t - S(11, 4) + 0.3) / 0.5), desc = sm((t - S(12) + 0.2) / 0.5); const ps = { t, blink: blink(2), fwdL: 0.75 + 0.15 * h, fwdR: 0.75 + 0.15 * h, elbowL: 0.55, elbowR: 0.55, armL: 0.02, armR: 0.02, nod: 0.3 - 0.12 * desc, squash: velhoOn ? 0.1 * Math.max(0, 1 - (t - S(12)) / 0.3) : 0 }; this.jovem.pose({ ...ps, face: "sad" }); this.idosoCasa.pose({ ...ps, face: "neutral", lean: -0.08, turn: 0.35 * sm((t - S(12, 2)) / 0.5) }); }
    } else if (ox === SOT) {
      const ab = sm((t - S(13)) / 0.45), pg = eo((t - S(13, 4) + 0.1) / 0.45); this.tampa.rotation.x = -1.9 * ab; this.esposa.root.position.set(0, 0, 0.0); this.esposa.pose({ t, face: pg > 0.5 ? "shock" : "neutral", blink: blink(4), nod: 0.32 - 0.1 * pg, fwdL: 0.55 + 0.4 * pg, fwdR: 0.55 + 0.4 * pg, elbowL: 0.5 + 0.1 * pg, elbowR: 0.5 + 0.1 * pg, armL: 0.02 + 0.5 * pg, armR: 0.02 + 0.5 * pg, lean: -0.1 * (1 - pg) });
      this.albSot.g.position.set(0, lerp(0.35, 0.86, pg), lerp(0.6, 0.5, pg)); this.albSot.g.rotation.set(lerp(0, 0.75, pg), 0, 0); const la = sm((t - S(13, 4) - 0.1) / 0.4); this.albSot.abre(la); this.brilho.visible = pg > 0.05; this.brilho.position.set(0, 1.2, -0.35); this.brilho.scale.setScalar(0.4 + 0.9 * la); this.poeira.position.y = Math.sin(t * 0.6) * 0.1; this.poeira.rotation.y = t * 0.03;
    } else {
      const u2 = clamp01((t - s.a) / 1.25), ch = sm((t - S(5, 7) - 0.15) / 0.35); this.pai.root.position.set(0.95, 0, -0.25); this.mae.root.position.set(0.25, 0, -0.35); this.pai.root.rotation.y = -0.45; this.mae.root.rotation.y = -0.3;
      const ar = gest(s.a + 0.2); this.pai.pose({ t, face: "cheer", fwdL: 0.9 * ar, fwdR: 0.9 * ar, armL: 0.75 * ar, armR: 0.75 * ar, hop: Math.abs(Math.sin(t * 7)) * 0.03 }); this.mae.pose({ t: t + 1, face: "cheer", fwdL: 1.1 * ar, fwdR: 1.1 * ar, armL: 0.5 * ar, armR: 0.5 * ar, lean: -0.15 * ch });
      const corre = u2 < 1; this.filho.root.position.set(lerp(-2.2, -0.2, u2), 0, lerp(2.0, 0.25, u2)); this.filho.root.rotation.y = corre ? 2.3 : 2.3 - 1.9 * sm((t - s.a - 1.25) / 0.4); this.filho.pose({ t, walk: corre ? t * 2.9 : undefined, stride: 1.2, face: "cheer", fwdL: corre ? 0.8 : 0, fwdR: corre ? 0.8 : 0, armL: corre ? 0.6 : 2.4, armR: corre ? 0.6 : 2.4, hop: corre ? 0 : Math.abs(Math.sin(t * 9)) * 0.1 });
    }
    return look;
  }
}
