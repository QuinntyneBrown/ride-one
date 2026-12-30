import { mix, positionWorld, smoothstep, texture, vec2 } from 'three/tsl';
import {
  MeshStandardNodeMaterial,
  RepeatWrapping,
  SRGBColorSpace,
  type Texture,
} from 'three/webgpu';

/** Timber and cobbles repeat on the same physical surface on both crossings and the return. */
export function brooklynDeck(wood: Texture, cobbles: Texture) {
  for (const map of [wood, cobbles]) {
    map.colorSpace = SRGBColorSpace;
    map.wrapS = map.wrapT = RepeatWrapping;
  }
  const x = positionWorld.x;
  const board = texture(wood, vec2(positionWorld.z.div(5.5), x.div(3.2)));
  const stone = texture(cobbles, vec2(positionWorld.z.div(2.52), x.div(1.75)));
  const raised = smoothstep(515, 519, x).mul(smoothstep(2626, 2630, x).oneMinus());
  const material = new MeshStandardNodeMaterial({ roughness: 0.91 });
  material.colorNode = mix(stone.rgb, board.rgb, raised);
  return { material };
}
