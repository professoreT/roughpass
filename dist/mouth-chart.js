// Rough Pass mouth chart · eight simplified mouth shapes for lip sync, drawn in the same
// neutral black-and-white style as the study figure. Our own drawings, grouped by what the
// lips and jaw do rather than by every sound.
(() => {
  if (window.RoughPassMouth) return;
  const INK = '#141414';
  const DARK = '#2b2b2b';
  const TEETH = '#ffffff';

  const SHAPES = [
    {id: 'rest', label: 'Rest', key: '1', sounds: 'silence, listening'},
    {id: 'mbp', label: 'M B P', key: '2', sounds: 'lips pressed: m, b, p'},
    {id: 'ai', label: 'A I', key: '3', sounds: 'jaw open: ah, eye, h'},
    {id: 'e', label: 'E', key: '4', sounds: 'wide: eh, ee, ay'},
    {id: 'o', label: 'O', key: '5', sounds: 'round and open: oh, aw'},
    {id: 'u', label: 'U W', key: '6', sounds: 'small round: oo, w'},
    {id: 'fv', label: 'F V', key: '7', sounds: 'teeth on lip: f, v'},
    {id: 'cds', label: 'C D S', key: '8', sounds: 'teeth close: d, t, n, s, k, l, r'},
  ];
  const OPEN = new Set(['ai', 'e', 'o']);
  const CLOSED = new Set(['rest', 'mbp']);

  // Speech-engine viseme numbers (0–21) to chart shapes.
  const VISEME = {0: 'rest', 1: 'ai', 2: 'ai', 3: 'o', 4: 'e', 5: 'e', 6: 'e', 7: 'u', 8: 'o', 9: 'ai', 10: 'o', 11: 'ai',
    12: 'ai', 13: 'cds', 14: 'cds', 15: 'cds', 16: 'cds', 17: 'cds', 18: 'fv', 19: 'cds', 20: 'cds', 21: 'mbp'};

  function blob(ctx, path, fill, width) {
    ctx.beginPath();
    path();
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    ctx.strokeStyle = INK;
    ctx.lineWidth = width;
    ctx.stroke();
  }

  // Mouth centred at (x, y); w is the width of a relaxed mouth.
  function drawMouth(ctx, x, y, w, shape) {
    const line = Math.max(1.5, w / 22);
    ctx.save();
    ctx.translate(x, y);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    const h = w / 2;
    const ellipse = (rx, ry) => () => ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
    switch (shape) {
      case 'rest':
        blob(ctx, () => { ctx.moveTo(-h * .7, 0); ctx.quadraticCurveTo(0, h * .12, h * .7, 0); }, null, line);
        break;
      case 'mbp':
        // Lips pressed together: a firm, slightly shorter line with the lips rolled in.
        blob(ctx, () => { ctx.moveTo(-h * .6, 0); ctx.lineTo(h * .6, 0); }, null, line * 1.6);
        blob(ctx, () => { ctx.moveTo(-h * .4, h * .16); ctx.quadraticCurveTo(0, h * .26, h * .4, h * .16); }, null, line * .7);
        break;
      case 'ai':
        blob(ctx, ellipse(h * .72, h * .62), DARK, line);
        ctx.save();
        ctx.beginPath();
        ctx.ellipse(0, 0, h * .72, h * .62, 0, 0, Math.PI * 2);
        ctx.clip();
        ctx.fillStyle = TEETH;
        ctx.fillRect(-h, -h * .62, h * 2, h * .2);
        ctx.fillStyle = '#9a9a9a';
        ctx.beginPath();
        ctx.ellipse(0, h * .5, h * .45, h * .22, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        blob(ctx, ellipse(h * .72, h * .62), null, line);
        break;
      case 'e':
        blob(ctx, () => { ctx.moveTo(-h * .9, 0); ctx.quadraticCurveTo(0, -h * .5, h * .9, 0); ctx.quadraticCurveTo(0, h * .62, -h * .9, 0); }, DARK, line);
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(-h * .9, 0); ctx.quadraticCurveTo(0, -h * .5, h * .9, 0); ctx.quadraticCurveTo(0, h * .62, -h * .9, 0);
        ctx.clip();
        ctx.fillStyle = TEETH;
        ctx.fillRect(-h, -h * .5, h * 2, h * .34);
        ctx.fillRect(-h, h * .2, h * 2, h * .4);
        ctx.restore();
        blob(ctx, () => { ctx.moveTo(-h * .9, 0); ctx.quadraticCurveTo(0, -h * .5, h * .9, 0); ctx.quadraticCurveTo(0, h * .62, -h * .9, 0); }, null, line);
        break;
      case 'o':
        blob(ctx, ellipse(h * .42, h * .52), DARK, line * 1.2);
        break;
      case 'u':
        // Small pucker: a tight round opening with lip creases.
        blob(ctx, ellipse(h * .24, h * .27), DARK, line * 1.4);
        for (const angle of [-.5, .5, Math.PI - .5, Math.PI + .5]) {
          blob(ctx, () => { ctx.moveTo(Math.cos(angle) * h * .36, Math.sin(angle) * h * .36); ctx.lineTo(Math.cos(angle) * h * .5, Math.sin(angle) * h * .5); }, null, line * .6);
        }
        break;
      case 'fv':
        // Upper teeth resting on the lower lip.
        blob(ctx, () => { ctx.moveTo(-h * .62, -h * .05); ctx.quadraticCurveTo(0, -h * .3, h * .62, -h * .05); ctx.lineTo(h * .5, h * .12); ctx.lineTo(-h * .5, h * .12); ctx.closePath(); }, TEETH, line);
        blob(ctx, () => { ctx.moveTo(-h * .55, h * .12); ctx.quadraticCurveTo(0, h * .38, h * .55, h * .12); }, null, line);
        break;
      case 'cds':
        // Teeth nearly together, lips a little apart.
        blob(ctx, () => { ctx.moveTo(-h * .78, 0); ctx.quadraticCurveTo(0, -h * .22, h * .78, 0); ctx.quadraticCurveTo(0, h * .26, -h * .78, 0); }, TEETH, line);
        blob(ctx, () => { ctx.moveTo(-h * .62, h * .01); ctx.lineTo(h * .62, h * .01); }, null, line * .7);
        break;
      default:
        break;
    }
    ctx.restore();
  }

  // A plain round head facing the viewer, with brows that lift a little on open vowels.
  function drawFace(ctx, x, y, r, shape, {ghost = false} = {}) {
    ctx.save();
    ctx.globalAlpha = ghost ? .55 : 1;
    ctx.lineCap = 'round';
    blob(ctx, () => ctx.arc(x, y, r, 0, Math.PI * 2), '#fff', Math.max(2, r / 30));
    const lift = OPEN.has(shape) ? r * .05 : 0;
    ctx.fillStyle = INK;
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.ellipse(x + side * r * .36, y - r * .12, r * .06, r * .085, 0, 0, Math.PI * 2);
      ctx.fill();
      blob(ctx, () => { ctx.moveTo(x + side * r * .24, y - r * .34 - lift); ctx.quadraticCurveTo(x + side * r * .36, y - r * .4 - lift, x + side * r * .48, y - r * .33 - lift); }, null, Math.max(2, r / 34));
    }
    blob(ctx, () => { ctx.moveTo(x, y - r * .02); ctx.lineTo(x - r * .06, y + r * .16); ctx.lineTo(x + r * .04, y + r * .18); }, null, Math.max(1.5, r / 45));
    drawMouth(ctx, x, y + r * .5, r * .95, shape);
    ctx.restore();
  }

  window.RoughPassMouth = {SHAPES, OPEN, CLOSED, VISEME, drawMouth, drawFace};
})();
