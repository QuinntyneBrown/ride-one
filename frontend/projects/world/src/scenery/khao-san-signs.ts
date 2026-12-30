import { canvasTexture } from './world-kit';

// One texture for the street. Shape each line as a whole so that Thai marks
// stay with their base letters, even on the small district nameplate.
const boards = [
  ['เกสต์เฮาส์', 'GUEST HOUSE', '#086659', '#fff1c6'],
  ['กาแฟ', 'COFFEE', '#381849', '#ff82c8'],
  ['มะม่วง', 'MANGO', '#4d2519', '#ffcc41'],
  ['ผัดไทย', 'PAD THAI', '#ab1c26', '#fffbeb'],
  ['ดนตรีสด', 'LIVE MUSIC', '#09265a', '#56fbff'],
  ['แลกเงิน', 'EXCHANGE', '#21459a', '#ffd95a'],
  ['ถนนข้าวสาร', 'Thanon Khao San', '#14479f', '#fffef9'],
  ['THAILAND', 'KHAO SAN', '#fff8ed', '#181c21'],
  ['SONGKRAN', 'สงกรานต์   •   KHAO SAN ROAD', '#0f435d', '#ffdf71'],
  ['สงกรานต์', 'KHAO SAN   •   BANGKOK', '#371657', '#61faf9'],
  ['วัดชนะสงคราม', 'ราชวรมหาวิหาร', '#761522', '#ffdc81'],
  ['ตุ๊กตุ๊ก', 'TUK-TUK', '#143270', '#ffde62'],
  ['อาหารไทย', 'THAI FOOD', '#872542', '#ffc783'],
  ['น้ำผลไม้ปั่น', 'FRUIT SHAKES', '#ffd449', '#49211d'],
  ['ทางเข้า', 'ENTRANCE', '#007354', '#ffffff'],
  ['เขตพระนคร', '', '#006763', '#f5ffff'],
] as const;

export function streetSigns() {
  const atlas = canvasTexture(2048, 1024, (g) => {
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    boards.forEach(([thai, english, bg, fg], i) => {
      g.save();
      g.translate(512 * (i % 4) + 256, 256 * Math.floor(i / 4) + 128);
      const text = (s: string, y: number, size: number, width = 454) => {
        g.font = 'bold ' + size + 'px Tahoma, sans-serif';
        g.fillText(s, 0, y, width);
      };
      const gate = i === 8 || i === 9;
      const oval = i === 1 || i === 4;
      g.beginPath();
      if (oval) g.ellipse(0, 0, 245, 117, 0, 0, Math.PI * 2);
      else g.roundRect(-248, -121, 496, 242, gate ? 40 : 5);
      g.fillStyle = bg;
      g.fill();
      g.fillStyle = fg;
      if (i === 7) {
        // The white marker has a gabled top and much narrower aspect ratio.
        text(thai, -93, 37);
        text('0', -19, 120, 225);
        text('Km.', 41, 30);
        text(english, 88, 40);
      } else if (i === 15) text(thai, 0, 115);
      else {
        g.strokeStyle = i === 6 ? '#0d202b' : fg;
        g.lineWidth = i === 6 ? 15 : 7;
        g.stroke();
        if (gate || oval) {
          g.shadowColor = fg;
          g.shadowBlur = 9;
        }
        if (gate) {
          for (const side of [-1, 1]) {
            g.save();
            g.translate(216 * side, -32);
            for (let j = 0; j < 7; j++) {
              g.rotate((Math.PI * 2) / 7);
              g.beginPath();
              g.ellipse(0, 23, 6, 17, 0, 0, 2 * Math.PI);
              g.fillStyle = '#ff749c';
              g.fill();
            }
            g.restore();
          }
        }
        g.fillStyle = fg;
        text(thai, gate ? -33 : -38, gate ? 123 : 86, gate ? 365 : oval ? 321 : 456);
        if (gate) g.fillStyle = '#fffcf3';
        text(english, gate ? 72 : 52, gate ? 47 : i === 6 ? 60 : 65, oval ? 331 : 442);
      }
      g.restore();
    });
  });
  atlas.flipY = false;
  return atlas;
}
