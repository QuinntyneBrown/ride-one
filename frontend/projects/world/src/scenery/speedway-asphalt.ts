import { mix, positionWorld, smoothstep, texture, vertexColor } from 'three/tsl';
import {
  MeshStandardNodeMaterial,
  RepeatWrapping,
  type DataTexture,
  type Texture,
} from 'three/webgpu';

/** The same piece of track keeps its grain on each lap, including across the finish. */
export function speedwayAsphalt(tile: Texture) {
  tile.wrapS = tile.wrapT = RepeatWrapping;
  return (detail: DataTexture): MeshStandardNodeMaterial => {
    const ground = new MeshStandardNodeMaterial({ roughness: 0.88 });
    const place = positionWorld.xz;
    const colour = vertexColor().rgb;
    // The staggered clay quads in brickyard.py have a warm red tint. Keep their
    // grain finer and quieter than the cool asphalt, with the same two samples.
    const clay = smoothstep(0.08, 0.16, colour.r.sub(colour.b));
    const aggregate = texture(tile, place.mul(mix(0.27, 0.63, clay))).g.sub(0.5);
    const scuff = texture(detail, place.mul(0.104)).g;
    ground.colorNode = colour
      .mul(aggregate.mul(mix(1.65, 0.65, clay)).add(1))
      .mul(scuff.mul(0.08).add(0.96));
    return ground;
  };
}
