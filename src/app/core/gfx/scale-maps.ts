import { CanvasTexture, RepeatWrapping, SRGBColorSpace, Texture } from 'three';
import { getScaleTiles } from './scale-texture';

export function createScaleTextures(repeatX: number, repeatY: number): { map: Texture; normalMap: Texture } {
  const tiles = getScaleTiles();
  const map = new CanvasTexture(tiles.albedo);
  map.colorSpace = SRGBColorSpace;
  const normalMap = new CanvasTexture(tiles.normal);
  for (const texture of [map, normalMap]) {
    texture.wrapS = RepeatWrapping;
    texture.wrapT = RepeatWrapping;
    texture.repeat.set(repeatX, repeatY);
    texture.anisotropy = 4;
  }
  return { map, normalMap };
}
