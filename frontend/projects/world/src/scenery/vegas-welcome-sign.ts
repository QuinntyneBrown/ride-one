import type { CanvasTexture } from 'three/webgpu';
import { canvasTexture } from './world-kit';

/** The Welcome sign's diamond: white board, bulbs round its edge, and its lettering. */
export function welcomeTexture(): CanvasTexture {
  return canvasTexture(512, 380, (g) => {
    g.clearRect(0, 0, 512, 380);
    g.fillStyle = '#f4f1e8';
    g.beginPath();
    g.moveTo(256, 6);
    g.lineTo(506, 190);
    g.lineTo(256, 374);
    g.lineTo(6, 190);
    g.closePath();
    g.fill();
    g.fillStyle = '#ffd23f';
    for (let k = 0; k < 40; k++) {
      const u = k / 40;
      const corners = [
        [256, 18],
        [490, 190],
        [256, 362],
        [22, 190],
      ];
      const seg = Math.floor(u * 4);
      const f = u * 4 - seg;
      const [ax, ay] = corners[seg]!;
      const [bx, by] = corners[(seg + 1) % 4]!;
      g.beginPath();
      g.arc(ax! + (bx! - ax!) * f, ay! + (by! - ay!) * f, 5, 0, Math.PI * 2);
      g.fill();
    }
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillStyle = '#1b3a8a';
    g.font = 'bold 30px serif';
    g.fillText('WELCOME', 256, 110);
    g.fillStyle = '#1b3a8a';
    g.font = 'italic bold 30px serif';
    g.fillText('to Fabulous', 256, 158);
    g.fillStyle = '#ce1126';
    g.font = 'bold 74px serif';
    g.fillText('LAS VEGAS', 256, 222);
    g.fillStyle = '#1b3a8a';
    g.font = 'bold 30px serif';
    g.fillText('NEVADA', 256, 286);
  });
}

/** The boulevard approaches the sign from the south. The upper left star
 * sits between the two blue uprights and the seven letters sit on coins. */
export function medianWelcome(): CanvasTexture {
  return canvasTexture(1024, 768, (g) => {
    const bulb = (x: number, y: number, r: number, paint: string) => {
      g.fillStyle = paint;
      g.beginPath();
      g.arc(x, y, r, 0, Math.PI * 2);
      g.fill();
    };
    const outline = new Path2D();
    outline.moveTo(512, 236);
    outline.lineTo(916, 403);
    outline.bezierCurveTo(1028, 448, 1028, 535, 916, 580);
    outline.lineTo(512, 750);
    outline.lineTo(108, 580);
    outline.bezierCurveTo(-4, 535, -4, 448, 108, 403);
    outline.closePath();
    g.fillStyle = '#fff8de';
    g.lineWidth = 22;
    g.strokeStyle = '#ba4914';
    g.stroke(outline);
    g.fill(outline);
    g.shadowColor = '#ff8a11';
    g.shadowBlur = 12;
    for (const sign of [-1, 1]) {
      for (let i = 0; i < 17; i++) {
        const y = 222 + 0.427 * i * 25;
        bulb(512 + sign * i * 25, y, 6, '#fff194');
        bulb(512 + sign * i * 25, 986 - y, 6, '#fff194');
      }
      for (let i = -5; i <= 5; i++) {
        const a = (i * Math.PI) / 13;
        bulb(512 + sign * (365 + 125 * Math.cos(a)), 492 + 110 * Math.sin(a), 6, '#fff194');
      }
    }
    g.shadowBlur = 0;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    for (const [i, c] of Array.from('WELCOME').entries()) {
      const x = 202 + 103 * i;
      bulb(x, 343, 54, '#ffbd65');
      bulb(x, 343, 49, '#fff8ed');
      g.fillStyle = '#ef3216';
      g.font = 'bold 71px sans-serif';
      g.fillText(c, x, 347);
    }
    g.fillStyle = '#0282a1';
    g.font = 'italic bold 75px Georgia, serif';
    g.fillText('to Fabulous', 512, 424, 610);
    g.fillStyle = '#e52415';
    g.font = '900 138px Arial, sans-serif';
    g.fillText('LAS VEGAS', 512, 533, 765);
    g.fillStyle = '#134387';
    g.font = 'bold 46px sans-serif';
    g.fillText('N E V A D A', 512, 631, 356);
    g.beginPath();
    for (let i = 0; i < 16; i++) {
      const r = i % 2 === 0 ? (i % 4 === 0 ? 145 : 100) : 37;
      const a = (i * Math.PI) / 8;
      g.lineTo(355 + Math.cos(a) * r, 157 + Math.sin(a) * r);
    }
    g.closePath();
    g.shadowColor = '#ff4012';
    g.shadowBlur = 18;
    g.strokeStyle = '#ffc92d';
    g.lineWidth = 10;
    g.fillStyle = '#eb2800';
    g.stroke();
    g.fill();
    bulb(355, 157, 18, '#fffba4');
  });
}
