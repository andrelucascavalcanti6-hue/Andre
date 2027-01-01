// Capa: ladrão cobrindo a tela com cara de susto, vó atrás oferecendo bolo.
import * as THREE from "three"; import { bloco } from "./bloco"; import { NOINK } from "../pisa/ink"; import { fazLadrao, fazVo, fazBolo, fazCozinha, luzes } from "./casa";
export const TOTAL = 1, FLASHES: number[] = []; export const cenaEm = () => ({ blur: 5 });
export class Mundo {
  root = new THREE.Group(); lad = fazLadrao(); vo = fazVo(); bolo = fazBolo();
  constructor() { luzes(this.root); this.root.add(fazCozinha(), this.lad.root, this.vo.root, this.bolo); bloco(this.root, 0.42, 0.16, 0.17, "#f6cfae", 0.4, 1.07, 0.95, 0.06).rotation.z = -0.12; bloco(this.root, 0.4, 0.2, 0.22, "#8f5fd0", 0.68, 1.03, 0.93, 0.07).rotation.z = -0.12; }
  update(f: number, cam: THREE.PerspectiveCamera, scene: THREE.Scene) {
    this.lad.root.position.set(0, -0.25, 0.3); this.lad.pose({ cara: "susto", bracoL: 0.2, bracoR: 0.2, tilt: 0.05 });
    this.vo.root.position.set(0.02, 0.56, -0.75); this.vo.root.rotation.y = 0; this.vo.pose({ cara: "cheer", tilt: -0.1, bracoL: 0.3, bracoR: 0.3 });
    this.bolo.position.set(0.06, 1.09, 0.95); this.bolo.scale.setScalar(0.5); this.bolo.rotation.set(-0.06, 0.3, 0.03);
    cam.position.set(0, 1.85, 2.75); cam.fov = 42; cam.near = 0.15; cam.far = 300; cam.lookAt(0, 1.86, 0); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); cam.layers.enable(NOINK); scene.background = new THREE.Color("#ffd98e"); scene.fog = null; return new THREE.Vector3(0, 1.6, 0.4);
  }
}
