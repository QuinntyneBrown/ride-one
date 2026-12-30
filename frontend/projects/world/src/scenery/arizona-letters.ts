import { canvasTexture } from './world-kit';

// The upper half holds highway shields. The lower half uses 256 × 128 cells,
// addressed from the top left by the matching panels in tools/blender/route66.py.
const boards = [
  ['WIGWAM MOTEL', 'HOLBROOK     •     ARIZONA', '#147456', '#fff5d4'],
  ['VACANCY', 'OFFICE', '#ff6443', '#2d3134'],
  ['METEOR CITY', 'TRADING POST', '#8d3c23', '#f4c664'],
  ['SNOW CAP', 'MALTS      •      BURGERS', '#1f344d', '#faf0d0'],
  ['BURGERS', '', '#fff2cc', '#c03123'],
  ['Angel’s', 'BARBER SHOP', '#b92024', '#e8ebe1'],
  ['Richfield', 'SERVICE', '#ffd83b', '#2b4561'],
  ['THE RUSTY BOLT', 'ANTIQUES     •     GIFTS', '#ffe3b5', '#963622'],
  ['SUPAI', 'MOTEL', '#fa4749', '#17483e'],
  ['VACANCY', '', '#ffbf5f', '#632020'],
  ['SELIGMAN', 'HISTORIC ROUTE   66', '#f1cd7c', '#61432e'],
  ['COPPER CART', 'COFFEE    •    PIE', '#813319', '#ffcf47'],
  ['HACKBERRY', 'GENERAL STORE', '#952313', '#e7dfc9'],
  ['ICE', '', '#cf2820', '#fff8e8'],
  ['GAS', 'OIL', '#eff7df', '#a32822'],
  ['GARAGE', 'OPEN', '#eedbb4', '#77412e'],
  ['Mr. D’z', 'ROUTE   66   DINER', '#fff0d3', '#c81a5d'],
  ['DINER', '', '#fbd8bb', '#c22853'],
  ['SANTA FE', '3759', '#ffefd4', '#24242c'],
  ['POWERHOUSE', 'VISITOR CENTER', '#933123', '#dedac6'],
  ['KINGMAN', 'ARIZONA', '#fff4cc', '#12656a'],
  ['COOL SPRINGS', 'CABINS   •   TASTY FOODS', '#fff5da', '#982d29'],
  ['OATMAN', '1902     HOTEL', '#482917', '#e2bf89'],
  ['GENERAL STORE', 'CANDY   •   ICE CREAM', '#ffdfa6', '#8b391d'],
  ['SALOON', 'POOL  HALL', '#352820', '#eeddbb'],
  ['OATMAN', 'ARIZONA', '#faf1d5', '#823127'],
  ['BURRO FLATS', 'TRADING POST', '#773921', '#e9c47f'],
  ['POST OFFICE', '', '#ecd3ae', '#4d4740'],
  ['ROUTE 66', 'SOUVENIRS', '#f6df99', '#255967'],
  ['DINER', 'ROOT BEER', '#d82b69', '#ffebc4'],
  ['KINGMAN', 'MOTOR COURT', '#fdf1e3', '#a44524'],
  ['HOTEL', 'BRUNSWICK', '#f2e8c9', '#215f54'],
] as const;

export function arizonaLetters(highway: HTMLImageElement) {
  const map = canvasTexture(1024, 2048, (g) => {
    g.drawImage(highway, 0, 0, 1024, 1024);
    g.translate(0, 1024);
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    boards.forEach(([title, subtitle, ink, base], i) => {
      g.save();
      g.translate((i % 4) * 256, Math.floor(i / 4) * 128);
      const neon = [0, 1, 4, 8, 9, 16, 17].includes(i);
      const script = [5, 6, 8, 16].includes(i);
      const old = [7, 10, 18, 22, 23, 24, 25, 26, 27, 31].includes(i);
      g.beginPath();
      g.roundRect(2, 2, 252, 124, neon ? 17 : 4);
      g.fillStyle = base;
      g.fill();
      g.strokeStyle = ink;
      g.lineWidth = 4;
      g.strokeRect(9, 9, 238, 110);
      g.fillStyle = ink;
      if (neon) {
        g.shadowColor = ink;
        g.shadowBlur = 6;
      }
      g.font = script
        ? 'italic bold 66px Georgia, serif'
        : '900 ' + (subtitle ? 55 : 70) + 'px ' + (old ? 'Georgia, serif' : 'Arial, sans-serif');
      g.fillText(title, 128, subtitle ? 47 : 68, 219);
      if (subtitle) {
        g.font =
          'bold ' +
          (i === 18 || i === 22 || i === 8 ? 49 : 31) +
          'px ' +
          (old ? 'Georgia, serif' : 'Arial, sans-serif');
        g.fillText(subtitle, 128, 91, 221);
      }
      g.shadowBlur = 0;
      if (neon)
        for (let j = 0; j < 18; j++) {
          g.fillStyle = '#fff5ce';
          g.fillRect(17 + j * 12.8, 7, 3.5, 4);
          g.fillRect(17 + j * 12.8, 117, 3.5, 4);
        }
      if (old) {
        g.fillStyle = '#52250d33';
        for (let j = 1; j < 200; j++)
          g.fillRect(6 + ((173 * j) % 244), 7 + ((j * j * 53) % 113), (j % 5) + 1, 2);
      }
      g.restore();
    });
  });
  map.flipY = false;
  return map;
}
