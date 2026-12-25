import { Color, type DirectionalLight, type HemisphereLight, type Scene, Vector3 } from 'three';

export const MAX_DIRECTIONAL = 4;

export interface LightUniforms {
  uDirCount: { value: number };
  uDirDirection: { value: Vector3[] };
  uDirColor: { value: Color[] };
  uSky: { value: Color };
  uGround: { value: Color };
}

/** Lê as luzes do grafo do Three.js para os uniforms compartilhados por todos os materiais. */
export class LightRig {
  readonly uniforms: LightUniforms = {
    uDirCount: { value: 0 },
    uDirDirection: { value: Array.from({ length: MAX_DIRECTIONAL }, () => new Vector3()) },
    uDirColor: { value: Array.from({ length: MAX_DIRECTIONAL }, () => new Color()) },
    uSky: { value: new Color(0) },
    uGround: { value: new Color(0) },
  };
  private readonly tmp = new Vector3();

  collect(scene: Scene): void {
    const u = this.uniforms;
    let count = 0;
    u.uSky.value.setRGB(0, 0, 0);
    u.uGround.value.setRGB(0, 0, 0);
    scene.traverseVisible((o) => {
      if ((o as DirectionalLight).isDirectionalLight && count < MAX_DIRECTIONAL) {
        const l = o as DirectionalLight;
        l.target.updateMatrixWorld();
        u.uDirDirection.value[count]!.setFromMatrixPosition(l.matrixWorld)
          .sub(this.tmp.setFromMatrixPosition(l.target.matrixWorld)).normalize();
        u.uDirColor.value[count]!.copy(l.color).multiplyScalar(l.intensity);
        count++;
      } else if ((o as HemisphereLight).isHemisphereLight) {
        const l = o as HemisphereLight;
        u.uSky.value.add(l.color.clone().multiplyScalar(l.intensity));
        u.uGround.value.add(l.groundColor.clone().multiplyScalar(l.intensity));
      }
    });
    u.uDirCount.value = count;
  }
}
