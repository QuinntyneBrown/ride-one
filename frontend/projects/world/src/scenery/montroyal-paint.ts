import { canvasTexture } from './world-kit';

function parkSeed() {
  let seed = 2169;
  return () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

// The two continuous paint lines occupy the same strip as the road. This
// avoids shimmer on the grade changes and keeps the bike lanes a fixed width.
export function camillienPavement() {
  const random = parkSeed();
  const map = canvasTexture(1024, 2048, (g) => {
    const stripe = (x: number, w: number, c: string) => {
      g.fillStyle = c;
      g.fillRect(x - w / 2, 0, w, 2048);
    };
    stripe(512, 1024, '#666a70');
    for (const side of [-1, 1]) {
      stripe(512 + side * 473, 91, '#998361');
      stripe(512 + side * 438, 15, '#aba392');
      stripe(512 + side * 374, 119, '#77797a');
      stripe(512 + side * 317, 9, '#f9f5d8');
      stripe(512 + side * 11, 10, '#ffbf27');
      for (const track of [117, 253]) {
        for (let i = 0; i < 12; i++) stripe(512 + side * track, 6 + i * 4, '#161f2904');
      }
    }
    const pixels = g.getImageData(0, 0, 1024, 2048),
      data = pixels.data;
    for (let i = 0; i < data.length; i += 4) {
      const tone = 44 * (random() - 0.53);
      for (let c = 0; c < 3; c++) data[i + c] = data[i + c]! + tone;
    }
    g.putImageData(pixels, 0, 0);
    for (const side of [-1, 1]) {
      // Broken shadows roll over the edge and across both wheel tracks.
      for (let i = 0; i < 13; i++) {
        const x = 512 + side * (random() * 250 + 216),
          y = 128 + random() * 1792;
        g.fillStyle = '#131d2424';
        for (let j = 0; j < 90; j++) {
          g.beginPath();
          g.ellipse(
            x + random() * 205 - 100,
            y + random() * 168 - 84,
            random() * 38,
            random() * 19,
            0.48,
            0,
            2 * Math.PI,
          );
          g.fill();
        }
      }
      for (let n = 0; n < 2180; n++) {
        const x = 512 + side * (502 - 178 * random() ** 4),
          y = random() * 2048;
        g.fillStyle = ['#eb9d27', '#ce6219', '#c09639', '#815223', '#794129'][n % 5]!;
        g.beginPath();
        g.moveTo(x, y);
        g.lineTo(x + random() * 10, y - 1);
        g.lineTo(x + 2, y - 7 * random());
        g.fill();
      }
    }
  });
  map.flipY = false;
  return map;
}

// Four by four grid shared with plate() in the course generator.
export function parcSigns() {
  const atlas = canvasTexture(1024, 1024, (g) => {
    const white = '#fffdf4',
      gold = '#ffbd19',
      ink = '#152027',
      green = '#164837',
      blue = '#205993';
    const fill = (c: string, x = 0, y = 0, w = 256, h = 256) => {
      g.fillStyle = c;
      g.fillRect(x, y, w, h);
    };
    const polygon = (c: string, ...p: number[]) => {
      g.beginPath();
      for (let j = 0; j < p.length; j += 2) g.lineTo(p[j]!, p[j + 1]!);
      g.closePath();
      g.fillStyle = c;
      g.fill();
    };
    const words = (s: string, y: number, px: number, c = white, width = 226) => {
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillStyle = c;
      g.font = 'bold ' + px + 'px Arial, sans-serif';
      g.fillText(s, 128, y, width);
    };
    const bike = (c: string) => {
      g.strokeStyle = c;
      g.lineWidth = 11;
      for (const x of [62, 194]) {
        g.beginPath();
        g.arc(x, 170, 41, 0, 2 * Math.PI);
        g.stroke();
      }
      g.beginPath();
      g.moveTo(62, 170);
      g.lineTo(106, 113);
      g.lineTo(132, 170);
      g.lineTo(62, 170);
      g.lineTo(110, 112);
      g.lineTo(169, 112);
      g.lineTo(132, 170);
      g.moveTo(194, 170);
      g.lineTo(156, 82);
      g.lineTo(185, 82);
      g.moveTo(110, 112);
      g.lineTo(98, 88);
      g.lineTo(81, 88);
      g.stroke();
    };
    const random = parkSeed();
    for (let n = 0; n < 16; n++) {
      g.save();
      g.translate((n % 4) * 256, Math.floor(n / 4) * 256);
      g.beginPath();
      g.rect(0, 0, 256, 256);
      g.clip();
      if (n === 0 || n === 3 || n === 7) {
        fill(n === 7 ? blue : green);
        g.strokeStyle = white;
        g.lineWidth = 6;
        g.strokeRect(9, 9, 238, 238);
        words(n === 3 ? 'Lac aux Castors' : n === 7 ? 'Belvédère' : 'Parc du', 72, 83);
        words(n === 3 ? 'Beaver Lake' : n === 7 ? 'Camillien-Houde' : 'Mont-Royal', 180, 86);
      } else if (n === 1 || n === 4 || n === 6) {
        polygon(gold, 128, 3, 253, 128, 128, 253, 3, 128);
        polygon(ink, 128, 10, 246, 128, 128, 246, 10, 128);
        polygon(gold, 128, 16, 240, 128, 128, 240, 16, 128);
        if (n === 4) {
          g.translate(43, 17);
          g.scale(0.66, 0.66);
          bike(ink);
        }
        if (n === 1)
          polygon(
            ink,
            151,
            202,
            151,
            127,
            111,
            127,
            111,
            153,
            63,
            115,
            111,
            77,
            111,
            102,
            175,
            102,
            175,
            202,
          );
        if (n === 6) {
          polygon(ink, 54, 143, 97, 103, 103, 74, 136, 55, 112, 134, 127, 159, 91, 172);
          words('•', 110, 53, ink);
          words('▪    •', 145, 45, ink);
        }
      } else if (n === 2 || n === 8 || n === 9) {
        fill('#1d3832');
        fill('#d53926', 0, 0, 256, 15);
        words('Parc du Mont-Royal', 44, 24);
        fill('#c8d2b7', 14, 63, 224, 2);
        words(n === 2 ? 'Chemin' : n === 8 ? 'Croix du' : 'Belvédère', 98, 40);
        words(n === 2 ? 'Olmsted' : n === 8 ? 'mont Royal' : 'Kondiaronk', 142, 43);
        words(n === 9 ? '↗' : '↑', 204, 66);
      } else if (n === 5) {
        bike(white);
        polygon(white, 53, 64, 128, 17, 203, 64, 170, 64, 128, 41, 86, 64);
      } else if (n === 10) {
        fill(gold);
        polygon(ink, 224, 16, 109, 16, 19, 128, 109, 240, 224, 240, 134, 128);
      } else if (n === 11) {
        g.strokeStyle = '#4a504b';
        g.lineWidth = 1.6;
        g.beginPath();
        for (let j = -20; j < 36; j++) {
          const x = 16 * j;
          g.moveTo(x, 0);
          g.lineTo(x + 128, 256);
          g.moveTo(x, 0);
          g.lineTo(x - 128, 256);
        }
        g.stroke();
      } else if (n >= 12 && n < 15) {
        // Every fork in the close canopy has a scalloped crown, with gaps
        // between sprays so small patches of sky still show through.
        const palette = [
          ['#6a3219', '#973816', '#cd4716', '#de6e1c', '#f49d35'],
          ['#805b21', '#9e741f', '#d79826', '#edb53d', '#fddc74'],
          ['#3d441f', '#576128', '#787832', '#a1852d', '#ae6325'],
        ][n - 12]!;
        const branch = (x: number, y: number, dx: number, dy: number, w: number) => {
          g.lineWidth = w;
          g.strokeStyle = '#483019';
          g.beginPath();
          g.moveTo(x, y);
          g.lineTo(dx, dy);
          g.stroke();
        };
        for (let i = 0; i < 29; i++) {
          const angle = i * 2.4,
            rad = Math.sqrt(i / 29);
          const skew = 1 + 0.12 * Math.sin(3 * angle + n * 0.6) + 0.09 * Math.cos(5 * angle);
          const x = 126 + Math.cos(angle) * 84 * rad * skew,
            y = 119 + Math.sin(angle) * 81 * rad * skew;
          branch(128, 210, x, y, 2);
          for (let m = 0; m < 71; m++) {
            const r = Math.sqrt(random()) * 29,
              theta = random() * 6.28;
            const u = x + r * Math.cos(theta),
              v = y + r * Math.sin(theta);
            const tone = Math.min(
              4,
              Math.floor(random() * 2.66 + Math.max(0, (235 - y) / 140 + (y - v) / 27)),
            );
            polygon(
              palette[tone]!,
              u - 6,
              v + 3,
              u - 4,
              v - 3,
              u,
              v - 7,
              u + 4,
              v - 2,
              u + 6,
              v + 3,
              u,
              v + 4,
            );
          }
        }
      } else {
        // Irregular patches of gravel and fallen leaves over the Olmsted path.
        fill('#bca78a');
        for (let k = 0; k < 5200; k++) {
          const c = random();
          fill(c < 0.37 ? '#72645145' : '#ffe0ad52', random() * 256, random() * 256, 1.6, 1.2);
        }
        for (let i = 0; i < 220; i++) {
          const u = random() ** 3 * 124,
            v = random() * 256;
          const x = i % 2 ? 250 - u : 6 + u;
          polygon(
            ['#d9a12d', '#855426', '#a66221', '#9c3f16'][i % 4]!,
            x - 3,
            v,
            x,
            v - 2,
            x + 3,
            v + 1,
            x + 1,
            v + 2,
          );
        }
      }
      g.restore();
    }
  });
  atlas.flipY = false;
  return atlas;
}

// Elevation of the glass façade for the reflection. The water shader
// projects each reflected sightline onto this vertical plane.
export function pavilionReflection() {
  const img = canvasTexture(768, 256, (g) => {
    g.fillStyle = '#2c484f';
    g.fillRect(0, 0, 768, 256);
    for (let i = 0; i < 36; i++) {
      g.fillStyle = ['#466672', '#8b9584', '#3e616a'][i % 3]!;
      g.fillRect(24 + i * 20, 46, 18, 92);
    }
    for (let i = 0; i < 5; i++) {
      g.fillStyle = '#9d3621';
      g.fillRect(54 + i * 138, 172, 102, 67);
      g.fillStyle = '#dd5825';
      g.fillRect(69 + i * 138, 172, 69, 67);
      g.fillStyle = '#243842';
      g.fillRect(93 + i * 138, 172, 33, 67);
    }
    g.fillStyle = '#ecd49f';
    g.fillRect(0, 147, 768, 11);
    for (let i = 0; i < 4; i++) {
      g.fillRect(92 + 192 * i, 52, 9, 180);
      g.beginPath();
      g.moveTo(192 * i, 5);
      g.lineTo(192 * i + 96, 43);
      g.lineTo(192 * i + 192, 5);
      g.strokeStyle = '#ffe3b6';
      g.lineWidth = 14;
      g.stroke();
    }
  });
  img.flipY = false;
  return img;
}
