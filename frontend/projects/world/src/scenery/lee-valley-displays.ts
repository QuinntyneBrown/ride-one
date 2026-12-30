import {
  CanvasTexture,
  Color,
  Group,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  SRGBColorSpace,
  type Texture,
} from 'three/webgpu';

/** The arena LEDs and glazed roof panels share one 2 × 4 atlas with the hoardings. */
export function arenaPanels(banners: Texture): CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 2048;
  canvas.height = 512;
  const g = canvas.getContext('2d')!;
  for (let tile = 0; tile < 8; tile++) {
    g.save();
    g.translate((tile % 2) * 1024, Math.floor(tile / 2) * 128);
    g.beginPath();
    g.rect(0, 0, 1024, 128);
    g.clip();
    if (tile < 6) {
      const team = tile > 3;
      const bg = g.createLinearGradient(0, 0, 1024, 100);
      bg.addColorStop(0, team ? '#610328' : '#061539');
      bg.addColorStop(1, team ? '#700323' : '#11276a');
      g.fillStyle = bg;
      g.fillRect(0, 0, 1024, 128);
      if (team) {
        g.fillStyle = '#ffffff';
        g.font = 'italic 800 66px sans-serif';
        g.fillText(tile === 4 ? 'TEAM   A' : 'TEAM   B', 316, 86);
      } else {
        // Use the original venue names in a luminous band between the chevrons.
        const image = banners.image as HTMLImageElement;
        g.globalAlpha = tile === 1 ? 0.53 : 0.86;
        g.drawImage(
          image,
          (tile * image.width) / 4,
          0,
          image.width / 4,
          image.height,
          214,
          7,
          596,
          114,
        );
        g.globalAlpha = 1;
      }
      for (const offset of [-36, 830]) {
        for (const [i, colour] of ['#092c7f', '#0067af', '#c27810', '#7e1639'].entries()) {
          const x = offset + 53 * i;
          g.fillStyle = colour;
          g.beginPath();
          g.moveTo(x, 0);
          g.lineTo(x + 49, 0);
          g.lineTo(x + 103, 128);
          g.lineTo(x + 54, 128);
          g.fill();
        }
      }
      g.fillStyle = team ? '#ef3553' : '#0066b0';
      g.fillRect(0, 0, 1024, 11);
      g.fillRect(0, 117, 1024, 11);
    } else {
      const sky = g.createLinearGradient(0, 0, 0, 128);
      const colours =
        tile === 6
          ? ['#244673', '#89b8cf', '#5d738a', '#304d62', '#17244c']
          : ['#d7b995', '#fff6d3', '#fffdf4', '#fff8e2', '#d4c09d'];
      colours.forEach((colour, i) => sky.addColorStop(i / 4, colour));
      g.fillStyle = sky;
      g.fillRect(0, 0, 1024, 128);
      g.fillStyle = tile === 6 ? '#314860' : '#b09371';
      for (let x = 0; x < 1024; x += tile === 6 ? 128 : 256) g.fillRect(x, 0, 8, 128);
    }
    g.restore();
  }
  const texture = new CanvasTexture(canvas);
  texture.flipY = false;
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

/** Four corner screens and the three-sided counter share one clock and one texture upload. */
export class LeeValleyDisplays {
  readonly screens = new Group();
  readonly counter = new Group();
  private readonly canvas = document.createElement('canvas');
  private readonly texture = new CanvasTexture(this.canvas);
  private readonly material = new MeshBasicMaterial({
    map: this.texture,
    color: new Color(1.59, 1.59, 1.59),
    toneMapped: false,
  });
  private readonly screen = new PlaneGeometry(5.71, 3.17);
  private readonly digits = new PlaneGeometry(0.84, 0.5);
  private lastSecond = -1;
  private lastLap = -1;

  constructor() {
    this.canvas.width = 512;
    this.canvas.height = 512;
    this.texture.colorSpace = SRGBColorSpace;
    const top = this.screen.attributes['uv']!;
    const base = this.digits.attributes['uv']!;
    for (let i = 0; i < 4; i++) {
      top.setY(i, 1 - ((1 - top.getY(i)) * 284) / 512);
      base.setY(i, (base.getY(i) * 220) / 512);
    }
    for (const x of [-44, 44]) {
      for (const z of [-21, 21]) {
        const corner = new Mesh(this.screen, this.material);
        corner.position.set(x, 10, z);
        corner.lookAt(0, 10, 0);
        this.screens.add(corner);
      }
    }
    for (let i = 0; i < 3; i++) {
      const panel = new Mesh(this.digits, this.material);
      const angle = (i * Math.PI * 2) / 3;
      panel.position.set(0.243 * Math.sin(angle), 0, 0.243 * Math.cos(angle));
      panel.rotation.y = angle;
      this.counter.add(panel);
    }
  }

  update(metres: number, seconds: number) {
    const lap = 1 + Math.floor(Math.max(0, metres) / 250);
    const second = Math.floor(Math.max(0, seconds));
    if (lap === this.lastLap && second === this.lastSecond) return;
    this.lastLap = lap;
    this.lastSecond = second;
    const g = this.canvas.getContext('2d')!;
    const clock = Math.floor(second / 60) + ':' + String(second % 60).padStart(2, '0');
    g.fillStyle = '#081535';
    g.fillRect(0, 0, 512, 512);
    g.fillStyle = '#14e4ff';
    g.fillRect(0, 0, 512, 61);
    g.fillStyle = '#081535';
    g.font = '900 45px sans-serif';
    g.fillText('LEE VALLEY', 21, 47);
    g.fillStyle = '#fff';
    g.font = 'bold 36px sans-serif';
    g.fillText('LAP', 25, 115);
    g.fillText('TIME', 211, 115);
    g.font = 'bold 104px monospace';
    g.fillText(clock, 208, 215, 277);
    g.fillStyle = '#09adc8';
    g.fillRect(0, 241, 512, 43);
    g.fillStyle = '#fff';
    g.font = 'bold 33px sans-serif';
    g.fillText('LONDON    /    250 m', 99, 274);
    g.fillStyle = '#e02348';
    g.fillRect(0, 284, 512, 228);
    g.fillStyle = '#121323';
    g.fillRect(19, 300, 474, 198);
    g.fillStyle = '#ff6b00';
    g.font = 'bold 114px monospace';
    g.fillText(String(lap), 23, 215);
    g.font = '900 232px monospace';
    const counter = String(lap).padStart(2, '0');
    g.strokeStyle = g.fillStyle;
    g.lineWidth = 9;
    g.strokeText(counter, 111, 481);
    g.fillText(counter, 111, 481);
    this.texture.needsUpdate = true;
  }

  dispose() {
    this.screens.clear();
    this.counter.clear();
    this.texture.dispose();
    this.material.dispose();
    this.screen.dispose();
    this.digits.dispose();
  }
}
