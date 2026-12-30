// A Guerra dos Emus: cenas, bonecos e câmera. Os tempos vêm de tempos.json (palavras da narração).
import * as THREE from "three";
import { Char, Pose, toon, GRADMAP } from "../dumont3d/chars";
import { NOINK } from "../pisa/ink";
import { Emu, EmuPose, V, M, box, cyl, sph, flat, hash, canvasTex, gun, truck, crate, bale, gum, house, windmill, board, cannon, mosquito, wheat } from "./props";
import tempos from "./tempos.json";

export const FPS = 30;
type Line = { a: number; b: number; w: [number, string][] };
const LN = (tempos as unknown as { dur: number; lines: Line[] }).lines;
export const TOTAL = Math.round((tempos as { dur: number }).dur * FPS);
const norm = (s: string) => s.toLowerCase().normalize("NFD").replace(/[^a-z0-9]/g, "");
/** instante em que a palavra (começo dela) é dita na frase i; sem achar, usa a fração fr da frase */
const at = (i: number, word: string, fr: number, nth = 0) => {
  const hit = LN[i].w.filter(([, w]) => norm(w).startsWith(norm(word)))[nth];
  return hit ? hit[0] : LN[i].a + (LN[i].b - LN[i].a) * fr;
};
const c01 = (x: number) => Math.max(0, Math.min(1, x));
const sm = (x: number) => { const u = c01(x); return u * u * (3 - 2 * u); };
const lerp = (a: number, b: number, u: number) => a + (b - a) * u;
const back = (x: number) => { const u = c01(x); return 1 + 2.9 * (u - 1) ** 3 + 1.9 * (u - 1) ** 2; };
const gest = (t: number, t0: number, d = 0.32) => (t < t0 - 0.14 ? 0 : t < t0 ? -0.2 * sm((t - t0 + 0.14) / 0.14) : back((t - t0) / d));
const jump = (t: number, t0: number, d = 0.36, h = 0.2) => (t > t0 && t < t0 + d ? Math.sin(((t - t0) / d) * Math.PI) * h : 0);
const talk = (t: number) => Math.abs(Math.sin(t * 17));

type P3 = [number, number, number];
type Cam = { p: P3; l: P3; fov: number; roll?: number };
export type Shot = { id: string; a: number; light: "day" | "golden"; blur?: number; cam: (t: number, u: number) => Cam; f: P3 | ((t: number, u: number) => P3); act: (W: EmuWorld, t: number, T: number, u: number) => void };
const mix = (a: Cam, b: Cam, u: number): Cam => { const m = (x: P3, y: P3): P3 => [lerp(x[0], y[0], u), lerp(x[1], y[1], u), lerp(x[2], y[2], u)]; return { p: m(a.p, b.p), l: m(a.l, b.l), fov: lerp(a.fov, b.fov, u), roll: lerp(a.roll ?? 0, b.roll ?? 0, u) }; };
const dolly = (a: Cam, b: Cam) => (_: number, u: number) => mix(a, b, u * 0.75 + sm(u) * 0.25);
const L = (i: number) => LN[i].a - 0.12;

// ---- instantes-chave
const K = {
  perdeu: at(0, "perdeu", 0.8), apareceu: at(1, "apareceu", 0.7), vinte: at(1, "vinte", 0.82), corre: at(2, "corre", 0.42), come: at(2, "come", 0.68),
  governo2: at(3, "governo", 0.65, 1), exercito: at(3, "exercito", 0.85), soldados: at(4, "soldados", 0.16), metra: at(4, "metralhadoras", 0.27), balas: at(4, "balas", 0.46), galinhas: at(4, "galinhas", 0.58), oque: at(4, "que", 0.72),
  espalha: at(6, "espalhavam", 0.4), travou: at(7, "travou", 0.75), arma: at(8, "arma", 0.3), caminhao: at(8, "caminhao", 0.42), so: at(8, "so", 0.5), ninguem: at(8, "ninguem", 0.78),
  emus9: at(9, "emus", 0.62), comendo: at(9, "comendo", 0.9), depois: at(10, "depois", 0.2), final: at(10, "final", 0.4), dez: at(10, "dez", 0.7), mosq: at(11, "mosquito", 0.42), alvo: at(11, "alvo", 0.76),
  um: at(12, "um", 0.5), zero: at(12, "zero", 0.88),
};
const firing = (t: number, a: number, b: number) => t >= a && t < b && Math.floor((t - a) * 15) % 2 === 0;

const RAW: Shot[] = [
  { id: "duelo", a: 0, light: "day", blur: 7, f: [0, 1.4, 0], cam: dolly({ p: [3.6, 1.3, 8.6], l: [-0.55, 1.5, 0], fov: 45 }, { p: [2.8, 1.35, 7.6], l: [-0.5, 1.5, 0], fov: 43 }),
    act: (W, t) => {
      W.char(W.major, [-1.35, 0, 0.2], 1.45, { t, face: "talk", mouth: talk(t), fwdR: 1.45 + Math.sin(t * 9) * 0.1, elbowR: 0.05, armR: 0.1, lean: -0.12 });
      W.char(W.sold[0], [-2.5, 0, -0.9], 1.4, { t, face: "neutral", fwdL: 0.9, fwdR: 0.9, elbowL: 0.6, elbowR: 0.6 }); W.char(W.sold[1], [-2.9, 0, 0.9], 1.4, { t: t + 1, face: "neutral" });
      W.gunAt(0, [-1.95, 0, -0.95], Math.PI / 2);
      W.emu(0, [1.15, 0, 0], -1.4, { t, lid: 0.55, tilt: Math.sin(t * 1.5) * 0.22, stretch: 0.2 });
    } },
  { id: "perdeu", a: K.perdeu - 0.1, light: "day", blur: 11, f: [0.05, 1.9, 0], cam: dolly({ p: [0.35, 1.9, 3.9], l: [0, 2.0, 0.3], fov: 42 }, { p: [0.15, 2.0, 3.0], l: [0, 2.1, 0.3], fov: 40, roll: 0.05 }),
    act: (W, t, T) => { W.emu(0, [0, 0, 0], 0.12, { t, lid: 0.62, tilt: 0.25 * gest(T, K.perdeu), beak: 0.35 * Math.abs(Math.sin(t * 12)), hop: jump(T, K.perdeu, 0.3, 0.08) }); W.char(W.major, [-1.4, 0, -2.2], 0.5, { t, face: "shock", armL: 1.2, armR: 1.2 }); W.char(W.sold[0], [1.5, 0, -2.6], -0.4, { t, face: "shock" }); } },
  { id: "colheita", a: L(1), light: "golden", blur: 5, f: [0, 1.4, 0], cam: dolly({ p: [0.5, 1.7, 6.8], l: [0.1, 2.2, -4], fov: 50 }, { p: [0.3, 1.6, 5.2], l: [0, 1.95, -4], fov: 47 }),
    act: (W, t) => { W.char(W.farm[0], [-0.65, 0, 0], 0.25, { t, face: "proud", armL: 0.9, elbowL: 1.8, armR: 0.9, elbowR: 1.8 }); W.char(W.farm[1], [0.65, 0, 0.1], -0.2, { t: t + 2, face: "grin", tilt: 0.12, fwdR: 0.5 + Math.sin(t * 5) * 0.2, armR: 0.9 }); W.house.visible = true; } },
  { id: "invasao", a: K.apareceu - 0.1, light: "golden", blur: 3, f: [0, 1.4, -6], cam: dolly({ p: [0.2, 2.5, 6.4], l: [0, 1.7, -9], fov: 46 }, { p: [0.1, 1.9, 5.4], l: [0, 1.6, -8], fov: 48, roll: 0.03 }),
    act: (W, t) => { W.char(W.farm[0], [-0.62, 0, 0.9], Math.PI - 0.2, { t, lean: 0.12, armL: 1.3 * gest(t, 0.25), armR: 1.3 * gest(t, 0.25), hop: jump(t, 0.25) }); W.char(W.farm[1], [0.62, 0, 0.9], Math.PI + 0.25, { t, lean: 0.12, armL: 1.5 * gest(t, 0.35), armR: 1.5 * gest(t, 0.35), hop: jump(t, 0.35) });
      for (let i = 0; i < 20; i++) { const row = Math.floor(i / 5), x = ((i % 5) - 2) * 1.75 + (row % 2) * 0.8 + (hash(i, 2) - 0.5) * 0.5; W.emu(i, [x, 0, -14.5 - row * 3 + t * 3.8 - hash(i, 5)], 0, { t, run: t * 1.9 + hash(i), lid: 0.35, beak: hash(i, 7) > 0.5 ? 0.5 : 0 }); if (i < 10) W.dust([x, 0.15, -15.3 - row * 3 + t * 3.8], t, i, 0.5); } } },
  { id: "retrato", a: L(2), light: "day", blur: 9, f: [0, 1.6, 0], cam: dolly({ p: [-2.6, 1.5, 6.0], l: [0.05, 1.4, 0], fov: 43 }, { p: [-1.5, 1.75, 6.0], l: [0, 1.75, 0], fov: 43 }),
    act: (W, t, T) => { const tr = T - L(2); W.emu(1, [0, 0, 0], -0.55 + tr * 0.22, { t, lid: 0.35, tilt: Math.sin(t * 2) * 0.12, yaw: Math.sin(t * 1.3) * 0.5, stretch: 0.35 * gest(T, L(2) + 0.7) }); } },
  { id: "corre", a: K.corre - 0.12, light: "day", blur: 6, f: (t) => [-12 + t * 12, 1.3, 1], cam: (t, u) => ({ p: [-9.6 + t * 12 - u, 0.95, 5.9], l: [-12 + t * 12 + 0.2, 1.3, 1], fov: 45, roll: -0.04 }),
    act: (W, t) => { [[0, 0, 1], [1, -2.3, -0.7], [2, 2.0, -1.6]].forEach(([i, dx, z]) => { const x = -12 + t * 12 + dx; W.emu(i, [x, 0, z], Math.PI / 2, { t, run: t * 3.1 + i * 0.3, stride: 1.2, lid: 0.15, beak: i === 0 ? 0.4 : 0 }); W.dust([x - 0.6, 0.15, z], t, i, 1, -2); }); } },
  { id: "rodizio", a: K.come - 0.12, light: "day", blur: 8, f: [0, 0.9, -0.4], cam: dolly({ p: [1.3, 1.5, 4.6], l: [0, 0.95, -0.6], fov: 46 }, { p: [0.8, 1.6, 4.9], l: [0, 1.4, -0.6], fov: 46 }),
    act: (W, t) => { W.wheatVis(0.5, 3.5); for (let i = 0; i < 4; i++) W.emu(i, [(i - 1.5) * 1.25, 0, -1.1 + (i % 2) * 0.7], (1.5 - i) * 0.35, { t: t + i, eat: i === 1 ? sm(1.5 - Math.abs(((t * 1.1) % 2.4) - 1.2) * 2.2) : 0.92, lid: 0.7, beak: 0.3 }); W.chaff([0, 0.5, 0], t); } },
  { id: "desespero", a: L(3), light: "day", blur: 9, f: [0, 1.4, 0], cam: dolly({ p: [0.8, 1.5, 5.6], l: [0, 1.25, 0], fov: 45 }, { p: [0.4, 1.5, 4.6], l: [0, 1.3, 0], fov: 44 }),
    act: (W, t) => { W.char(W.farm[0], [-0.62, 0, 0], 0.2, { t, face: "shock", fwdL: 2.7, fwdR: 2.7, armL: 0.5, armR: 0.5, elbowL: 0.4 + talk(t * 0.6), elbowR: 0.4 + talk(t * 0.6 + 1), hop: Math.abs(Math.sin(t * 7)) * 0.08 }); W.char(W.farm[1], [0.62, 0, 0], -0.25, { t, face: "talk", mouth: talk(t), fwdL: 1.3, fwdR: 1.3, elbowL: 1.4 + Math.sin(t * 10) * 0.2, elbowR: 1.4, nod: 0.1 }); for (let i = 0; i < 4; i++) W.emu(i, [(i - 1.5) * 1.9, 0, -4.4 - (i % 2)], i, { t: t + i, eat: 0.95, lid: 0.6 }); } },
  { id: "marcha", a: K.governo2 - 0.35, light: "day", blur: 6, f: (t) => [0, 1.4, -4.4 + t * 1.3], cam: dolly({ p: [1.0, 0.7, 3.9], l: [0, 1.5, -3.5], fov: 47 }, { p: [0.8, 0.65, 3.7], l: [0, 1.45, -2.0], fov: 45 }),
    act: (W, t) => { const z = -4.4 + t * 1.3; const m = (x: number, dz: number, c: Char, f: Pose["face"], g = 0) => W.char(c, [x, 0, z + dz], 0, { t, walk: t * 1.75, stride: 1.25, face: f, fwdR: g, elbowR: g ? 1.9 : 0.4, armR: g ? 0.55 : 0.15 }); m(0, 0.9, W.major, "proud", 1.9); m(-0.95, -0.4, W.sold[0], "neutral"); m(0.95, -0.4, W.sold[1], "neutral"); W.flagAt([0, 0, -6]); } },
  { id: "tropa", a: L(4), light: "day", blur: 7, f: [0, 1.4, 0], cam: (t, u) => { const k = K.balas - L(4); return mix({ p: [-0.2, 1.55, 3.0], l: [-0.2, 1.5, 0], fov: 38 }, { p: [0.2, 1.6, 9.2], l: [0, 1.15, 0], fov: 43 }, sm((t - 0.55) / (k - 0.7)) * 0.92 + u * 0.08); },
    act: (W, t, T) => { W.char(W.major, [0, 0, 0.35], 0, { t, face: "proud", armL: 0.9, elbowL: 1.8, fwdR: 1.9, elbowR: 1.9, armR: 0.55 }); const s = gest(T, K.soldados, 0.3); if (T > K.soldados - 0.15) { W.char(W.sold[0], [-1.05, (1 - s) * -1.4, -0.15], 0.15, { t, face: "grin", squash: -0.1 * (1 - c01(s)) }); W.char(W.sold[1], [1.05, (1 - s) * -1.4, -0.15], -0.15, { t: t + 1, face: "neutral" }); }
      if (T > K.metra - 0.1) { const q = back((T - K.metra + 0.1) / 0.3); W.gunAt(0, [-0.95, (1 - q) * 1.6, 0.95], 0.3); W.gunAt(1, [0.95, (1 - q) * 1.6, 0.95], -0.3); }
      for (let i = 0; i < 6; i++) { const t0 = K.balas - 0.5 + i * 0.07; if (T > t0) { const q = 1 - (1 - c01((T - t0) / 0.2)) ** 2; W.crateAt(i, [[-1.35, 0, -1.3], [1.35, 0, -1.3], [-1.35, 0.55, -1.3], [1.35, 0.55, -1.3], [-1.35, 1.1, -1.3], [1.35, 1.1, -1.3]][i] as P3, (1 - q) * 3); } } } },
  { id: "galinhas", a: K.galinhas - 0.6, light: "day", blur: 9, f: [0, 1.9, 0], cam: dolly({ p: [0, 1.7, 7.0], l: [0, 1.6, 0], fov: 43 }, { p: [0, 1.85, 5.6], l: [0, 1.75, 0], fov: 42 }),
    act: (W, t, T) => { const k = gest(T, K.oque, 0.25); [-1, 0, 1].forEach((x, i) => W.emu(i, [x * 0.95, 0, i === 1 ? 0.3 : -0.3], -x * 0.25, { t: t + i * 0.1, lid: 0.35 + i * 0.1, tilt: (i === 1 ? -0.38 : 0.38) * k, stretch: 0.25 })); } },
  { id: "tudo", a: L(5), light: "day", blur: 10, f: [0, 1.4, 0], cam: dolly({ p: [0.3, 1.35, 5.2], l: [0, 1.25, 0], fov: 44, roll: -0.05 }, { p: [0.1, 1.45, 4.1], l: [0, 1.3, 0], fov: 43, roll: 0.05 }),
    act: (W, t) => { const g = gest(t, 0.15); W.char(W.major, [0, 0, 0.3], 0, { t, face: "shock", armL: 1.4 * g, armR: 1.4 * g, lean: 0.15 * g, hop: jump(t, 0.12) }); W.char(W.sold[0], [-0.95, 0, -0.3], 0.2, { t, face: "shock", fwdL: 2.6 * g, fwdR: 2.6 * g }); W.char(W.sold[1], [0.95, 0, -0.3], -0.2, { t, face: "shock", fwdL: 2.4 * g, fwdR: 2.4 * g }); for (let i = 0; i < 5; i++) { const x = -7 + ((t * 7 + i * 2.6) % 14); W.emu(i, [x, 0, -3.2 - (i % 2)], Math.PI / 2, { t, run: t * 2.6 + i * 0.2, lid: 0.2 }); } } },
  { id: "tiro", a: L(6), light: "day", blur: 5, f: [0, 1.2, 0.6], cam: (t, u) => mix({ p: [-0.35, 2.3, 7.0], l: [0.15, 1.35, -3], fov: 45 }, { p: [-0.2, 2.2, 6.4], l: [0.15, 1.35, -3.4], fov: 44 }, u),
    act: (W, t, T) => { const on = T > L(6) + 0.55; W.gunAt(0, [0.25, 0, 0.6], Math.PI + Math.sin(t * 5) * 0.25, firing(t, 0.55, 99)); W.char(W.sold[0], [0.25, 0, 1.45], Math.PI + Math.sin(t * 5) * 0.25, { t: on ? t * 6 : t, face: "neutral", fwdL: 1.15, fwdR: 1.15, elbowL: 0.35, elbowR: 0.35, lean: -0.15 }); W.char(W.major, [-1.15, 0, 0.6], Math.PI - 0.7, { t, face: "talk", mouth: talk(t), fwdL: 1.5, elbowL: 0.05 });
      for (let i = 0; i < 9; i++) W.emu(i, [((i % 3) - 1) * 1.1, 0, -7.5 - Math.floor(i / 3) * 1.2], 0, { t: t + i, lid: 0.3, hop: jump(t, 0.6 + hash(i) * 0.2, 0.3, 0.35), yaw: Math.sin(t * 9 + i) * 0.4, stretch: 0.2 }); W.shells([0.55, 0.9, 0.7], t, 0.55); } },
  { id: "espalha", a: K.espalha - 0.15, light: "day", blur: 2, f: [0, 0, -6], cam: dolly({ p: [0, 9.5, 10.5], l: [0, 0, -1.6], fov: 48 }, { p: [0, 11.5, 10.2], l: [0, 0, -1.6], fov: 50, roll: 0.05 }),
    act: (W, t) => { const D = [-2.4, 2.4, -1.15, 1.15, 3.14]; for (let i = 0; i < 20; i++) { const g = i % 5, a = D[g] + Math.sin(t * 2 + g) * 0.25, r = 0.5 + t * 2.3 - hash(i, 4) * 0.4; const ox = ((Math.floor(i / 5) % 2) - 0.5) * 1.15, oz = (Math.floor(i / 10) - 0.5) * 1.3; const x = Math.sin(a) * r + ox, z = -2.6 + Math.cos(a) * r + oz; W.emu(i, [x, 0, z], a, { t, run: t * 2.7 + hash(i), stride: 1.15, lid: 0.15 }); W.dust([x - Math.sin(a) * 0.7, 0.15, z - Math.cos(a) * 0.7], t, i, 0.55); }
      W.fence.visible = false; W.gunAt(0, [0, 0, 2.9], Math.PI + Math.sin(t * 13) * 0.8, firing(t, 0, 99)); W.char(W.sold[0], [0, 0, 3.65], Math.PI + Math.sin(t * 13) * 0.8, { t, fwdL: 1.15, fwdR: 1.15 }); W.char(W.sold[1], [-1.3, 0, 3.3], Math.PI + Math.sin(t * 9) * 1.2, { t, armL: 1.3, armR: 1.3 }); } },
  { id: "emboscada", a: L(7), light: "golden", blur: 7, f: [0, 1.1, 0.5], cam: dolly({ p: [1.9, 1.35, 5.8], l: [-0.2, 1.05, 0], fov: 45 }, { p: [1.4, 1.3, 4.9], l: [-0.2, 1.05, 0], fov: 44 }),
    act: (W, t, T) => { const j = T > K.travou - 0.05, g = gest(T, K.travou, 0.2); W.baleAt(0, [-1.6, 0, 1.0], 0.25); W.baleAt(1, [1.7, 0, -1.3], 0.2); W.gunAt(0, [0.1, 0, 0.2], 0.2 + (j ? 0 : Math.sin(t * 40) * 0.02), firing(t, 0.3, K.travou - L(7) - 0.12), j ? 0.35 : 0);
      W.char(W.sold[0], [-0.15, 0, -0.62], 0.2, { t, face: j ? "shock" : "grin", fwdL: 1.15, fwdR: j ? 1.9 + Math.sin(t * 22) * 0.5 : 1.15, elbowR: 0.5, lean: j ? 0.1 * g : -0.15 }); W.char(W.major, [-1.15, 0, -0.35], 0.5, { t, face: j ? "shock" : "proud", armL: j ? 1.2 * g : 0.2, armR: j ? 1.0 * g : 0.2, hop: jump(T, K.travou) }); if (j) W.smoke([0.25, 1.1, 0.75], T - K.travou); } },
  { id: "ideia", a: L(8), light: "day", blur: 7, f: [0, 1.5, 0.6], cam: dolly({ p: [-3.4, 1.6, 7.4], l: [0.2, 1.45, -0.3], fov: 46 }, { p: [-2.9, 1.65, 6.6], l: [0.25, 1.5, -0.3], fov: 45 }),
    act: (W, t, T) => { const g = gest(T, K.arma, 0.3); W.truckAt([1.15, 0, -1.4], -1.0, 0, 0); W.char(W.major, [-0.55, 0, 1.0], -0.15, { t, face: "grin", fwdR: 2.6 * gest(t, 0.35), elbowR: 0.1, armR: 0.2, hop: jump(t, 0.35), tilt: 0.1 }); W.char(W.sold[0], [-1.75, 0, 0.3], 0.55, { t, face: "neutral", tilt: 0.25 * g }); if (T > K.arma - 0.2) { const q = c01((T - K.arma + 0.2) / 0.45); const b = W.truckPt([0, 0.9, -1.3]); W.gunAt(0, [b.x, b.y + (1 - q * q) * 2.6 + jump(T, K.arma + 0.25, 0.2, 0.15), b.z], -1.0 + Math.PI * 0.5); } } },
  { id: "caminhao", a: K.caminhao - 0.05, light: "day", blur: 4, f: (t) => [-22 + t * 7.5, 1.3, 1], cam: (t, u) => ({ p: [-14.6 + t * 7.5 - u * 1.4, 1.7, 12.6], l: [-19.9 + t * 7.5, 1.5, 0.6], fov: 45, roll: Math.sin(t * 9) * 0.01 }),
    act: (W, t) => W.chase(t, 0) },
  { id: "mira", a: K.ninguem - 0.75, light: "day", blur: 8, f: (t) => [-23 + t * 7.5, 2.4, 1], cam: (t, u) => ({ p: [-26.6 + t * 7.5 + u * 0.4, 2.9, 4.0], l: [-22.7 + t * 7.5, 2.3 + Math.sin(t * 15) * 0.05, 0.9], fov: 44, roll: Math.sin(t * 11) * 0.03 }),
    act: (W, t) => W.chase(t, 1) },
  { id: "capsulas", a: L(9), light: "golden", blur: 7, f: [0, 1.3, 0.2], cam: dolly({ p: [0.8, 1.6, 6.2], l: [0, 1.15, 0], fov: 45 }, { p: [0.4, 1.5, 5.4], l: [0, 1.1, 0], fov: 44 }),
    act: (W, t) => { W.pile([0, 0, 0.75], c01(t / 1.6)); W.gunAt(0, [0.95, 0, 0.1], 0.6, false, 0.35); W.smoke([1.35, 0.9, 0.65], t * 0.8 + 0.4, 0.6); W.char(W.major, [-0.95, 0, -0.1], 0.3, { t, face: "neutral", nod: 0.3, armL: 0.1, armR: 0.1, lean: -0.12 }); W.char(W.sold[0], [0.15, 0, -0.45], 0, { t: t * 2, face: "neutral", nod: 0.25, tilt: 0.2, fwdR: 1.9, elbowR: 1.9 }); } },
  { id: "comendo", a: K.emus9 - 0.35, light: "golden", blur: 8, f: [0, 1.2, -0.2], cam: dolly({ p: [-0.9, 1.35, 4.6], l: [0, 1.05, -0.6], fov: 47 }, { p: [-0.5, 1.6, 4.8], l: [0, 1.5, -0.6], fov: 46 }),
    act: (W, t, T) => { W.wheatVis(0.62, 3.2); for (let i = 0; i < 7; i++) W.emu(i, i === 0 ? [0, 0, 0] : [(i % 2 ? 1 : -1) * (1 + Math.floor((i - 1) / 2) * 1.15), 0, -1 - (i % 3) * 0.8], i === 0 ? 0 : (i % 2 ? -0.5 : 0.5), { t: t + i, eat: i === 0 ? 1 - sm((T - K.comendo + 0.4) / 0.35) : 0.95, lid: 0.68, beak: i === 0 ? 0.5 * talk(t * 0.8) : 0, tilt: i === 0 ? 0.15 : 0 }); W.chaff([0, 0.5, 0.2], t); } },
  { id: "recua", a: L(10), light: "day", blur: 6, f: [0, 1.4, -0.3], cam: dolly({ p: [-0.6, 1.5, 7.4], l: [0, 1.25, 0], fov: 45 }, { p: [-0.3, 1.5, 6.8], l: [0, 1.25, 0], fov: 44 }),
    act: (W, t, T) => { const bk = T > K.depois - 0.05, tb = T - K.depois; [W.major, W.sold[0], W.sold[1]].forEach((c, i) => { const x0 = 1.6 - i * 1.15 - (Math.min(T, K.depois) - L(10)) * 0.95; W.char(c, [bk ? x0 + tb * 0.95 : x0, 0, 0.3 - i * 0.2], bk ? Math.PI / 2 - 0.5 : -Math.PI / 2 + 0.5, { t, walk: t * (bk ? 2.1 : 1.5), stride: bk ? 1.2 : 0.8, face: bk ? "proud" : "neutral", nod: bk ? 0 : 0.35, fwdR: bk ? 0.9 : 0, elbowR: bk ? 1.6 : 0.3 }); }); for (let i = 0; i < 3; i++) W.emu(i, [(i - 1) * 2, 0, -3.2], 0, { t, lid: 0.55, yaw: (bk ? 1 : -1) * 0.7 * sm(t * 2), stretch: 0.2 }); } },
  { id: "conta", a: K.final - 0.2, light: "day", blur: 8, f: [0, 1.5, 0], cam: dolly({ p: [0.7, 1.6, 8.6], l: [0.15, 1.45, 0], fov: 44 }, { p: [0.4, 1.65, 7.7], l: [0.15, 1.5, 0], fov: 43 }),
    act: (W, t, T) => { W.calc.visible = true; W.calc.position.set(0.55, 1.8, -0.35); W.calcB.visible = T > K.dez - 0.1; W.char(W.major, [-0.95, 0, 0.35], 0.35, { t, face: T > K.dez ? "shock" : "neutral", fwdR: 1.7 + Math.sin(t * 6) * 0.07, armR: 0.5, elbowR: 0.1, tilt: 0.15, blink: 0 }); W.emu(0, [0.95, 0, -1.5], 0.0, { t, lid: 0.4, tilt: -0.3, stretch: 0.3 }); } },
  { id: "canhao", a: L(11), light: "day", blur: 6, f: [0, 1.2, 0], cam: (t, u) => mix({ p: [-5.4, 1.8, 7.8], l: [0.05, 1.45, 0.3], fov: 44 }, { p: [-5.0, 1.8, 7.3], l: [0.1, 1.5, 0.35], fov: 43 }, u),
    act: (W, t, T) => { const sh = K.mosq + 0.75, d = T - sh, rec = d > 0 ? Math.exp(-d * 5) : 0; W.cannon.g.visible = true; W.cannon.g.position.set(-0.75, 0, -0.35 - rec * 0.5); W.cannon.g.rotation.y = 0.55; W.cannon.tube.rotation.x = -0.28 + Math.sin(t * 4) * 0.05; W.char(W.sold[0], [-0.05, 0, -1.6], 0.0, { t, face: d > 0 ? "shock" : "grin", fwdR: 1.2, elbowR: 0.2, fwdL: d < 0 ? 1.5 : 0.4, elbowL: 1.9 });
      const a = t * 3.1, dodge = d > -0.1 ? back((d + 0.1) / 0.25) : 0; const x = 0.95 + Math.sin(a) * 0.32 + dodge * 0.35, y = 1.75 + Math.sin(a * 1.7) * 0.22 + dodge * 0.55, z = 1.55; W.moz([x, y, z], -1.5 + Math.sin(a * 0.7) * 0.5, t, 2.1);
      if (d > 0) { W.ball.visible = d < 1; W.ball.position.set(-0.1 + d * 5, 1.55 + d * 2.6, 0.75 + d * 8); W.smoke([0.2, 1.65, 1.15], d, 1.5); } } },
  { id: "alvo", a: K.alvo - 0.15, light: "day", blur: 5, f: [0, 1.4, -0.5], cam: dolly({ p: [0, 1.7, 9.2], l: [0, 1.4, -1], fov: 44 }, { p: [0, 1.7, 8.4], l: [0, 1.4, -1], fov: 43 }),
    act: (W, t) => { for (let i = 0; i < 3; i++) { const p = t * 5.6 + i * 2.1, x = Math.sin(p * 0.62) * 1.9, dx = Math.cos(p * 0.62); W.emu(i, [x, 0, -1.6 + i * 1.1], dx > 0 ? 1.25 : -1.25, { t, run: t * 3 + i * 0.3, stride: 1.1, lid: 0.25, hop: Math.max(0, Math.sin(t * 6 + i)) * 0.22, beak: 0.5 }); W.dust([x - Math.sign(dx) * 0.6, 0.15, -1.6 + i * 1.1], t, i, 0.8); } W.char(W.sold[0], [0, 0, -3.6], 0, { t, face: "shock", tilt: Math.sin(t * 6) * 0.4, armL: 1.1, armR: 1.1 }); } },
  { id: "placar", a: L(12), light: "golden", blur: 4, f: [0, 2, 0], cam: dolly({ p: [0, 1.9, 11.6], l: [0, 2.45, -0.8], fov: 44 }, { p: [0, 1.8, 10.2], l: [0, 2.4, -0.8], fov: 44 }),
    act: (W, t, T) => { W.score.visible = true; W.score.position.set(0, 3.95 + jump(T, K.um, 0.2, 0.06) + jump(T, K.zero, 0.2, 0.06), -1.2); W.sEmu.visible = T > K.um - 0.05; W.sAus.visible = T > K.zero - 0.05;
      const party = T > K.um; for (let i = 0; i < 7; i++) W.emu(i, i < 3 ? [(i - 1) * 1.1 - 0.4, 0, 0.7 - (i % 2) * 0.35] : [(i - 4.5) * 1.35, 0, -2.6], i < 3 ? (1 - i) * 0.2 : 0, { t: t + i * 0.2, lid: i === 1 ? 0.6 : 0.3, hop: party ? Math.abs(Math.sin(t * 6.5 + i * 0.9)) * 0.28 : 0, tilt: party ? Math.sin(t * 6.5 + i) * 0.3 : 0.1, beak: party ? talk(t * 0.7 + i) : 0, yaw: Math.sin(t * 3 + i) * 0.3 });
      W.char(W.major, [1.55, 0, 1.5], -0.45, { t, face: T > K.zero ? "shock" : "neutral", nod: 0.2, armL: 0.12, armR: 0.12, lean: -0.1 }); W.confetti(T - K.um); } },
];
export const SHOTS: Shot[] = RAW.map((s) => ({ ...s, a: Math.max(0, s.a) }));
const FR = SHOTS.map((s) => Math.round(s.a * FPS));
const idx = (f: number) => { let i = 0; while (i < SHOTS.length - 1 && f >= FR[i + 1]) i++; return i; };
export const shotAt = (f: number) => SHOTS[idx(f)];
export const CUTS = SHOTS.map((s, i) => ({ id: s.id, a: FR[i], b: FR[i + 1] ?? TOTAL }));
export const FLASHES = SHOTS.map((s, i) => [s.id, FR[i]] as const).filter(([id]) => ["colheita", "retrato", "placar"].includes(id)).map(([, f]) => f);
export const KEYT = K;

const SKY = { day: ["#2f73cf", "#c4dcf0"], golden: ["#7a5a9c", "#ffc67c"] } as const;
const skyMat = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { top: { value: new THREE.Color() }, hor: { value: new THREE.Color() } },
  vertexShader: "varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0);} ",
  fragmentShader: "uniform vec3 top; uniform vec3 hor; varying vec3 vP; void main(){ float u = clamp(vP.y*1.6,0.0,1.0); gl_FragColor = vec4(mix(hor, top, pow(u,0.7)),1.0);} " });

export class EmuWorld {
  root = new THREE.Group(); sky: THREE.Mesh; hemi = new THREE.HemisphereLight("#dcecff", "#b49a78", 1); sun = new THREE.DirectionalLight("#fff3e0", 2.4); fog = new THREE.Fog("#c4dcf0", 45, 260);
  major = new Char({ shirt: "#8a8045", hat: "cap", hatCol: "#7a7038", hair: "#5a3a24", mustache: true, tie: "#5a4a2a", collar: true, scale: 1.02 });
  sold = [new Char({ shirt: "#a09552", hat: "panama", hatCol: "#b39c62", hair: "#b5793a" }), new Char({ shirt: "#a09552", hat: "panama", hatCol: "#b39c62", hair: "#2f2019", skin: "#eebf95", scale: 1.05 })];
  farm = [new Char({ shirt: "#3f6fa8", hat: "panama", hatCol: "#efd38a", hair: "#7a4a28", mustache: true }), new Char({ shirt: "#c65a4a", hat: "bun", hair: "#a3562a", skirt: true, scale: 0.96 })];
  emus: Emu[] = []; guns = [gun(), gun()]; tr = truck(); crates: THREE.Group[] = []; bales = [bale(), bale()]; house = house(); mill = windmill(); field = new THREE.Group(); field2 = new THREE.Group(); fence = new THREE.Group();
  calc: THREE.Group; calcB: THREE.Object3D; score: THREE.Group; sEmu: THREE.Object3D; sAus: THREE.Object3D; cannon = cannon(); mz = mosquito(); ball = M(sph(0.17), "#26282e"); flagG = new THREE.Group(); flagM: THREE.Mesh;
  puffs: THREE.Mesh[] = []; np = 0; shellsM: THREE.InstancedMesh; bits: THREE.InstancedMesh; clouds: THREE.Group[] = []; dyn: THREE.Object3D[] = [];
  constructor() {
    const R = this.root; this.sky = new THREE.Mesh(new THREE.SphereGeometry(700, 32, 16), skyMat); this.sky.layers.set(NOINK); this.sky.frustumCulled = false; R.add(this.sky, this.hemi, this.sun, this.sun.target);
    this.sun.castShadow = true; this.sun.shadow.mapSize.set(2048, 2048); this.sun.shadow.bias = -0.0003; this.sun.shadow.normalBias = 0.02;
    const soil = canvasTex(512, 512, (g) => { g.fillStyle = "#d98f56"; g.fillRect(0, 0, 512, 512); for (let i = 0; i < 260; i++) { g.fillStyle = ["#c97c45", "#e6a56c", "#b96c3a", "#eab27c"][i % 4]; g.globalAlpha = 0.45; g.beginPath(); g.ellipse(hash(i) * 512, hash(i, 1) * 512, 3 + hash(i, 2) * 16, 2 + hash(i, 3) * 5, 0, 0, 7); g.fill(); } }, [60, 60]);
    R.add(M(new THREE.PlaneGeometry(500, 500).rotateX(-Math.PI / 2), new THREE.MeshToonMaterial({ map: soil, gradientMap: GRADMAP })));
    const gold = canvasTex(256, 256, (g) => { g.fillStyle = "#e3ad3c"; g.fillRect(0, 0, 256, 256); for (let i = 0; i < 260; i++) { g.strokeStyle = i % 2 ? "#c98f2c" : "#f4c95a"; g.lineWidth = 3; const x = hash(i) * 256, y = hash(i, 1) * 256; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 3, y - 18); g.stroke(); } }, [60, 30]);
    this.field.add(M(new THREE.PlaneGeometry(260, 105).rotateX(-Math.PI / 2), new THREE.MeshToonMaterial({ map: gold, gradientMap: GRADMAP }), 0, 0.03, -58), wheat(5200, -32, 32, -40, -5.6, 1)); R.add(this.field);
    this.field2.add(wheat(1500, -4.5, 4.5, -4.5, 1.6, 9)); R.add(this.field2);
    for (let i = 0; i < 9; i++) { const h = M(sph(1, 24, 12), i % 2 ? "#a7a05a" : "#8d9a5c", -150 + i * 38, -4, -150 - (i % 3) * 18); h.scale.set(38, 15 + (i % 3) * 5, 14); R.add(h); }
    [[-15, -13, 1.3], [17, -17, 1.5], [-29, -26, 1.6], [31, -30, 1.7], [9, -42, 1.6], [-42, -20, 1.4], [46, -22, 1.5]].forEach(([x, z, s]) => { const g = gum(s); g.position.set(x, 0, z); R.add(g); });
    this.house.position.set(-7.5, 0, -14); this.house.rotation.y = 0.35; R.add(this.house); this.mill.g.position.set(5.6, 0, -13); R.add(this.mill.g);
    R.add(this.fence); for (let i = -16; i <= 16; i++) { this.fence.add(M(box(0.13, 1.05, 0.13), "#8a6a4a", i * 2.6, 0.52, -5.2)); } for (const y of [0.45, 0.85]) this.fence.add(M(box(86, 0.07, 0.05), "#a07c55", 0, y, -5.2));
    for (let i = 0; i < 7; i++) { const g = new THREE.Group(); for (let k = 0; k < 4; k++) { const b = M(sph(3 + hash(i, k) * 2.4, 16, 12), new THREE.MeshBasicMaterial({ color: "#ffffff", fog: false }), (k - 1.5) * 4, hash(i, k + 5) * 1.5, 0, true); b.scale.y = 0.62; g.add(b); } g.position.set(-75 + i * 26, 30 + (i % 3) * 11, -130); R.add(g); this.clouds.push(g); }
    for (let i = 0; i < 20; i++) { const e = new Emu(i, i % 5 === 3 ? 0.88 : 1); this.emus.push(e); R.add(e.root); }
    for (const c of [this.major, ...this.sold, ...this.farm]) R.add(c.root);
    this.guns.forEach((g) => R.add(g.g)); R.add(this.tr.g); for (let i = 0; i < 6; i++) { const c = crate(); this.crates.push(c); R.add(c); } this.bales.forEach((b) => R.add(b));
    const chalk = (g: CanvasRenderingContext2D, s: string, x: number, y: number, px: number, c = "#fff7e6") => { g.fillStyle = c; g.font = `900 ${px}px Arial, sans-serif`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(s, x, y); };
    this.calc = board(2.1, 1.45, (g) => { g.fillStyle = "#2f4a3c"; g.fillRect(0, 0, 900, 700); chalk(g, "10 BALAS", 441, 170, 150); }); const cb = M(new THREE.PlaneGeometry(2.0, 0.75), new THREE.MeshBasicMaterial({ map: canvasTex(840, 315, (g) => { g.fillStyle = "#2f4a3c"; g.fillRect(0, 0, 840, 315); chalk(g, "= 1 EMU", 420, 160, 170, "#ffd75a"); }), toneMapped: false }), 0, -0.28, 0.062, true); this.calcB = cb; this.calc.add(cb); for (const x of [-0.8, 0.8]) this.calc.add(M(cyl(0.04, 0.04, 1.8, 8), "#6b4526", x, -1.0, -0.08)); R.add(this.calc);
    this.score = board(3.5, 1.75, (g) => { g.fillStyle = "#1f3a2e"; g.fillRect(0, 0, 1470, 735); g.fillStyle = "#fff7e6"; g.fillRect(728, 60, 14, 615); chalk(g, "EMUS", 365, 150, 170, "#ffd75a"); chalk(g, "AUSTRÁLIA", 1105, 150, 112); }, "#7d4f2a"); const num = (s: string, c: string, x: number) => { const m = M(new THREE.PlaneGeometry(1.15, 1.15), new THREE.MeshBasicMaterial({ map: canvasTex(480, 480, (g) => { g.fillStyle = "#1f3a2e"; g.fillRect(0, 0, 480, 480); chalk(g, s, 240, 250, 460, c); }), toneMapped: false }), x, -0.24, 0.062, true); this.score.add(m); return m; }; this.sEmu = num("1", "#ffd75a", -0.88); this.sAus = num("0", "#fff7e6", 0.88); for (const x of [-1.5, 1.5]) this.score.add(M(cyl(0.07, 0.07, 4.2, 10), "#6b4526", x, -2.2, -0.1)); R.add(this.score);
    R.add(this.cannon.g, this.mz.g, this.ball);
    const ft = canvasTex(256, 160, (g) => { g.fillStyle = "#c9b36a"; g.fillRect(0, 0, 256, 160); g.fillStyle = "#6d6a35"; g.fillRect(0, 55, 256, 50); g.fillStyle = "#fff4d0"; g.beginPath(); g.arc(128, 80, 36, 0, 7); g.fill(); }); this.flagM = M(new THREE.PlaneGeometry(1.7, 1.05, 14, 1), new THREE.MeshToonMaterial({ map: ft, gradientMap: GRADMAP, side: THREE.DoubleSide }), 0.88, 3.1, 0); this.flagG.add(M(cyl(0.05, 0.05, 3.7, 10), "#e9e2d2", 0, 1.85, 0), this.flagM); R.add(this.flagG);
    for (let i = 0; i < 90; i++) { const p = M(sph(0.3, 12, 9), new THREE.MeshBasicMaterial({ color: "#e6b98a", transparent: true, depthWrite: false }), 0, 0, 0, true); this.puffs.push(p); R.add(p); }
    this.shellsM = new THREE.InstancedMesh(cyl(0.03, 0.036, 0.16, 8), toon("#e0a63a"), 700); this.shellsM.castShadow = true; this.shellsM.frustumCulled = false; R.add(this.shellsM);
    this.bits = new THREE.InstancedMesh(box(0.07, 0.07, 0.015), new THREE.MeshBasicMaterial({ color: "#ffffff", side: THREE.DoubleSide }), 160); this.bits.frustumCulled = false; this.bits.layers.set(NOINK); const cc = new THREE.Color(); for (let i = 0; i < 160; i++) this.bits.setColorAt(i, cc.set(["#f2c14a", "#e0523f", "#4f9ad6", "#ffffff", "#6fb14e"][i % 5])); R.add(this.bits);
    this.dyn = [...this.emus.map((e) => e.root), this.major.root, ...this.sold.map((c) => c.root), ...this.farm.map((c) => c.root), ...this.guns.map((g) => g.g), this.tr.g, ...this.crates, ...this.bales, this.calc, this.score, this.cannon.g, this.mz.g, this.ball, this.flagG, this.shellsM, this.bits, this.field2];
  }
  // ---- ajudantes chamados pelas cenas
  fnum = 0;
  char(c: Char, p: P3, ry: number, q: Pose) { c.root.visible = true; c.root.position.set(...p); c.root.rotation.set(0, ry, 0); const k = (this.fnum + Math.round((c.look.scale ?? 1) * 700) + c.look.shirt.charCodeAt(2)) % 73; c.pose({ blink: k === 0 || k === 3 ? 0.5 : k < 3 ? 1 : 0, ...q }); }
  emu(i: number, p: P3, ry: number, q: EmuPose) { const e = this.emus[i]; e.root.visible = true; e.root.position.set(...p); e.root.rotation.y = ry; e.pose(q); }
  gunAt(i: number, p: P3, ry: number, fire = false, droop = 0) { const g = this.guns[i]; g.g.visible = true; g.g.position.set(...p); g.g.rotation.set(0, ry, 0); g.top.rotation.x = droop; g.top.position.z = fire ? -0.05 : 0; g.flash.visible = fire; g.flash.scale.setScalar(0.8 + hash(this.fnum) * 0.6); g.flash.rotation.z = hash(this.fnum, 2) * 3; }
  truckAt(p: P3, ry: number, spin: number, t: number) { const T = this.tr; T.g.visible = true; T.g.position.set(...p); T.g.rotation.set(0, ry, 0); T.wheels.forEach((w, i) => { w.rotation.x = spin; w.position.y = 0.47 + (spin ? Math.abs(Math.sin(t * 13 + i * 1.7)) * 0.13 : 0); }); T.b.position.y = spin ? Math.abs(Math.sin(t * 13)) * 0.17 : 0; T.b.rotation.set(spin ? Math.sin(t * 13 + 1) * 0.055 : 0, 0, spin ? Math.sin(t * 9) * 0.06 : 0); T.g.updateMatrixWorld(true); }
  truckPt(p: P3) { return this.tr.b.localToWorld(V(...p)); }
  crateAt(i: number, p: P3, up: number) { const c = this.crates[i]; c.visible = true; c.position.set(p[0], p[1] + up, p[2]); c.rotation.y = (hash(i) - 0.5) * 0.25; }
  baleAt(i: number, p: P3, ry: number) { const b = this.bales[i]; b.visible = true; b.position.set(...p); b.rotation.y = ry; }
  flagAt(p: P3) { this.flagG.visible = true; this.flagG.position.set(...p); }
  wheatVis(s: number, zoff = 0) { this.field2.visible = true; this.field2.scale.set(1, s, 1); this.field2.position.z = zoff ? -1.2 : -1; }
  moz(p: P3, ry: number, t: number, s: number) { const m = this.mz; m.g.visible = true; m.g.position.set(...p); m.g.rotation.y = ry; m.g.scale.setScalar(s); m.wings.forEach((w, i) => { w.rotation.z = (i ? 1 : -1) * Math.sin(t * 95) * 0.7; }); }
  puff(p: P3, r: number, op: number, col: string) { if (this.np >= this.puffs.length || op <= 0.01) return; const m = this.puffs[this.np++]; m.visible = true; m.position.set(...p); m.scale.setScalar(r / 0.3); const mt = m.material as THREE.MeshBasicMaterial; mt.opacity = op; mt.color.set(col); }
  dust(p: P3, t: number, i: number, s = 1, drift = 0) { for (let k = 0; k < 3; k++) { const a = ((t * 2.2 + k / 3 + hash(i, 9)) % 1 + 1) % 1; this.puff([p[0] + (hash(i, k) - 0.5) * 0.4 + drift * a, p[1] + a * 0.45, p[2] + (hash(i, k + 4) - 0.5) * 0.4], (0.12 + a * 0.36) * s, (1 - a) * 0.75, "#e9bd8c"); } }
  smoke(p: P3, d: number, s = 1) { for (let k = 0; k < 9; k++) { const a = (d - k * 0.07) / 1.5; if (a > 0 && a < 1) this.puff([p[0] + (hash(k) - 0.5) * a * 1.1 * s, p[1] + a * (0.9 + hash(k, 1)) * s, p[2] + (hash(k, 2) - 0.5) * a * s], (0.12 + a * 0.45) * s, (1 - a) * 0.85, k % 2 ? "#7a7680" : "#a5a1aa"); } }
  o = new THREE.Object3D();
  shells(p: P3, t: number, t0: number) { this.shellsM.visible = true; const n = Math.max(0, Math.min(200, Math.floor((t - t0) * 15))); for (let i = 0; i < n; i++) { const d = t - t0 - i / 15, y = Math.max(0.04, p[1] + d * 2.2 - d * d * 6), q = Math.min(d, 0.62); this.o.position.set(p[0] + q * (1 + hash(i)), y, p[2] + q * (hash(i, 2) - 0.2) * 1.2); this.o.rotation.set(y > 0.05 ? d * 20 : 1.57, hash(i, 3) * 6, 0); this.o.scale.setScalar(1); this.o.updateMatrix(); this.shellsM.setMatrixAt(i, this.o.matrix); } this.shellsM.count = n; this.shellsM.instanceMatrix.needsUpdate = true; }
  pile(p: P3, u: number) { this.shellsM.visible = true; const n = Math.floor(700 * u); for (let i = 0; i < n; i++) { const h = i / 700, r = (1 - h * 0.92) * 0.95 * Math.sqrt(hash(i)), a = hash(i, 1) * 6.283; this.o.position.set(p[0] + Math.cos(a) * r, 0.05 + h * 0.62 * (1 - r * 0.5), p[2] + Math.sin(a) * r * 0.75); this.o.rotation.set(hash(i, 2) * 3, hash(i, 3) * 6, hash(i, 4) * 3); this.o.scale.setScalar(1.25); this.o.updateMatrix(); this.shellsM.setMatrixAt(i, this.o.matrix); } this.shellsM.count = n; this.shellsM.instanceMatrix.needsUpdate = true; }
  private flecks(n: number, fn: (i: number, o: THREE.Object3D) => void) { this.bits.visible = true; for (let i = 0; i < n; i++) { fn(i, this.o); this.o.updateMatrix(); this.bits.setMatrixAt(i, this.o.matrix); } this.bits.count = n; this.bits.instanceMatrix.needsUpdate = true; }
  chaff(p: P3, t: number) { this.flecks(1, (_, o) => { o.position.set(0, -5, 0); }); for (let k = 0; k < 10; k++) { const a = (t * 1.4 + hash(k)) % 1; this.puff([p[0] + (hash(k, 1) - 0.5) * 4, p[1] + a * 0.7, p[2] + (hash(k, 2) - 0.5)], 0.045, (1 - a) * 0.95, "#ffdf80"); } }
  confetti(d: number) { if (d <= 0) return; this.flecks(160, (i, o) => { o.position.set((hash(i) - 0.5) * 7 + Math.sin(d * 2 + i) * 0.2, 6.2 + hash(i, 1) * 3.5 - d * (1.7 + hash(i, 2)), (hash(i, 3) - 0.5) * 4 + 0.8); o.rotation.set(d * 5 + i, d * 3 + i * 2, 0); o.scale.setScalar(1.3); }); }
  chase(t: number, close: number) {
    const x = -22 + t * 7.5, y = 0; this.truckAt([x, y, 1], Math.PI / 2, t * 16, t);
    const b = this.truckPt([0, 0.9, -1.0]); this.gunAt(0, [b.x, b.y, b.z], Math.PI / 2 + Math.sin(t * 7) * 0.5, firing(t, 0.2, 99)); this.guns[0].top.rotation.x = Math.sin(t * 11) * 0.45;
    const h = Math.abs(Math.sin(t * 13 - 0.7)) * 0.3, q = this.truckPt([0.1, 0.88, -1.85]); this.char(this.sold[0], [q.x, q.y + h, q.z], Math.PI / 2, { t, face: "shock", fwdL: 1.2 + Math.sin(t * 14) * 0.3, fwdR: 1.2 - Math.sin(t * 14) * 0.3, tilt: Math.sin(t * 13) * 0.25, hop: 0 });
    const c = this.truckPt([0, 0.55, 0.45]); this.char(this.major, [c.x, c.y, c.z], Math.PI / 2, { t, face: "shock", fwdL: 1.3, fwdR: 1.3, elbowL: 0.3, elbowR: 0.3 });
    for (let i = 0; i < 6; i++) { const ex = x + 3.5 + (i % 3) * 1.15 + Math.sin(t * 1.5 + i) * 0.5, ez = 1 + (Math.floor(i / 3) ? -1.7 : 1.2) + Math.sin(t * 3.2 + i * 2) * 0.45; this.emu(i, [ex, 0, ez], Math.PI / 2, { t, run: t * 2.9 + i * 0.21, stride: 1.15, lid: 0.4, yaw: i === 0 ? Math.sin(t * 2) * 1.3 : 0, beak: i === 0 ? 0.5 : 0 }); this.dust([ex - 0.6, 0.12, ez], t, i, 0.7, -1.5); }
    for (let k = 0; k < 4; k++) this.dust([x - 2.6, 0.2, 0.3 + k * 0.45], t, k + 20, close ? 1.1 : 1.7, -3); this.shells([b.x, b.y + 0.8, b.z], 0, 99);
  }
  update(f: number, cam: THREE.PerspectiveCamera, scene: THREE.Scene) {
    this.fnum = f; const i = idx(f), s = SHOTS[i], T = f / FPS, t = T - s.a, end = (SHOTS[i + 1]?.a ?? TOTAL / FPS), u = c01(t / (end - s.a));
    this.dyn.forEach((o) => { o.visible = false; }); this.puffs.forEach((p) => { p.visible = false; }); this.np = 0; this.calcB.visible = false; this.fence.visible = true;
    const c = s.cam(t, u); s.act(this, t, T, u);
    // tremida de impacto
    const kick = [K.perdeu, K.metra + 0.1, K.balas, L(5) + 0.12, K.travou, K.mosq + 0.75, K.um, K.zero].reduce((a, k) => { const d = T - k; return d >= 0 && d < 0.23 ? a + (1 - d / 0.23) * 0.035 * (Math.round(d * FPS) % 2 ? 1 : -1) : a; }, 0);
    cam.position.set(c.p[0] + kick, c.p[1], c.p[2]); cam.up.set(0, 1, 0); cam.lookAt(...c.l); cam.rotateZ(c.roll ?? 0); cam.fov = c.fov; cam.near = 0.15; cam.far = 1500; cam.updateProjectionMatrix(); cam.updateMatrixWorld(); cam.layers.enable(NOINK);
    const gd = s.light === "golden", [top, hor] = SKY[s.light]; (skyMat.uniforms.top.value as THREE.Color).set(top); (skyMat.uniforms.hor.value as THREE.Color).set(hor); this.sky.position.copy(cam.position);
    this.hemi.color.set(gd ? "#ffe0c0" : "#dcecff"); this.hemi.groundColor.set(gd ? "#94707a" : "#b49a78"); this.hemi.intensity = gd ? 1.0 : 1.05; this.sun.color.set(gd ? "#ffbe78" : "#fff3e0"); this.sun.intensity = gd ? 2.25 : 2.3;
    const fo = typeof s.f === "function" ? s.f(t, u) : s.f, F = V(...fo), dir = (gd ? V(-0.75, 0.5, 0.45) : V(0.45, 0.8, 0.45)).normalize(); const snap = V(Math.round(F.x), 0, Math.round(F.z)); this.sun.position.copy(snap).addScaledVector(dir, 80); this.sun.target.position.copy(snap); const sc = this.sun.shadow.camera, r = 15; sc.left = -r; sc.right = r; sc.top = r; sc.bottom = -r; sc.near = 20; sc.far = 160; sc.updateProjectionMatrix();
    this.fog.color.set(hor); this.fog.near = 45; this.fog.far = gd ? 330 : 300; scene.fog = this.fog; scene.background = null;
    this.mill.fan.rotation.z = T * 1.6; this.clouds.forEach((g, k) => { g.position.x = -75 + k * 26 + T * 0.35; }); const pa = this.flagM.geometry.attributes.position; for (let k = 0; k < pa.count; k++) pa.setZ(k, Math.sin(pa.getX(k) * 4 - T * 8) * 0.09 * (pa.getX(k) + 0.85)); pa.needsUpdate = true;
    return F;
  }
}
