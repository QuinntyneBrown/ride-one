import {
  cos,
  mix,
  modelScale,
  positionLocal,
  positionWorld,
  sin,
  texture,
  uniform,
  uv,
  vec3,
  vertexColor,
} from 'three/tsl';
import {
  CanvasTexture,
  DoubleSide,
  Group,
  MeshBasicMaterial,
  MeshBasicNodeMaterial,
  SRGBColorSpace,
  TextureLoader,
} from 'three/webgpu';
import type { Course } from './course';
import { ridgeMotion } from './independence-ridge';
import { valleyMotion } from './independence-wind';

/** The brown elevation board and the pale Continental Divide strip share a single texture. */
function summitSign(): CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 960;
  canvas.height = 630;
  const g = canvas.getContext('2d')!;
  const enamel = g.createLinearGradient(40, 0, 820, 490);
  enamel.addColorStop(0, '#674631');
  enamel.addColorStop(0.41, '#432719');
  enamel.addColorStop(1, '#281c13');
  // The historical board widens into two raised wings above a shallow notch.
  g.beginPath();
  g.moveTo(10, 54);
  g.quadraticCurveTo(1, 13, 43, 23);
  g.lineTo(480, 108);
  g.lineTo(917, 23);
  g.quadraticCurveTo(959, 13, 950, 54);
  g.lineTo(800, 595);
  g.quadraticCurveTo(797, 613, 777, 609);
  g.lineTo(480, 552);
  g.lineTo(183, 609);
  g.quadraticCurveTo(163, 613, 160, 595);
  g.closePath();
  g.fillStyle = enamel;
  g.fill();
  g.lineWidth = 8;
  g.strokeStyle = '#261e17';
  g.stroke();
  g.clip();
  const ivory = g.createLinearGradient(110, 360, 963, 571);
  ivory.addColorStop(0, '#e4dccc');
  ivory.addColorStop(0.54, '#fff8dc');
  ivory.addColorStop(1, '#c6bd9c');
  g.fillStyle = ivory;
  g.fillRect(0, 358, 960, 270);
  g.textAlign = 'center';
  // Tall lettering and a fine shadow stay legible across both graphics tiers.
  g.save();
  g.scale(1, 1.21);
  g.fillStyle = '#fff9df';
  g.font = 'bold 77px sans-serif';
  g.fillText('INDEPENDENCE  PASS', 480, 183, 792);
  g.font = 'bold 51px sans-serif';
  g.fillText('Elevation  12,095  feet', 480, 265, 647);
  g.fillStyle = '#2a1d15';
  g.font = 'bold 68px sans-serif';
  g.fillText('CONTINENTAL DIVIDE', 480, 393, 659);
  g.restore();
  for (const x of [255, 705]) {
    for (const y of [105, 382, 539]) {
      g.fillStyle = '#38261c';
      g.beginPath();
      g.arc(x, y, 8.2, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = '#bcada1';
      g.beginPath();
      g.arc(x - 1, y - 2, 4.5, 0, Math.PI * 2);
      g.fill();
    }
  }
  const map = new CanvasTexture(canvas);
  map.colorSpace = SRGBColorSpace;
  map.flipY = false;
  return map;
}

export async function independencePass(course: Course) {
  const root = new Group();
  const valley = valleyMotion(course, root);
  const ridge = ridgeMotion(course, root);
  let station = 0;
  const loader = new TextureLoader();
  const [atlas, range] = await Promise.all([
    loader.loadAsync('courses/independence-trees.webp'),
    loader.loadAsync('courses/independence-sawatch.webp'),
  ]);
  range.flipY = false;
  range.colorSpace = SRGBColorSpace;
  const skyline = new MeshBasicNodeMaterial({
    side: DoubleSide,
    transparent: true,
    depthWrite: false,
    fog: false,
  });
  const backdrop = texture(range, uv());
  skyline.colorNode = mix(backdrop.rgb, vec3(0.34, 0.46, 0.62), 0.09);
  skyline.opacityNode = backdrop.a;
  atlas.flipY = false;
  atlas.colorSpace = SRGBColorSpace;
  atlas.anisotropy = 4;
  const sign = summitSign();
  const face = new MeshBasicMaterial({ map: sign, alphaTest: 0.45, side: DoubleSide });
  const clock = uniform(0);
  const wind = uniform(0);
  const trees = new MeshBasicNodeMaterial({ side: DoubleSide, alphaTest: 0.5 });
  const leaves = texture(atlas, uv());
  trees.colorNode = leaves.rgb.mul(vertexColor().rgb).mul(vec3(1.09, 0.94, 0.73));
  trees.opacityNode = leaves.a;
  const crown = uv().y.oneMinus().clamp(0, 1);
  trees.positionNode = positionLocal.add(
    vec3(wind.mul(crown).mul(0.27), 0, wind.mul(crown).mul(0.09)).div(vec3(modelScale)),
  );
  const water = new MeshBasicNodeMaterial({ side: DoubleSide });
  const waves = sin(
    positionWorld.x
      .mul(0.61)
      .sub(clock.mul(1.54))
      .add(cos(positionWorld.z.mul(0.37))),
  );
  const eddy = sin(
    positionWorld.z.mul(4.7).add(positionWorld.x.mul(0.58)).add(clock.mul(1.42)),
  ).mul(cos(positionWorld.x.mul(2.3).add(positionWorld.z.mul(0.63)).add(clock.mul(2.95))));
  water.colorNode = vertexColor()
    .rgb.mul(waves.mul(0.28).add(1))
    .add(vec3(0.32, 0.44, 0.51).mul(eddy.max(0).pow(7)))
    .add(
      vec3(0.06, 0.1, 0.12).mul(
        cos(positionWorld.z.mul(0.32).sub(clock.mul(0.62)))
          .mul(waves)
          .max(0)
          .pow(4),
      ),
    );
  const ground = new MeshBasicNodeMaterial({ side: DoubleSide });
  const grain = sin(positionWorld.x.mul(0.72).add(sin(positionWorld.z.mul(0.98)))).mul(
    cos(positionWorld.z.mul(0.65)),
  );
  const fleck = sin(positionWorld.z.mul(12).add(sin(positionWorld.x.mul(16.8)))).mul(
    cos(positionWorld.x.mul(12.7).sub(positionWorld.z.mul(9.8))),
  );
  ground.colorNode = vertexColor().rgb.mul(grain.mul(0.09).add(0.96).add(fleck.mul(0.081)));
  const stone = new MeshBasicNodeMaterial({ side: DoubleSide });
  const bands = sin(
    positionWorld.y
      .mul(0.23)
      .add(sin(positionWorld.x.mul(0.052)))
      .add(cos(positionWorld.z.mul(0.08))),
  );
  stone.colorNode = vertexColor().rgb.mul(bands.mul(0.077).add(0.99));
  const snow = new MeshBasicNodeMaterial({ side: DoubleSide });
  snow.colorNode = mix(vertexColor().rgb, vec3(0.7, 0.8, 0.87), grain.mul(0.045).add(0.09));
  const lake = new MeshBasicNodeMaterial({ side: DoubleSide });
  const glint = uniform(0);
  // Broad ripples across the distant basins and a finer glint on the shallow tarn.
  const ripple = sin(
    positionWorld.x.mul(0.089).add(positionWorld.z.mul(0.028)).sub(clock.mul(0.57)),
  );
  const flicker = waves.mul(eddy).add(glint.mul(0.17)).max(0).pow(6);
  lake.colorNode = vertexColor()
    .rgb.mul(ripple.mul(0.16).add(1))
    .add(vec3(0.73, 0.91, 0.98).mul(flicker.mul(0.52)));
  return {
    root,
    materials: {
      SawatchSkyline: skyline,
      AspenGrove: trees,
      RoaringFork: water,
      DivideSign: face,
      SawatchGround: ground,
      SawatchRock: stone,
      PassSnow: snow,
      CabinLogs: stone,
      TwinLakes: lake,
    },
    update(seconds: number, metres: number) {
      root.visible = metres >= 0 && metres <= course.length;
      station = metres;
      valley.update(seconds, metres);
      ridge.update(seconds, metres);
      glint.value = Math.sin(seconds * 2.1);
      clock.value = seconds;
      wind.value = Math.sin(seconds * 1.11);
    },
    report(groups: Record<string, number>) {
      return {
        ...valley.report(station),
        ...ridge.report(),
        lakeGlint: groups['TwinLakes'] && station > 11600 && station < 12260 ? glint.value : null,
        leafSway: groups['AspenGrove'] ? wind.value : null,
        riverPhase: groups['RoaringFork'] ? clock.value : null,
      };
    },
    dispose() {
      root.removeFromParent();
      valley.dispose();
      ridge.dispose();
      atlas.dispose();
      range.dispose();
      skyline.dispose();
      sign.dispose();
      for (const material of [trees, water, face, ground, stone, snow, lake]) material.dispose();
    },
  };
}
