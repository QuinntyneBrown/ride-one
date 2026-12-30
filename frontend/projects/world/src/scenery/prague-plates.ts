import type { Texture } from 'three/webgpu';
import { canvasTexture } from './world-kit';

// A single atlas shared by the dials, enamel signs and sidewalk in prague.py.
// The art is drawn once at load time. All positions are local to one square.
export function praguePlates(clock: Texture) {
  const size = 384;
  const atlas = canvasTexture(4 * size, 5 * size, (g) => {
    const gold = '#f3bd4f',
      cream = '#ffedca',
      ink = '#272434',
      red = '#a92621',
      copper = '#325b54';
    const fill = (c: string, x = 0, y = 0, w = size, h = size) => {
      g.fillStyle = c;
      g.fillRect(x, y, w, h);
    };
    const circle = (x: number, y: number, r: number, c: string, w = 0) => {
      g.beginPath();
      g.arc(x, y, r, 0, Math.PI * 2);
      if (w) {
        g.strokeStyle = c;
        g.lineWidth = w;
        g.stroke();
      } else {
        g.fillStyle = c;
        g.fill();
      }
    };
    const words = (t: string, y: number, px: number, c: string, width = 348) => {
      g.font = 'bold ' + px + 'px Georgia, serif';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillStyle = c;
      g.fillText(t, 192, y, width);
    };
    const orbit = (x: number, y: number, n: number, draw: (i: number) => void) => {
      for (let i = 0; i < n; i++) {
        g.save();
        g.translate(x, y);
        g.rotate((i * Math.PI * 2) / n);
        draw(i);
        g.restore();
      }
    };
    const sun = (x: number, y: number, r: number) => {
      orbit(x, y, 24, (i) =>
        fill(i % 2 ? gold : '#d18421', -r * 0.084, -1.52 * r, r * 0.168, 0.69 * r),
      );
      circle(x, y, r, '#a06c20');
      circle(x, y, r * 0.89, gold);
      for (const s of [-1, 1]) circle(x + s * 0.34 * r, y - r * 0.15, 0.09 * r, ink);
      g.beginPath();
      g.arc(x, y, 0.46 * r, 0.49, Math.PI - 0.49);
      g.strokeStyle = red;
      g.lineWidth = 0.057 * r;
      g.stroke();
    };
    const plate = (i: number, c: string, paint: () => void) => {
      g.save();
      g.translate((i % 4) * size, Math.floor(i / 4) * size);
      g.beginPath();
      g.rect(0, 0, size, size);
      g.clip();
      fill(c);
      paint();
      g.restore();
    };
    for (const i of [0, 1])
      plate(i, '#aa8156', () => {
        const image = clock.image as HTMLImageElement;
        const crop = image.height * 0.491;
        g.drawImage(
          image,
          (image.width - crop) / 2,
          i * image.height * 0.5,
          crop,
          crop,
          0,
          0,
          size,
          size,
        );
        circle(192, 192, 181, ink, 13);
        circle(192, 192, 185, gold, 4);
        orbit(192, 192, i ? 72 : 48, (j) => fill(cream, -1, -177, 2, j % 3 ? 5 : 10));
        if (!i) {
          circle(192, 210, 102, gold, 3);
          circle(192, 192, 115, '#d0cc7a', 1.5);
          circle(217, 157, 77, '#123144', 21);
          circle(217, 157, 89, gold, 3);
          circle(217, 157, 66, gold, 3);
          orbit(217, 157, 12, () => fill(gold, -1, -89, 2, 23));
          g.save();
          g.translate(192, 192);
          g.rotate(0.62);
          fill(gold, -2, -168, 4, 200);
          g.restore();
          sun(261, 94, 11);
          circle(192, 192, 8, gold);
        } else {
          orbit(192, 192, 12, (j) => {
            circle(0, -121, 27, gold, 3);
            circle(0, -121, 21, j % 2 ? '#9b5026' : '#446477');
            circle(0, -128, 6, cream);
            fill(cream, -8, -122, 16, 14);
          });
          circle(192, 192, 67, gold, 5);
          sun(192, 192, 27);
        }
      });
    plate(2, '#9f632c', () => {
      fill(cream, 5, 12, 374, 360);
      fill('#784833', 13, 24, 358, 336);
      g.scale(1, 2.17);
      sun(105, 88, 48);
      sun(279, 88, 48);
    });
    plate(3, cream, () => {
      fill('#214179', 6, 9, 372, 366);
      fill(cream, 12, 18, 360, 348);
      fill(red, 16, 27, 352, 330);
      words('NERUDOVA', 149, 158, 'white');
      words('MALÁ STRANA – PRAHA 1', 270, 63, cream);
    });
    plate(4, ink, () => {
      words('JAN', 89, 57, gold);
      words('NERUDA', 186, 71, cream);
      words('1834 – 1891', 288, 43, cream);
    });
    plate(5, cream, () => words('OBECNÍ DŮM', 199, 269, '#67533b'));
    for (const i of [6, 7])
      plate(i, i === 6 ? red : copper, () => {
        words('PRAHA', 67, 42, cream);
        sun(192, 162, 73);
        words(i === 6 ? 'KONCERT' : 'VÝSTAVA', 291, 57, cream);
      });
    // Original mosaic for the Municipal House. The projecting stone arch
    // cuts the top edge of this panel into a semicircle in the model.
    plate(8, '#b8adb0', () => {
      g.scale(1, 2);
      const shape = (colour: string, ...points: [number, number][]) => {
        g.beginPath();
        for (const [x, y] of points) g.lineTo(x, y);
        g.closePath();
        g.fillStyle = colour;
        g.fill();
      };
      fill('#e3c8b4', 0, 88, 384, 104);
      for (let x = 0; x < 384; x += 12) {
        const y = 129 + 10 * Math.cos(x * 0.4);
        fill('#7c7487', x, y, 13, 35);
        shape('#665d75', [x - 1, y], [x + 5, y - (x % 5 === 0 ? 28 : 8)], [x + 13, y]);
      }
      fill('#566c5f', 0, 149, 384, 47);
      for (const s of [-1, 1]) {
        for (let i = 0; i < 9; i++) {
          const x = 192 + s * (105 + 8 * i);
          const y = 46 + i * 7;
          circle(x, y, 25, i % 2 ? copper : '#334d50');
          circle(x - 4, y + 12, 3, i % 2 ? red : gold);
          circle(x + 10, y + 3, 2, cream);
        }
      }
      const robe = (x: number, y: number, h: number, dye: string) => {
        circle(x, y, 8, ink);
        circle(x - 1, y + 2, 6, '#faaf72');
        shape(ink, [x - 10, y + 6], [x + 11, y + 7], [x + 19, y + h], [x - 25, y + h]);
        shape(dye, [x - 9, y + 8], [x + 10, y + 8], [x + 15, y + h - 2], [x - 21, y + h - 2]);
        shape('#ecc175', [x - 6, y + 8], [x - 4, y + 8], [x + 9, y + h - 2], [x + 5, y + h - 2]);
      };
      // A rider under the lindens and the city skyline across the river.
      shape(
        '#8996a4',
        [31, 115],
        [94, 119],
        [124, 99],
        [144, 110],
        [132, 126],
        [119, 121],
        [99, 142],
        [55, 143],
        [41, 161],
        [35, 159],
        [39, 139],
      );
      robe(81, 75, 53, '#344d79');
      shape('#7b8498', [79, 138], [98, 136], [115, 158], [109, 158]);
      fill('#474965', 164, 72, 74, 104);
      circle(201, 76, 37, '#55526f');
      robe(202, 64, 95, '#ae3344');
      robe(144, 116, 55, '#565284');
      robe(264, 87, 84, '#477a89');
      robe(311, 118, 65, '#693747');
      for (const x of [196, 201, 206]) fill(gold, x, 51, 4, 8);
      for (let i = 0; i < 90; i++)
        circle((i * 107) % 382, 177 + 11 * Math.cos(i * 17), 2 + (i % 3), i % 2 ? gold : red);
      // Broken reflected light on the individual tiles.
      g.globalAlpha = 0.15;
      for (let i = 0; i < 126; i++)
        for (let j = 0; j < 64; j++)
          fill((37 * i + 61 * j + i * j) % 17 < 8 ? '#fff7dc' : '#201824', 3 * i, 3 * j, 2, 2);
    });
    plate(9, copper, () => words('KAVÁRNA', 199, 227, cream));
    plate(10, '#49485a', () => {
      for (const a of [-0.78, 0.78, 0]) {
        g.save();
        g.translate(192, 203);
        g.rotate(a);
        fill('#dd933a', -9, -133, 18, 212);
        for (const s of [-1, 1]) {
          circle(0, s * 43, 44, '#9e4c21');
          circle(0, s * 43, 39, '#e49736');
          circle(s * 31, 0, 14, '#49485a');
          fill(ink, s * 6, -143, 4, 207);
        }
        circle(0, -137, 13, gold);
        fill(ink, -11, 46, 22, 33);
        g.restore();
      }
    });
    plate(11, '#602d28', () => words('PEKÁRNA', 195, 233, cream));
    plate(12, ink, () => words('PRAŽSKÝ ORLOJ', 192, 190, gold));
    plate(13, ink, () => {
      circle(192, 192, 176, gold, 6);
      orbit(192, 192, 12, () => fill(cream, -5, -165, 10, 28));
      g.save();
      g.translate(192, 192);
      g.rotate(-0.92);
      fill(gold, -6, -93, 12, 123);
      g.rotate(2.01);
      fill(gold, -4, -132, 8, 163);
      g.restore();
      circle(192, 192, 13, gold);
    });
    plate(14, '#845d46', () => words('JAN HUS', 188, 233, cream));
    plate(15, '#8d8273', () => {
      for (let i = 0; i < 32; i++)
        for (let j = 0; j < 32; j++) {
          const x = Math.abs(i - 15.5),
            y = Math.abs(j - 15.5);
          const dark = x > 13 || x + y < 5 || Math.abs(x + y - 10) < 1.5 || Math.max(x, y) < 2;
          const value = (i * 13 + j * j * 7) % 5;
          fill(
            dark
              ? ['#423739', '#4a4545', '#363439', '#534b46', '#3b3734'][value]!
              : ['#d7c4af', '#e5d3c0', '#e1cabb', '#e2cdb8', '#e8dac8'][value]!,
            12 * i,
            12 * j,
            11,
            11,
          );
        }
    });
    plate(18, '#353d56', () => words('KNIHY', 194, 238, cream));
    plate(19, '#25554b', () => words('LÉKÁRNA', 194, 221, cream));
    plate(17, '#5c3028', () => {
      words('MLÝN NA KAMPĚ', 196, 257, cream);
    });
    plate(16, '#f4d7ab', () => {
      fill('#a36b41', 5, 5, 374, 374);
      fill(cream, 13, 13, 358, 358);
      words('PRAHA', 72, 58, ink);
      for (const x of [103, 242]) {
        fill('#af8054', x, 195, 46, 112);
        g.beginPath();
        g.moveTo(x - 5, 195);
        g.lineTo(x + 23, 97);
        g.lineTo(x + 51, 195);
        g.fillStyle = ink;
        g.fill();
      }
      fill(copper, 43, 303, 298, 26);
    });
  });
  atlas.flipY = false;
  return atlas;
}
