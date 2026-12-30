// "A Guerra dos Emus" — mesma cadeia de acabamento do Santos Dumont 3D.
import React, { useEffect, useMemo } from "react";
import * as THREE from "three";
import { AbsoluteFill, getInputProps, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useFrame, useThree } from "@react-three/fiber";
import { BlendFunction, BloomEffect, EffectComposer, EffectPass, RenderPass, ToneMappingEffect, ToneMappingMode } from "postprocessing";
import { InkPass, noInkFallback } from "../pisa/ink";
import { LensBlur } from "../pisa/lensblur";
import { GradeEffect, GRADES, GRADE_STRENGTH, gradeFor } from "../pisa/grade";
import { EmuWorld, TOTAL, shotAt, FLASHES } from "./scene";
export const EMU_FRAMES = TOTAL;
const makeBloom = () => {
  const b = new BloomEffect({ blendFunction: BlendFunction.ADD, intensity: 0.5, luminanceThreshold: 1.0, luminanceSmoothing: 0.2, mipmapBlur: true, levels: 6, radius: 0.6 });
  const mip = b.mipmapBlurPass, setSize = mip.setSize.bind(mip);
  mip.setSize = (w: number, h: number) => setSize(Math.round(((P.bloom ?? 1920) * w) / Math.max(h, 1)), P.bloom ?? 1920);
  return b;
};
const P = getInputProps() as { nopost?: boolean; ms?: number; bloom?: number; nowheat?: boolean; taps?: number; near?: number; pre?: number; dpr?: number; noink?: boolean };
const fwd = new THREE.Vector3();
const Inner: React.FC = () => {
  const f = useCurrentFrame();
  const { camera, scene, gl, size } = useThree();
  const world = useMemo(() => new EmuWorld(), []);
  const fx = useMemo(() => ({ ink: new InkPass(scene, camera as THREE.PerspectiveCamera), lens: new LensBlur({ maxCoC: 24, nearScale: 1.2, taps: P.taps ?? 20, nearTaps: P.near ?? 0, preTaps: P.pre ?? 8 }), bloom: makeBloom(), tone: new ToneMappingEffect({ mode: ToneMappingMode.NEUTRAL }), grade: new GradeEffect(GRADES.day, GRADE_STRENGTH.day) }), [camera, scene]);
  useEffect(() => () => fx.ink.dispose(), [fx]);
  const nopost = P.nopost;
  const composer = useMemo(() => {
    const c = new EffectComposer(gl, { multisampling: P.ms ?? 0, frameBufferType: THREE.HalfFloatType });
    c.addPass(new RenderPass(scene, camera)); if (!P.noink) c.addPass(fx.ink);
    c.addPass(new EffectPass(camera, fx.lens.pre)); c.addPass(new EffectPass(camera, fx.lens.main));
    c.addPass(new EffectPass(camera, fx.bloom, fx.tone, fx.grade));
    return c;
  }, [gl, scene, camera, fx]);
  useEffect(() => { composer.setSize(size.width, size.height); }, [composer, size]);
  useEffect(() => () => { composer.removeAllPasses(); }, [composer]);
  useFrame((_, dt) => { if (nopost) gl.render(scene, camera); else composer.render(dt); }, 1);
  const cam = camera as THREE.PerspectiveCamera;
  const focus = world.update(f, cam, scene);
  if (P.nowheat) { world.field.visible = false; world.field2.visible = false; }
  noInkFallback(world.root);
  cam.getWorldDirection(fwd);
  fx.lens.focus = Math.max(0.3, focus.clone().sub(cam.position).dot(fwd));
  const s = shotAt(f); fx.lens.cInf = s.blur ?? 8; gradeFor(fx.grade, s.light);
  return <primitive object={world.root} dispose={null} />;
};
export const EmusShort: React.FC = () => {
  const f = useCurrentFrame();
  const flash = FLASHES.reduce((a, F) => (f >= F && f < F + 4 ? [0.9, 0.6, 0.3, 0.1][f - F] : a), 0);
  return (
    <AbsoluteFill style={{ background: "#bcd6f0" }}>
      <ThreeCanvas width={1080} height={1920} shadows dpr={P.dpr ?? 1} gl={{ alpha: false, antialias: false, stencil: false, powerPreference: "high-performance", toneMappingExposure: 1.0 }} camera={{ fov: 40, near: 0.15, far: 1500 }}><Inner /></ThreeCanvas>
      {flash > 0 && <AbsoluteFill style={{ background: "#ffffff", opacity: flash }} />}
    </AbsoluteFill>
  );
};
