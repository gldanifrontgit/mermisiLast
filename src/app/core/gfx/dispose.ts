import { Material, Mesh, Object3D, Scene, ShaderMaterial, Texture } from 'three';

export function disposeMaterial(material: Material): void {
  for (const value of Object.values(material)) {
    if (value instanceof Texture) {
      value.dispose();
    }
  }
  if (material instanceof ShaderMaterial) {
    for (const uniform of Object.values(material.uniforms)) {
      if (uniform?.value instanceof Texture) {
        uniform.value.dispose();
      }
    }
  }
  material.dispose();
}

export function disposeObject(root: Object3D): void {
  root.traverse((node) => {
    const mesh = node as Mesh;
    if (mesh.geometry) {
      mesh.geometry.dispose();
    }
    const material = mesh.material as Material | Material[] | undefined;
    if (Array.isArray(material)) {
      material.forEach(disposeMaterial);
    } else if (material) {
      disposeMaterial(material);
    }
  });
  if (root instanceof Scene) {
    if (root.background instanceof Texture) {
      root.background.dispose();
    }
    if (root.environment instanceof Texture) {
      root.environment.dispose();
    }
  }
}
