import { Color, Material, Mesh, MeshStandardMaterial, Object3D, SRGBColorSpace } from 'three';

const hsl = { h: 0, s: 0, l: 0 };

function isPaintable(material: Material): material is MeshStandardMaterial {
  const standard = material as MeshStandardMaterial;
  return standard.isMeshStandardMaterial && standard.metalness < 0.5 && standard.emissive.getHex() === 0;
}

/**
 * Lifts night-time stone, cloth and soil to their daylight shade, keeping the hue.
 * Metals and glowing materials are left alone. The night colour is remembered, so calls can be repeated.
 */
export function applyDaylight(root: Object3D, light: boolean): void {
  root.traverse((node) => {
    const mesh = node as Mesh;
    if (!mesh.isMesh) {
      return;
    }
    for (const material of Array.isArray(mesh.material) ? mesh.material : [mesh.material]) {
      if (!isPaintable(material)) {
        continue;
      }
      const night: Color = (material.userData['night'] ??= material.color.clone());
      material.color.copy(night);
      if (light) {
        night.getHSL(hsl, SRGBColorSpace);
        material.color.setHSL(hsl.h, hsl.s, 0.15 + hsl.l * (1.5 - hsl.s * 0.8), SRGBColorSpace);
      }
    }
  });
}
