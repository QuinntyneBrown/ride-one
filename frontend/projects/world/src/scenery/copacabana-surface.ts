import { positionWorld, texture, vertexColor } from 'three/tsl';
import {
  MeshStandardNodeMaterial,
  RepeatWrapping,
  type DataTexture,
  type Texture,
} from 'three/webgpu';

/** Modulates the Copacabana wave mosaic promenade and coastal tarmac without shifting vertex colours. */
export function copacabanaSurface(tile: Texture) {
  tile.wrapS = tile.wrapT = RepeatWrapping;
  return (detail: DataTexture): MeshStandardNodeMaterial => {
    const ground = new MeshStandardNodeMaterial({ roughness: 0.86 });
    const place = positionWorld.xz;
    const colour = vertexColor().rgb;
    const grain = texture(tile, place.mul(0.42)).g.sub(0.5);
    const scuff = texture(detail, place.mul(0.11)).g;
    ground.colorNode = colour.mul(grain.mul(0.72).add(1)).mul(scuff.mul(0.08).add(0.96));
    return ground;
  };
}
