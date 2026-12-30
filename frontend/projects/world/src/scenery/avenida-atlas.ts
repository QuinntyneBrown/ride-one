import { canvasTexture } from './world-kit';

// The tile numbers correspond to Plot.label and Plot.front in nuevedejulio.py.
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

export function portenoSigns(boards: HTMLImageElement, bus: CanvasImageSource) {
  return tiles(8, (g, i) => {
    const gold = '#ffca19',
      cream = '#fff6d6',
      ink = '#14171b',
      red = '#d33124',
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

    const disk = (c: string, x: number, y: number, r: number) => {
      g.beginPath();
      g.arc(x, y, r, 0, Math.PI * 2);
      g.fillStyle = c;
      g.fill();
    };
    if (i < 3) {
      fill(ink);
      fill(gold, 0, 0, 12, 384);
      words(
        ['Perón', 'Obelisco Norte', 'Chile Sur'][i]!,
        198,
        231,
        'white',
        i === 1 ? 285 : 162,
        192,
      );
      words('›', 177, 217, gold, 20, 358);
    } else if (i < 5) {
      fill(ink);
      edge(gold);
      words(i === 3 ? '59' : '67', 138, 209, cream);
      fill(i === 3 ? '#198c55' : red, 18, 267, 348, 96);
      words(i === 3 ? 'Panamericana' : 'Constitución', 316, 75, 'white');
    } else if (i === 5 || i === 6) {
      if (i === 6) {
        fill(cream);
        fill(gold, 0, 0, 384, 51);
        words('Metrobús', 26, 40, ink);
        g.drawImage(bus, 22, 59, 340, 85);
        for (let k = 0; k < 5; k++) {
          fill(ink, 25, 166 + 40 * k, 325, 5);
          disk('#157957', 64 + k * 37, 168 + 40 * k, 11);
          disk(red, 292 - k * 12, 168 + 40 * k, 11);
        }
      } else {
        fill('#486532', 0, 46, 384, 295);
        for (let y = -60; y < 426; y += 82)
          for (let x = 0; x < 418; x += 33) {
            shape('#7a9f29', x, y, x + 14, y + 38, x, y + 76, x - 14, y + 38);
            shape('#adc955', x + 16, y - 41, x + 30, y - 3, x + 16, y + 35, x + 2, y - 3);
          }
      }
    } else if (i === 7 || i === 8) {
      fill(ink);
      fill(cream, 4, 9, 376, 7);
      words(i === 7 ? 'Av. Corrientes' : 'Cerrito', 138, 157, 'white');
      words(i === 7 ? '←   900          1000' : '←   600           500', 299, 109, 'white');
    } else if (i <= 13) {
      const n = i - 9;
      if (n < 3) {
        const w = Number(boards.width) / 2,
          h = Number(boards.height) / 2;
        g.drawImage(boards, n === 0 ? 0 : n === 1 ? w : 0, n > 0 ? h : 0, w, h, 0, 0, 384, 384);
      } else {
        const sky = g.createLinearGradient(0, 0, 384, 384);
        sky.addColorStop(0, n === 3 ? '#db1933' : '#1295ad');
        sky.addColorStop(1, n === 3 ? '#5c1336' : '#24144d');
        g.fillStyle = sky;
        g.fillRect(0, 0, 384, 384);
        for (let r = 219; r >= 45; r -= 27) disk(r % 2 ? gold : ink, 77, 369, r);
        words(n === 3 ? 'VIVO' : 'LUZ', 107, 135, cream);
        words(n === 3 ? 'EN CORRIENTES' : 'CINE   •   TEATRO', 203, 43, 'white');
      }
    } else if (i === 14) {
      fill('#dc4b42');
      edge('#ffb475', 6);
      for (const [n, l] of [...'TANGO'].entries()) {
        g.save();
        g.translate(192, 66 + n * 63);
        g.scale(3.7, 1);
        words(l, 0, 56, cream, 88, 0);
        g.restore();
      }
    } else if (i === 15) {
      disk(gold, 154, 153, 149);
      words('Subte', 154, 91, ink, 241, 154);
      for (let n = 0; n < 3; n++) {
        fill([red, blue, '#1f8760'][n]!, 294, 35 + n * 104, 78, 101);
        words('BCD'[n]!, 86 + n * 104, 82, cream, 73, 333);
      }
    } else if (i <= 21) {
      fill(['#2f4a4c', red, '#8e421e', '#194435', blue, '#34532f'][i - 16]!);
      words(
        ['HELADOS', 'CAFÉ   •   BAR', 'PARRILLA', 'DIARIOS Y REVISTAS', 'FARMACIA', 'FLORES'][
          i - 16
        ]!,
        202,
        234,
        cream,
      );
    } else if (i === 22) {
      fill(ink);
      disk(red, 192, 48, 21);
      fill(red, 148, 70, 88, 73);
      fill(red, 160, 142, 25, 40);
      fill(red, 200, 142, 25, 40);
      fill('#343d49', 12, 196, 360, 6);
      disk('#d8fbec', 207, 237, 21);
      shape(
        '#d8fbec',
        197,
        249,
        242,
        270,
        258,
        308,
        218,
        279,
        212,
        304,
        270,
        350,
        234,
        359,
        180,
        316,
        130,
        359,
        105,
        349,
        163,
        299,
        171,
        274,
        126,
        312,
        113,
        297,
      );
    } else if (i === 23) {
      fill('#f0c885');
      words('HOTEL REPÚBLICA', 203, 247, '#a63619');
    } else if (i === 24) {
      for (const x of [78, 306]) {
        disk('white', x, 251, 62);
        disk('#585459', x, 251, 36);
      }
      shape(
        'white',
        48,
        150,
        142,
        159,
        195,
        135,
        244,
        154,
        210,
        88,
        172,
        86,
        176,
        63,
        228,
        65,
        322,
        251,
        299,
        255,
        247,
        189,
        196,
        255,
        76,
        262,
        103,
        223,
        81,
        184,
      );
    } else if (i === 25) {
      fill('#866751');
      words('OBRAS   PÚBLICAS', 192, 251, '#e3c88e');
    } else if (i <= 29) {
      const inscriptions = [
        ['BUENOS AIRES', '11 DE JUNIO', 'DE 1580'],
        ['BUENOS AIRES', '1536', '1936'],
        ['A LA CIUDAD', 'DE BUENOS AIRES', 'LA REPÚBLICA'],
        ['BANDERA', 'NACIONAL', '1812'],
      ];
      for (const [idx, s] of inscriptions[i - 26]!.entries())
        words(s, 121 + idx * 63, 40, '#604637');
    } else if (i === 30) {
      fill(gold);
      words('Metrobús   9 de Julio', 192, 251, ink);
    } else {
      fill('#254256');
      words('T E A T R O      C O L Ó N', 197, 229, cream);
    }
  });
}

export function portenoWindows(facades: CanvasImageSource) {
  return tiles(4, (g, i) => {
    let seed = 31 + i;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const fill = (c: string, x = 0, y = 0, w = 384, h = 384) => {
      g.fillStyle = c;
      g.fillRect(x, y, w, h);
    };
    if (i === 0 || i === 2 || i === 3) {
      const colors =
        i === 0
          ? ['#777531', '#94993b', '#b9ad53', '#e3cc65']
          : i === 2
            ? ['#304730', '#4b6336', '#687f3d', '#97ac51']
            : ['#462c6e', '#7354a2', '#a377c4', '#daace7'];
      // Layer fine lilac panicles over each branch. A few detached flowers
      // along the silhouette keep the canopy open against the evening sky.
      for (let j = 0; j < (i === 0 ? 260 : 780); j++) {
        const t = rnd() * Math.PI * 2,
          dist = Math.sqrt(rnd());
        const x = 192 + 151 * dist * Math.sin(t),
          y = 190 + 124 * dist * Math.cos(t) + Math.sin(t * 7) * 14;
        const tone = (331 - y) / 137;
        if (i === 0) {
          g.fillStyle = colors[Math.floor(rnd() * 4)]!;
          g.beginPath();
          g.moveTo(192, 379);
          g.lineTo(x - 3, y);
          g.lineTo(x + 5, y + 21);
          g.fill();
        } else {
          for (let n = 0; n < 20; n++) {
            const xx = x + 34 * rnd() - 17,
              yy = y + 39 * rnd() - 18;
            const light = tone + 0.39 * (x > 186 ? 1 : 0) + 1.93 * rnd() - (yy - y) / 49;
            g.fillStyle = colors[Math.max(0, Math.min(3, Math.floor(light)))]!;
            g.beginPath();
            g.ellipse(xx, yy, 1.5 + 5 * rnd(), 2 + 7 * rnd(), t, 0, Math.PI * 2);
            g.fill();
          }
        }
      }
    } else if (i === 8) g.drawImage(facades, 0, 0, 384, 384);
    else if (i === 13) {
      fill('#333130');
      g.strokeStyle = '#b5a580';
      g.lineWidth = 4;
      for (let j = -72; j < 450; j += 16)
        for (const a of [-1, 1]) {
          g.beginPath();
          g.moveTo(j, 0);
          g.lineTo(j + 57 * a, 384);
          g.stroke();
        }
    } else if (i === 14) {
      fill('#233c33');
      for (let y = 12; y < 350; y += 65)
        for (let x = 9; x < 368; x += 46) {
          fill('#eee0be', x, y, 42, 61);
          fill(rnd() > 0.45 ? '#d22b34' : '#135387', x, y, 42, 14);
          fill(rnd() > 0.5 ? '#4c3326' : '#767679', x + 3, y + 17, 35, 31);
          fill('#483929', x + 2, y + 51, 33, 5);
        }
    } else if (i === 15) {
      for (const [r, c] of [
        [184, '#ffdea2'],
        [162, '#51352a'],
        [149, '#fcc369'],
      ] as const) {
        g.fillStyle = c;
        g.beginPath();
        g.arc(192, 168, r, Math.PI, 2 * Math.PI);
        g.fill();
        g.fillRect(192 - r, 167, 2 * r, 218);
      }
      for (let x = 64; x < 346; x += 59) fill('#664b39', x, 106, 12, 278);
      for (let y = 109; y < 380; y += 116) fill('#664b39', 45, y, 295, 12);
    } else {
      const shop = i === 10 || i === 11,
        glass = i === 9,
        slab = i === 12;
      const walls = [
        '',
        '#999692',
        '',
        '',
        '#ba7d64',
        '#c9b596',
        '#e0be96',
        '#a49997',
        '',
        '#435066',
        '#625344',
        '#e6c496',
        '#d2b890',
      ];
      fill(walls[i]!);

      const panes = slab ? 11 : glass ? 13 : shop ? 12 : i === 7 ? 6 : i === 1 ? 14 : 9;
      const levels = slab ? 7 : glass ? 10 : shop ? 1 : i === 7 ? 6 : 8;
      const w = 384 / panes,
        h = 384 / levels;
      for (let row = 0; row < levels; row++) {
        const y = h * row;
        if (!glass && !shop) {
          fill('#503c3622', 0, y, 384, 5);
          fill('#fddda355', 0, y + h - 1, 384, 1);
        }
        for (let col = 0; col < panes; col++) {
          const x = w * col;
          const a = glass
            ? 0.027
            : shop
              ? 0.084
              : slab
                ? 0.24
                : i === 4
                  ? 0.226
                  : i === 1
                    ? 0.109
                    : 0.176;
          const b = glass ? 0.035 : shop ? 0.12 : slab ? 0.21 : i === 5 ? 0.246 : 0.156;
          if (i === 4) for (let j = 0; j < 6; j++) fill('#6f341e44', x, y + (h * j) / 6, w, 0.86);
          fill('#4a3c35', x + w * a - 2, y + h * b - 2, w * (1 - 2 * a) + 4, h * (1 - 2 * b) + 4);
          const lit = rnd() < (shop ? 0.41 : slab ? 0.079 : 0.164);
          const glassTone = glass
            ? ['#253347', '#486075', '#445265']
            : ['#282c39', '#454650', '#3b4955'];
          const tone = glassTone[Math.floor(3 * rnd())]!;
          fill(
            lit ? (rnd() < 0.33 ? '#ffb043' : '#ffc689') : tone,
            x + w * a,
            y + h * b,
            w * (1 - 2 * a),
            h * (1 - 2 * b),
          );
          if (lit) fill('#ffeab1', x + w * a + 3, y + h * b + 2, w * (1 - 2 * a) - 5, 3);
          else fill('#1b1b2959', x + w * a, y + h * b, w * (1 - 2 * a), h * 0.11);
          if (rnd() < 0.52)
            fill('#eae7e73f', x + w * a, y + h * b, w * (1 - 2 * a), h * (0.11 + rnd() * 0.38));
          if (!glass) {
            const frame = slab ? '#bd9f81' : '#928877';
            fill(frame, x + w * 0.486, y + h * b, 1.83, h * (1 - 2 * b));
            fill(frame, x + w * a, y + h * 0.47, w * (1 - 2 * a), 1.28);
            fill('#ecd1ae', x + w * a - 3, y + h * (1 - b) + 1, w * (1 - 2 * a) + 6, 1.97);
          } else fill('#e4b3781c', x + w * 0.183, y + 1, w * 0.421, h * 0.944);
          if (i === 5 || i === 7) {
            fill('#59473a', x, y + h * 0.843, w, 3.2);
            fill('#85785e', x, y + h * 0.696, w, 1.93);
            for (let j = 0; j < 8; j++)
              fill('#554c44', x + (j * w) / 8, y + h * 0.701, 1.24, h * 0.161);
            if (rnd() < 0.42) fill('#3d5a34', x + w * 0.12, y + h * 0.766, w * 0.563, h * 0.067);
          } else if (i === 4) fill('#e7bd91', x + w * 0.1, y + h * b - 4, w * 0.8, 3.7);
          if (shop) {
            fill('#19151966', x, y + h * 0.59, w, h * 0.4);
            for (let z = 0; z < 9; z++)
              fill(
                rnd() < 0.4 ? '#c48868' : '#dfc28c',
                x + z * w * 0.112,
                y + h * 0.622,
                1.83,
                rnd() * h * 0.247,
              );
          }
        }
      }
    }
  });
}

export function vehicleMarkings() {
  return tiles(4, (g, i) => {
    const white = '#fff9df',
      ink = '#16191f',
      red = '#ff4030',
      gold = '#ffdb24';
    const fill = (c: string, x = 0, y = 0, w = 384, h = 384) => {
      g.fillStyle = c;
      g.fillRect(x, y, w, h);
    };
    const letters = (s: string, c: string, y: number, size: number, w = 350, x = 192) => {
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.font = '900 ' + size + 'px Arial, sans-serif';
      g.fillStyle = c;
      g.fillText(s, x, y, w);
    };
    if (i === 0) {
      fill(gold);
      letters('TAXI', ink, 202, 274);
    } else if (i === 1) {
      for (const [r, c] of [
        [179, white],
        [169, ink],
      ] as const) {
        g.beginPath();
        g.arc(192, 192, r, 0, 2 * Math.PI);
        g.fillStyle = c;
        g.fill();
      }
      letters('TAXI', white, 94, 54);
      letters('28361', white, 186, 92, 301);
      letters('G.C.B.A.', white, 278, 45);
    } else if (i === 2) {
      fill(ink);
      letters('LIBRE', red, 205, 249);
    } else if (i === 3) {
      fill(white);
      fill('#2a579d', 0, 0, 384, 66);
      letters('AA 248 TX', ink, 238, 204);
    } else if (i === 4 || i === 5) {
      fill(ink);
      letters(i === 4 ? '59' : '67', white, 212, 305, 89, 64);
      letters(i === 4 ? 'PANAMERICANA' : 'CONSTITUCIÓN', i === 4 ? red : gold, 199, 159, 239, 246);
    } else if (i === 6 || i === 7) {
      fill(i === 6 ? '#086941' : '#aa222a');
      letters(i === 6 ? '59   •   LÍNEA 59' : '67   •   LÍNEA 67', white, 203, 276);
    } else if (i === 8) {
      fill('#ffb82e');
      letters('MANTENGA', ink, 119, 128);
      letters('DISTANCIA', ink, 264, 128);
    } else if (i === 9 || i === 10) {
      fill(ink);
      letters(i === 9 ? '59' : '67', gold, 211, 256);
    } else if (i === 11) {
      fill('#bbb8aa');
      for (let x = 12; x < 374; x += 19) fill('#4f5756', x, 15, 8, 354);
    }
  });
}

export function vehicleShadow() {
  return canvasTexture(128, 128, (g) => {
    const paint = g.createRadialGradient(64, 64, 0, 64, 64, 63);
    paint.addColorStop(0, '#130e18df');
    paint.addColorStop(0.61, '#160e1ba0');
    paint.addColorStop(1, '#130e1800');
    g.fillStyle = paint;
    g.fillRect(0, 0, 128, 128);
  });
}
