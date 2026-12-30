import { canvasTexture } from './world-kit';

// Four columns of boards, matching the plates and shopfronts in provence.py.
const boards = [
  ['VALENSOLE', 'Plateau de Valensole', '#252728', '#fffdec'],
  ['LES OLIVIERS', 'Huile du domaine', '#767825', '#fff1c5'],
  ['MIEL', 'de lavande', '#743217', '#ffc552'],
  ['VALENSOLE', '', '#191c19', '#fffdf5'],
  ['PUIMOISSON', '', '#231f20', '#fffdf9'],
  ['DISTILLERIE', 'Lavande du plateau', '#493770', '#fdf0d3'],
  ['D 8', '', '#151500', '#ffca1b'],
  ['GRÉOUX-LES-BAINS', '13   ›', '#242522', '#fffee8'],
  ['COOPÉRATIVE', 'VALENSOLE', '#256349', '#f4ebcf'],
  ['MIEL', 'LAVANDIN', '#5d3678', '#ffe3a6'],
  ['BOULANGERIE', '', '#fff2cd', '#894427'],
  ['CAFÉ DE LA PLACE', '', '#ffeece', '#294e44'],
  ['LE GLACIER', '', '#fff4dd', '#34698d'],
  ['SAVONS', '', '#fef0d4', '#485779'],
  ['LAVANDE', '', '#fff1ca', '#69509b'],
  ['MIEL DU PAYS', '', '#452414', '#f4b03c'],
] as const;

export function villageSigns() {
  const map = canvasTexture(1024, 512, (g) => {
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    boards.forEach(([title, subtitle, ink, base], i) => {
      g.save();
      g.translate((i % 4) * 256, Math.floor(i / 4) * 128);
      g.fillStyle = base;
      g.fillRect(0, 0, 256, 128);
      g.lineWidth = i === 3 || i === 4 ? 9 : 5;
      g.strokeStyle = i === 0 ? '#367c4c' : i === 3 || i === 4 ? '#cf342d' : ink;
      g.beginPath();
      g.roundRect(6, 6, 244, 116, 8);
      g.stroke();
      const road = [0, 3, 4, 6, 7, 8].includes(i);
      g.font =
        'bold ' +
        (i === 6 ? 91 : subtitle ? 53 : 66) +
        'px ' +
        (road ? 'Arial, sans-serif' : 'Georgia, serif');
      g.fillStyle = ink;
      g.fillText(title, 128, subtitle ? 46 : 67, 217);
      if (subtitle) {
        g.font =
          'bold ' + (i === 0 ? 27 : 41) + 'px ' + (road ? 'Arial, sans-serif' : 'Georgia, serif');
        if (i === 0) g.fillStyle = '#377b49';
        g.fillText(subtitle, i === 0 ? 145 : 128, 94, i === 0 ? 178 : 210);
      }
      if (i === 0) {
        g.lineWidth = 2;
        for (const x of [22, 43]) {
          g.beginPath();
          g.arc(x, 99, 8, 0, Math.PI * 2);
          g.stroke();
        }
        g.beginPath();
        g.moveTo(22, 99);
        g.lineTo(30, 87);
        g.lineTo(34, 99);
        g.lineTo(22, 99);
        g.moveTo(43, 99);
        g.lineTo(38, 83);
        g.lineTo(43, 83);
        g.moveTo(31, 90);
        g.lineTo(39, 90);
        g.lineTo(34, 99);
        g.stroke();
      }
      g.restore();
    });
  });
  map.flipY = false;
  return map;
}
