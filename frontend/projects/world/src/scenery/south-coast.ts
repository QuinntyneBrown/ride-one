import {
  cameraPosition,
  cos,
  mix,
  modelScale,
  positionLocal,
  positionWorld,
  sin,
  texture,
  uniform,
  vec2,
  vec3,
  vertexColor,
  uv,
} from 'three/tsl';
import {
  DoubleSide,
  SRGBColorSpace,
  MeshBasicNodeMaterial,
  RepeatWrapping,
  TextureLoader,
  Vector4,
} from 'three/webgpu';

function grazingPitch(seconds: number, rate: number) {
  // The reduced-motion clock stays at zero, with muzzles in the grass.
  return -0.4 - 0.49 * Math.cos(seconds * rate);
}

export function southCoast() {
  const grit = new TextureLoader().load('courses/iceland-basalt-grain.webp');
  grit.wrapS = grit.wrapT = RepeatWrapping;
  grit.anisotropy = 4;
  const clock = uniform(0);
  const pitch = uniform(new Vector4());
  const drift = uniform(0);
  const swells = uniform(new Vector4());
  const material = () => new MeshBasicNodeMaterial({ side: DoubleSide });
  const horizon = new TextureLoader().load('courses/iceland-vatnajokull.webp');
  horizon.flipY = false;
  horizon.colorSpace = SRGBColorSpace;
  const cap = new MeshBasicNodeMaterial({
    side: DoubleSide,
    transparent: true,
    depthWrite: false,
    fog: false,
  });
  const plate = texture(horizon, uv());
  cap.colorNode = mix(plate.rgb, vec3(0.43, 0.5, 0.53), 0.12);
  const edges = uv().x.smoothstep(0, 0.16).mul(uv().x.oneMinus().smoothstep(0, 0.16));
  const distance = positionWorld.sub(cameraPosition).length();
  cap.opacityNode = plate.a.mul(edges).mul(distance.smoothstep(4600, 7600).oneMinus());
  const land = material();
  const basalt = material();
  const glacier = material();
  const falls = material();
  const water = material();
  const ice = material();
  const stock = material();
  const planar = positionWorld.xz.add(vec2(positionWorld.y.mul(0.38), positionWorld.y.mul(0.52)));
  const ground = texture(grit, planar.mul(0.21));
  const distant = texture(grit, planar.mul(0.018));
  land.colorNode = vertexColor()
    .rgb.mul(ground.r.mul(1.03).add(0.5))
    .mul(distant.g.mul(0.81).add(0.61));
  basalt.colorNode = vertexColor()
    .rgb.mul(ground.b.mul(1.17).add(0.43))
    .mul(distant.g.mul(1.14).add(0.4));
  glacier.colorNode = vertexColor().rgb.mul(ground.g.mul(0.32).add(0.83));
  const streaming = texture(
    grit,
    vec2(
      positionWorld.z.mul(0.13).add(positionWorld.x.mul(0.085)),
      positionWorld.y.mul(0.051).add(clock.mul(0.38)),
    ),
  );
  falls.colorNode = mix(vec3(0.32, 0.53, 0.57), vertexColor().rgb, streaming.g.mul(0.73).add(0.27));
  const ripples = sin(
    positionWorld.x
      .mul(0.29)
      .add(clock.mul(0.69))
      .add(sin(positionWorld.z.mul(0.23))),
  );
  water.colorNode = vertexColor()
    .rgb.mul(ripples.mul(0.1).add(1))
    .add(
      vec3(0.15, 0.17, 0.16).mul(
        cos(positionWorld.z.mul(0.32).sub(clock.mul(0.47)))
          .mul(ripples)
          .max(0)
          .pow(7),
      ),
    );
  // The position within a UV band is relative to a single block's
  // waterline. Rotate that whole block, including its submerged foot.
  const band = uv().x.mul(4);
  const heave = band
    .lessThan(2)
    .select(
      band.lessThan(1).select(swells.x, swells.y),
      band.lessThan(3).select(swells.z, swells.w),
    );
  const x = band.fract().sub(0.5).mul(32);
  const y = uv().y.sub(0.5).mul(32);
  const roll = heave.mul(0.115);
  const dx = x.mul(cos(roll).sub(1)).sub(y.mul(sin(roll)));
  const dy = y.mul(cos(roll).sub(1)).add(x.mul(sin(roll)));
  ice.positionNode = positionLocal.add(
    vec3(drift.mul(0.63).add(dx), heave.add(dy), drift.mul(0.21)).div(vec3(modelScale)),
  );
  ice.colorNode = vertexColor().rgb.mul(ground.g.mul(0.37).add(0.84));
  // UV cells select one of eight bearings and four grazing rhythms.
  // Within a cell the coordinates are the signed distances from the withers.
  // Fixed vertices use the cell centre, which cancels the entire displacement.
  const u = uv().x.mul(8);
  const v = uv().y.mul(4);
  const yaw = u.floor().mul(Math.PI / 4);
  const angle = v
    .lessThan(2)
    .select(v.lessThan(1).select(pitch.x, pitch.y), v.lessThan(3).select(pitch.z, pitch.w));
  const along = u.fract().sub(0.5).mul(4);
  const above = v.fract().sub(0.5).mul(4);
  const reach = along.mul(cos(angle).sub(1)).sub(above.mul(sin(angle)));
  const lift = above.mul(cos(angle).sub(1)).add(along.mul(sin(angle)));
  stock.positionNode = positionLocal.add(
    vec3(cos(yaw).mul(reach), lift, sin(yaw).mul(reach).negate()).div(vec3(modelScale)),
  );
  stock.colorNode = vertexColor().rgb;
  return {
    materials: {
      IceCap: cap,
      IcelandLand: land,
      Basalt: basalt,
      Glacier: glacier,
      Falls: falls,
      GlacialWater: water,
      Icebergs: ice,
      Grazers: stock,
    },
    update(seconds: number) {
      clock.value = seconds;
      pitch.value.set(
        grazingPitch(seconds, 0.71),
        grazingPitch(seconds, 0.49),
        grazingPitch(seconds, 0.92),
        grazingPitch(seconds, 0.37),
      );
      drift.value = Math.sin(seconds * 0.22);
      swells.value.set(
        0.108 * Math.sin(0.86 * seconds),
        -0.081 * Math.sin(0.53 * seconds),
        0.071 * Math.sin(0.64 * seconds),
        -0.135 * Math.sin(1.13 * seconds),
      );
    },
    report(groups: Record<string, number>) {
      return {
        fallsPhase: groups['Falls'] ? clock.value : null,
        grazingAngle: groups['Grazers'] ? pitch.value.x : null,
        iceShift: groups['Icebergs'] ? drift.value : null,
        iceRise: groups['Icebergs'] ? swells.value.x : null,
        nextIceRise: groups['Icebergs'] ? swells.value.y : null,
      };
    },
    dispose() {
      horizon.dispose();
      cap.dispose();
      grit.dispose();
      for (const item of [land, basalt, glacier, falls, water, ice, stock]) item.dispose();
    },
  };
}
