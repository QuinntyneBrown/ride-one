import { CanvasTexture, SRGBColorSpace } from 'three/webgpu';

function painted(width: number, height: number, draw: (ctx: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  draw(canvas.getContext('2d')!);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.flipY = false;
  return texture;
}

// Four independent swathes share a single alpha-tested material. The high pink
// flowers open from the foot of the raceme, leaving tiny buds at its tip.
export function summerHerbs() {
  let seed = 727;
  const random = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
  return painted(2048, 512, (ctx) => {
    function oval(x: number, y: number, w: number, h: number, angle: number, fill: string) {
      ctx.beginPath();
      ctx.ellipse(x, y, w, h, angle, 0, 2 * Math.PI);
      ctx.fillStyle = fill;
      ctx.fill();
    }
    for (let tile = 0; tile < 4; tile++) {
      for (let j = 0; j < 165; j++) {
        const x = 48 + 414 * random(),
          top = 234 + 228 * random();
        const tip = x + 80 * random() - 40;
        ctx.fillStyle = ['#1c4814', '#43731c', '#81a132', '#213822', '#a0a234'][j % 5]!;
        ctx.beginPath();
        ctx.moveTo(x - 6, 512);
        ctx.quadraticCurveTo(x - 5, top + 58, tip, top);
        ctx.quadraticCurveTo(x + 5, top + 68, x + 6, 512);
        ctx.fill();
      }
      for (let j = 0; j < 22; j++) {
        const tall = j < [8, 1, 11, 3][tile]!;
        const x = 45 + 422 * random(),
          top = tall ? 30 + 163 * random() : 235 + 148 * random();
        const lean = random() * 30 - 15;
        ctx.strokeStyle = '#608633';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(x - lean, 509);
        ctx.lineTo(x, top);
        ctx.stroke();
        if (tall) {
          for (let n = 0; n < 15; n++) {
            const k = n % 2 ? 1 : -1,
              y = top + n * 9;
            oval(x + 6 * k, y, 4 + n * 0.7, 5 + n * 0.72, k * 0.38, n % 3 ? '#e60769' : '#ff4bb8');
            oval(x + 8 * k, y, 3, 4, 0, '#ff7bc5');
          }
          for (let n = 0; n < 9; n++) {
            const k = n % 2 ? 1 : -1;
            oval(x + 17 * k, top + 144 + n * 18, 25, 6, -0.62 * k, '#4f8426');
          }
        } else {
          for (let n = 0; n < 10; n++) {
            const t = (n * Math.PI) / 5;
            oval(x + 12 * Math.cos(t), top + 12 * Math.sin(t), 9, 5, t, '#fffde5');
          }
          oval(x, top, 8, 7, 0, '#ffba00');
        }
      }
      ctx.translate(512, 0);
    }
  });
}

// Each square matches one tile in valais.py. The signs and flags have cut-out
// silhouettes so they can share the same two-sided, depth-writing material.
export function villagePaint() {
  return painted(2048, 2048, (ctx) => {
    function tile(index: number, draw: () => void) {
      ctx.save();
      ctx.translate((index % 4) * 512, Math.floor(index / 4) * 512);
      ctx.beginPath();
      ctx.rect(0, 0, 512, 512);
      ctx.clip();
      draw();
      ctx.restore();
    }
    function label(name: string, x: number, y: number, size: number, width: number, ink: string) {
      ctx.font = 'bold ' + size + 'px Arial, sans-serif';
      ctx.textBaseline = 'middle';
      ctx.textAlign = 'center';
      ctx.fillStyle = ink;
      ctx.fillText(name, x, y, width);
    }
    const red = '#e50818',
      paper = '#fffdfa',
      ink = '#18191c';
    tile(0, () => {
      ctx.fillStyle = red;
      ctx.fillRect(0, 0, 512, 512);
      ctx.fillStyle = paper;
      ctx.fillRect(96, 208, 320, 96);
      ctx.fillRect(208, 96, 96, 320);
    });
    tile(1, () => {
      for (let half = 0; half < 2; half++) {
        ctx.save();
        ctx.beginPath();
        ctx.rect(256 * half, 0, 256, 512);
        ctx.clip();
        ctx.fillStyle = half ? red : paper;
        ctx.fillRect(0, 0, 512, 512);
        ctx.fillStyle = half ? paper : red;
        for (const x of [107, 256, 405]) {
          const n = x === 256 ? 5 : 4;
          for (let i = 0; i < n; i++) {
            const y = 256 + (i - (n - 1) / 2) * 96;
            ctx.beginPath();
            for (let j = 0; j < 10; j++) {
              const a = (j * Math.PI) / 5,
                r = j % 2 ? 18 : 43;
              ctx.lineTo(x + r * Math.sin(a), y - r * Math.cos(a));
            }
            ctx.fill();
          }
        }
        ctx.restore();
      }
    });
    tile(2, () => {
      // Hanging geraniums, with foliage below the rim and two-tone petals.
      for (let i = 0; i < 216; i++) {
        const x = 25 + ((i * 173) % 465),
          y = 109 + Math.sin(x / 23) * 32 + ((i * 281) % 205);
        ctx.fillStyle = ['#426321', '#6d9630', '#334c1f', '#55731e'][i % 4]!;
        ctx.beginPath();
        ctx.arc(x, y, 22 + (i % 11), 0, 2 * Math.PI);
        ctx.fill();
      }
      for (let i = 0; i < 59; i++) {
        const x = 27 + ((i * 173) % 458),
          y = 86 + Math.sin(x / 23) * 35 + ((i * 281) % 188) + 137 * Math.pow(Math.cos(x / 43), 8);
        for (let j = 0; j < 7; j++) {
          const a = (j * 2 * Math.PI) / 7;
          ctx.fillStyle = j < 4 ? ['#d70916', '#ff2040', '#db0024'][i % 3]! : '#ff493c';
          ctx.beginPath();
          ctx.arc(x + Math.cos(a) * 12, y + Math.sin(a) * 18, 11, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    });
    tile(3, () => {
      ctx.fillStyle = '#fdd109';
      ctx.fillRect(0, 0, 512, 512);
      ctx.fillStyle = red;
      ctx.fillRect(0, 169, 512, 28);
      label('POSTAUTO', 256, 85, 70, 432, ink);
      label('Grimentz', 256, 306, 114, 454, ink);
      label('452   Sierre', 256, 430, 72, 410, ink);
    });
    [
      'Verbier',
      'Le Levron',
      'Grimentz',
      'Bendolla',
      'Sorebois',
      'Zinal',
      'Evolène',
      'Les Haudères',
      'Moiry',
      'Vissoie',
      'Sion',
      'Clavau',
    ].forEach((name, i) => {
      tile(4 + i, () => {
        const shift = i % 2 ? 1 : 0;
        ctx.save();
        if (shift) {
          ctx.translate(512, 0);
          ctx.scale(-1, 1);
        }
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(442, 0);
        ctx.lineTo(512, 256);
        ctx.lineTo(442, 512);
        ctx.lineTo(0, 512);
        ctx.closePath();
        ctx.fillStyle = '#ffd217';
        ctx.fill();
        ctx.clip();
        if ([3, 4, 8].includes(i)) {
          ctx.fillStyle = paper;
          ctx.fillRect(422, 0, 90, 512);
          ctx.fillStyle = red;
          ctx.fillRect(422, 166, 90, 180);
        }
        ctx.restore();
        label(name, shift ? 297 : 215, 254, 251, 384, ink);
      });
    });
  });
}

export function destinationBoard() {
  return painted(768, 128, (ctx) => {
    ctx.fillStyle = '#0c1213';
    ctx.fillRect(0, 0, 768, 128);
    ctx.fillStyle = '#ffbe2f';
    ctx.font = 'bold 102px monospace';
    ctx.fillText('452 Grimentz', 15, 98, 742);
  });
}
