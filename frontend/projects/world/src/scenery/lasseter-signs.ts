import { canvasTexture } from './world-kit';

// The tile numbers correspond to Plot.label and Lasseter.foliage in outback.py.
// Coordinates within each tile run from 0 to 384.
function tiles(rows: number, paint: (g: CanvasRenderingContext2D, index: number) => void) {
  const atlas = canvasTexture(1536, rows * 384, (g) => {
    for (let i = 0; i < 4 * rows; i++) {
      g.save();
      g.translate((i % 4) * 384, Math.floor(i / 4) * 384);
      g.beginPath();
      g.rect(0, 0, 384, 384);
      g.clip();
      paint(g, i);
      g.restore();
    }
  });
  atlas.flipY = false;
  return atlas;
}

const roo = [
  19, 313, 87, 294, 168, 201, 202, 167, 248, 159, 283, 130, 278, 69, 275, 25, 300, 62, 312, 22, 310,
  74, 354, 97, 347, 114, 309, 113, 289, 190, 318, 225, 316, 242, 286, 218, 268, 236, 201, 259, 190,
  292, 250, 344, 285, 352, 263, 362, 157, 307, 155, 272, 89, 309,
];

export function lasseterSigns() {
  return tiles(6, (g, i) => {
    const gold = '#ffca19',
      cream = '#fff6d6',
      ink = '#231f1d',
      red = '#c83119',
      brown = '#693922',
      blue = '#054493';
    const fill = (c: string, x = 0, y = 0, w = 384, h = 384) => {
      g.fillStyle = c;
      g.fillRect(x, y, w, h);
    };
    const shape = (c: string, ...points: number[]) => {
      g.beginPath();
      for (let j = 0; j < points.length; j += 2) g.lineTo(points[j]!, points[j + 1]!);
      g.closePath();
      g.fillStyle = c;
      g.fill();
    };
    const words = (t: string, y: number, px: number, c: string, width = 350, x = 192) => {
      g.font = '900 ' + px + 'px Arial, sans-serif';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillStyle = c;
      g.fillText(t, x, y, width);
    };
    const edge = (c: string, b = 9) => {
      g.strokeStyle = c;
      g.lineWidth = b;
      g.strokeRect(12, 12, 360, 360);
    };
    if (i < 3) {
      fill(i ? red : gold);
      words(['ERLDUNDA', 'SHOP', 'BAR'][i]!, 202, 289, i ? cream : ink);
    } else if (i === 3) {
      fill('#653929');
      for (let j = 18; j < 384; j += 63) fill('#462415', 0, j, 384, 8);
      edge('#d89251', 5);
      words('ERLDUNDA', 94, 104, gold);
      words('ROADHOUSE', 205, 83, cream);
      words('FUEL   •   MEALS   •   ROOMS', 323, 52, cream);
    } else if (i === 4) {
      shape('#7c381f', ...roo);
      shape('#c06630', 91, 297, 209, 181, 253, 177, 282, 149, 260, 201, 193, 196, 148, 251);
      fill(cream, 310, 83, 6, 6);
    } else if (i === 5) {
      fill('#65abc5');
      fill('#c5572e', 0, 240, 384, 144);
      shape('#853e23', 0, 239, 67, 171, 161, 156, 218, 211, 249, 244, 315, 260, 0, 292);
      words('EMU ENCLOSURE', 71, 76, cream);
      shape(
        ink,
        200,
        320,
        210,
        264,
        274,
        257,
        293,
        167,
        338,
        175,
        310,
        195,
        300,
        275,
        266,
        303,
        267,
        354,
        253,
        353,
        250,
        300,
      );
    } else if (i === 6) {
      fill('#993321');
      for (let j = 0; j < 384; j += 8) fill('#823526', j, 0, 3, 384);
      edge(cream, 5);
      words('WELCOME TO', 77, 63, cream);
      words('CURTIN SPRINGS', 192, 114, cream);
      words('FUEL  •  ACCOMMODATION  •  MEALS', 310, 51, cream);
    } else if (i === 7) {
      words('CURTIN  SPRINGS', 191, 258, ink, 369);
    } else if (i === 8) {
      fill(blue);
      fill(red, 0, 0, 384, 136);
      words('PHONE', 74, 82, cream);
      fill('#c5c6b9', 94, 153, 194, 188);
      fill(ink, 121, 169, 138, 40);
      for (let u = 0; u < 12; u++)
        fill(ink, 131 + 46 * (u % 3), 219 + 25 * Math.floor(u / 3), 28, 13);
    } else if (i === 9 || i === 23) {
      fill('#ffba00');
      edge(ink, 12);
      words(i === 9 ? 'ROAD' : 'TRAIN', 209, 255, ink, 318);
    } else if (i === 10) {
      fill(ink);
      fill('#bebca8', 35, 32, 314, 220);
      words('000.00', 92, 93, ink);
      words('00.000 L', 197, 68, ink);
      words('UNLEADED', 316, 71, cream);
    } else if (i < 15) {
      const left = i === 11 || i === 14;
      if (!left) {
        g.translate(384, 0);
        g.scale(-1, 1);
      }
      shape(blue, 6, 192, 61, 12, 379, 12, 379, 372, 61, 372);
      if (!left) {
        g.translate(384, 0);
        g.scale(-1, 1);
      }
      words(
        ['RESTAURANT', 'POWERED SITES', 'SHOWERS', 'EMUS'][i - 11]!,
        201,
        210,
        cream,
        298,
        left ? 213 : 171,
      );
    } else if (i >= 16 && i <= 18) {
      shape(ink, 2, 192, 192, 2, 382, 192, 192, 382);
      shape(gold, 14, 192, 192, 14, 370, 192, 192, 370);
      g.translate(61, 61);
      g.scale(0.68, 0.68);
      if (i === 16) shape(ink, ...roo);
      if (i === 17)
        shape(
          ink,
          39,
          162,
          78,
          125,
          124,
          129,
          153,
          68,
          184,
          64,
          246,
          132,
          284,
          142,
          300,
          74,
          339,
          81,
          368,
          103,
          332,
          107,
          309,
          191,
          266,
          215,
          294,
          298,
          272,
          298,
          230,
          216,
          154,
          221,
          97,
          291,
          71,
          294,
          104,
          204,
          85,
          160,
          55,
          208,
        );
      if (i === 18)
        shape(
          ink,
          37,
          115,
          77,
          105,
          224,
          106,
          272,
          128,
          308,
          99,
          348,
          88,
          325,
          123,
          361,
          170,
          328,
          185,
          284,
          159,
          250,
          206,
          267,
          285,
          244,
          285,
          214,
          217,
          117,
          212,
          86,
          283,
          63,
          283,
          75,
          201,
          76,
          135,
          57,
          137,
          44,
          222,
        );
    } else if (i === 19) {
      fill(gold);
      edge(ink);
      words('ROAD  TRAINS', 112, 134, ink);
      words('UP TO 53.5 m LONG', 265, 111, ink);
    } else {
      fill(brown);
      edge(cream, 6);
      if (i === 15) {
        fill('#06412f', 25, 28, 71, 62);
        words('B4', 61, 52, gold, 59, 60);
        words('LASSETER  HWY', 63, 42, cream, 244, 232);
        ['Yulara', 'Uluṟu', 'Kata Tjuṯa', 'Watarrka'].forEach((name, n) => {
          g.font = 'bold 43px Arial';
          g.fillStyle = cream;
          g.textAlign = 'left';
          g.fillText(name, 35, 140 + 62 * n, 205);
          g.textAlign = 'right';
          g.fillText(String([244, 264, 296, 273][n]), 347, 140 + 62 * n);
        });
      } else if (i === 22) {
        words('↑   Uluṟu', 73, 64, cream);
        fill(cream, 16, 132, 357, 6);
        ['Kata Tjuṯa', 'Kaltukatjara', 'WA Border'].forEach((name, n) =>
          words(name + '   →', 181 + 71 * n, 49, cream),
        );
      } else {
        words(i === 20 ? 'Mt Conner' : 'Kata Tjuṯa', 119, 117, cream);
        words(i === 20 ? '←    LOOKOUT' : '←    DUNE VIEWING', 273, 98, cream);
      }
    }
  });
}

// Transparent foliage uses dark lower branches and sparse, sunlit tips.
// The seed is local so loading a second course cannot change this one.
export function desertScrub() {
  let seed = 2182;
  const random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) | 0;
    return (seed >>> 0) / 4294967296;
  };
  return tiles(2, (g, k) => {
    const stroke = (a: number, b: number, x: number, y: number, w: number, c: string) => {
      g.beginPath();
      g.moveTo(a, b);
      g.lineTo(x, y);
      g.lineWidth = w;
      g.strokeStyle = c;
      g.stroke();
    };
    const leaf = (x: number, y: number, w: number, h: number, c: string) => {
      g.beginPath();
      g.ellipse(x, y, w, h, 0.4 * (random() - 0.5), 0, Math.PI * 2);
      g.fillStyle = c;
      g.fill();
    };
    if (k < 2) {
      leaf(189, 313, 138, 58, '#745029');
      for (let j = 0; j < 1250; j++) {
        const a = random() * Math.PI,
          w = random();
        const x = 192 + 172 * Math.cos(a) * w,
          y = 361 - 204 * Math.sin(a) * w;
        const colour = (
          k
            ? ['#725025', '#c3903d', '#edc36b', '#f3dc98']
            : ['#5e532b', '#86772e', '#baad4c', '#dfcb72']
        )[Math.floor(w * 4)]!;
        stroke(191 + (x - 191) * 0.46, 359, x, y, 2.4, colour);
        if (j % 6 === 0) {
          const h = random() * 122;
          stroke(x, y, x + 24, y - h, 1.1, '#f4db93');
          leaf(x + 24, y - h, 2, 11, '#e6c277');
        }
      }
      return;
    }
    const oak = k === 4,
      canopy = k === 5 || k === 6,
      tree = k === 7 || oak;
    if (tree) stroke(191, 384, 187, 99, oak ? 14 : 21, '#514335');
    const colours = [
      ['#242713', '#404423', '#676135', '#80773f'],
      ['#171f11', '#3a411c', '#555728', '#868044'],
      ['#42391f', '#565527', '#777336', '#999342'],
      ['#261f14', '#35311b', '#504f22', '#717334'],
      ['#263620', '#425137', '#4a5c30', '#96a65c'],
      ['#433728', '#484923', '#656833', '#9e985a'],
    ][k - 2]!;
    for (let j = 0; j < 55; j++) {
      const y = 30 + random() * (canopy ? 227 : tree ? 174 : 259);
      const x = 191 + (random() - 0.5) * (oak ? y + 32 : 315) * Math.sqrt(Math.min(1, y / 90));
      if (!canopy) stroke(192, tree ? y + 46 : 374, x, y, tree ? 5 : 3, '#513e2b');
      for (let n = 0; n < 62; n++) {
        const v = random(),
          u = (random() - 0.5) * 52;
        const c = colours[Math.floor((1 - v) * 2 + random() * 2)]!;
        if (k === 5 || oak) stroke(x + u, y + v * 37, x + u + random() * 12, y + v * 87, 3, c);
        else leaf(x + u, y + v * 68, 2 + random() * 7, 3 + random() * 9, c);
      }
    }
  });
}

export function undercarriage() {
  return canvasTexture(128, 64, (g) => {
    g.scale(2, 1);
    const fade = g.createRadialGradient(32, 32, 2, 32, 32, 32);
    fade.addColorStop(0, 'rgba(24,13,9,.9)');
    fade.addColorStop(0.76, 'rgba(30,14,7,.73)');
    fade.addColorStop(1, 'rgba(40,18,6,0)');
    g.fillStyle = fade;
    g.fillRect(0, 0, 64, 64);
  });
}
