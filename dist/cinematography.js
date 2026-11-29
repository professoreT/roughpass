const byId = id => document.getElementById(id);
const width = 960;
const height = 540;
const colors = {ink: '#182338', paper: '#f4f6fa', violet: '#6537a8', teal: '#00665f', lime: '#d9f77a'};
const shots = ['wide', 'medium', 'insert', 'reaction'];
const shotNames = {wide: 'Wide', medium: 'Medium', insert: 'Insert', reaction: 'Reaction'};
const reference = {look: 'cup', cut: 'cup', side: 'same', placement: 'balanced', busy: false, edgeTitle: false};
const readPractice = () => ({
  look: byId('look').value,
  cut: byId('cut').value,
  side: byId('camera-side').value,
  placement: byId('placement').value,
  busy: byId('busy').checked,
  edgeTitle: byId('edge-title').checked
});
let shot = shots[0];

function framing(kind, settings) {
  const flip = kind !== 'wide' && settings.side === 'opposite';
  const rightThird = kind === 'insert' || (kind !== 'wide' && settings.look === 'clock');
  const position = settings.placement === 'edge' ? 52
    : settings.placement === 'center' ? width / 2
    : width * (rightThird ? 2 : 1) / 3;
  const focusRadius = {wide: 59, medium: 95, insert: 94, reaction: 124}[kind];
  const lookDirection = (settings.look === 'cup' ? 1 : -1) * (flip ? -1 : 1);
  return {flip, position, focusRadius, lookDirection};
}

function line(ctx, points, color = colors.ink, weight = 6) {
  ctx.beginPath();
  ctx.moveTo(...points[0]);
  for (const point of points.slice(1)) ctx.lineTo(...point);
  ctx.strokeStyle = color;
  ctx.lineWidth = weight;
  ctx.stroke();
}

function ellipse(ctx, x, y, rx, ry, fill, stroke = colors.ink) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = stroke;
  ctx.lineWidth = 6;
  ctx.stroke();
}

function cup(ctx, x, y, size) {
  ctx.strokeStyle = colors.ink;
  ctx.lineWidth = 6;
  ctx.strokeRect(x + size * .45, y - size * .12, size * .33, size * .38);
  ctx.fillStyle = colors.lime;
  ctx.fillRect(x - size / 2, y - size / 2, size, size);
  ctx.strokeRect(x - size / 2, y - size / 2, size, size);
  ellipse(ctx, x, y - size / 2, size / 2, size / 8, '#f4f8d6');
}

function clock(ctx, x, y, radius) {
  ellipse(ctx, x, y, radius, radius, '#fff');
  line(ctx, [[x, y - radius / 2], [x, y], [x + radius * .4, y + radius * .25]]);
}

function actor(ctx, x, y, scale, direction, reacting) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ellipse(ctx, 0, 118, 95, 86, '#c4b5e4');
  ellipse(ctx, 0, 0, 84, 97, '#f4c9a5');
  for (const eyeX of [-29, 29]) {
    ellipse(ctx, eyeX, -12, 20, reacting ? 23 : 17, '#fff');
    ellipse(ctx, eyeX + direction * 9, -12, 6, 8, colors.ink);
  }
  if (reacting) ellipse(ctx, 0, 48, 18, 15, colors.paper);
  else line(ctx, [[-18, 47], [18, 47]]);
  ctx.restore();
}

function backdrop(ctx, busy) {
  ctx.fillStyle = '#e7edf2';
  ctx.fillRect(0, 0, width, height);
  ctx.fillStyle = '#d5ddd5';
  ctx.fillRect(0, 398, width, 142);
  if (!busy) return;
  for (let x = 14; x < width; x += 67) {
    for (let y = 15; y < 392; y += 66) {
      ctx.fillStyle = (x + y) % 3 === 0 ? '#cec0dd' : '#bacfd0';
      ctx.fillRect(x, y, 39, 30);
      line(ctx, [[x, y + 30], [x + 39, y]], '#8c819d', 3);
    }
  }
}

function drawGuides(ctx) {
  if (byId('thirds').checked) {
    ctx.setLineDash([4, 8]);
    for (const fraction of [1 / 3, 2 / 3]) {
      const x = width * fraction;
      const y = height * fraction;
      line(ctx, [[x, 0], [x, height]], colors.ink, 3);
      line(ctx, [[0, y], [width, y]], colors.ink, 3);
    }
  }
  for (const [id, margin, color, dash] of [
    ['action-safe', .05, colors.teal, [18, 8]],
    ['title-safe', .10, colors.violet, [5, 8]]
  ]) {
    if (!byId(id).checked) continue;
    ctx.setLineDash(dash);
    ctx.strokeStyle = color;
    ctx.lineWidth = 5;
    ctx.strokeRect(width * margin, height * margin, width * (1 - 2 * margin), height * (1 - 2 * margin));
  }
  ctx.setLineDash([]);
}

function drawShot(canvas, kind, settings) {
  const ctx = canvas.getContext('2d');
  const {flip, position, lookDirection} = framing(kind, settings);
  backdrop(ctx, settings.busy);
  const sidePosition = flip ? width - position : position;
  if (kind === 'wide') {
    const cupX = Math.min(position + 350, 850);
    line(ctx, [[cupX - 112, 365], [cupX + 112, 365]]);
    line(ctx, [[cupX - 92, 368], [cupX - 92, 460]]);
    line(ctx, [[cupX + 92, 368], [cupX + 92, 460]]);
    actor(ctx, position, 286, .62, lookDirection, false);
    cup(ctx, cupX, 332, 55);
    // The clock sits to the character's left in the established geography.
    clock(ctx, Math.max(32, position - 150), 132, 27);
  } else if (kind === 'insert') {
    if (settings.cut === 'cup') {
      line(ctx, [[0, 362], [width, 362]]);
      cup(ctx, sidePosition, 304, 120);
    } else {
      clock(ctx, width - sidePosition, 255, 60);
    }
  } else {
    actor(ctx, sidePosition, 235, kind === 'reaction' ? 1.3 : 1, lookDirection, kind === 'reaction');
    const tip = sidePosition + lookDirection * (kind === 'reaction' ? 145 : 121);
    line(ctx, [[sidePosition + lookDirection * 90, 212], [tip, 212]], colors.violet, 5);
    line(ctx, [[tip - lookDirection * 9, 202], [tip, 212], [tip - lookDirection * 9, 222]], colors.violet, 5);
  }
  const titleX = settings.edgeTitle ? 22 : 115;
  ctx.font = '700 28px system-ui, sans-serif';
  ctx.fillStyle = colors.ink;
  ctx.fillText('THE CUP', titleX, 94);
  drawGuides(ctx);
}

function directionLabel(direction) {
  return direction > 0 ? 'screen right' : 'screen left';
}

function describeShot(kind, settings) {
  const direction = directionLabel(framing(kind, settings).lookDirection);
  if (kind === 'wide') return 'Wide · Character left of the cup. Clock to their left. The camera establishes both sides.';
  if (kind === 'insert') return 'Insert · The next shot reveals the ' + settings.cut + '.';
  if (kind === 'medium') return 'Medium · The character glances ' + direction + ' toward the ' + settings.look + '.';
  return 'Reaction · The character’s eyes widen while looking ' + direction + ' toward the ' + settings.look + '.';
}

function safeReport(kind, settings) {
  const {position, focusRadius} = framing(kind, settings);
  const outsideAction = position - focusRadius < width * .05 || position + focusRadius > width * .95;
  const subject = kind === 'insert' ? 'The object' : 'The character’s silhouette';
  return subject + (outsideAction ? ' crosses the action-safe edge.' : ' stays inside action safe.') +
    (settings.edgeTitle ? ' The title crosses the title-safe edge.' : ' The title stays inside title safe.');
}

function cutReport(settings) {
  const eyeline = settings.look === settings.cut
    ? 'The insert matches the object the character looks at.'
    : 'The character looks toward the ' + settings.look + ', but the insert shows the ' + settings.cut + '. Compare the change in meaning.';
  const continuity = settings.side === 'same'
    ? ' The cut stays on the same side of the line.'
    : ' The cut crosses the line and reverses the established screen direction.';
  return eyeline + continuity;
}

function drawAxis(settings) {
  const ctx = byId('axis').getContext('2d');
  ctx.fillStyle = colors.paper;
  ctx.fillRect(0, 0, width, 240);
  ctx.setLineDash([12, 12]);
  line(ctx, [[54, 120], [900, 120]], colors.ink, 4);
  ctx.setLineDash([]);
  ellipse(ctx, 240, 120, 20, 20, '#c4b5e4');
  ellipse(ctx, 718, 120, 20, 20, colors.lime);
  const nextY = settings.side === 'same' ? 188 : 51;
  ellipse(ctx, 490, 188, 19, 19, '#fff');
  ellipse(ctx, 595, nextY, 19, 19, '#d1ece6');
  ctx.font = '700 25px system-ui, sans-serif';
  ctx.fillStyle = colors.ink;
  ctx.fillText('Character', 178, 86);
  ctx.fillText('Cup', 695, 86);
  ctx.fillText('A', 481, 197);
  ctx.fillText('B', 586, nextY + 9);
  byId('axis-note').textContent = 'Overhead map · Camera A establishes the set. Camera B is ' +
    (settings.side === 'same' ? 'on the same side of the character–cup line.' : 'across the character–cup line.');
}

function shotNotes(settings) {
  return ['Storyboard notes · 1920 × 1080 (16:9)', ...shots.map(kind => describeShot(kind, settings)),
    'Selected panel: ' + shotNames[shot], cutReport(settings), safeReport(shot, settings)].join('\n');
}

function render() {
  const practice = readPractice();
  drawShot(byId('reference-board'), shot, reference);
  drawShot(byId('practice-board'), shot, practice);
  byId('reference-note').textContent = describeShot(shot, reference);
  byId('practice-note').textContent = describeShot(shot, practice) +
    (practice.busy ? ' The background has more marks competing for attention.' : '');
  drawAxis(practice);
  byId('cut-result').textContent = cutReport(practice);
  byId('safe-result').textContent = safeReport(shot, practice);
  byId('previous-shot').setAttribute('aria-disabled', String(shot === shots[0]));
  byId('next-shot').setAttribute('aria-disabled', String(shot === shots.at(-1)));
  for (const button of document.querySelectorAll('[data-shot]')) {
    button.setAttribute('aria-pressed', String(button.dataset.shot === shot));
  }
  byId('copy-result').textContent = '';
  if (!byId('board-notes').hidden) byId('board-notes').value = shotNotes(practice);
}

const shotButtons = [...document.querySelectorAll('[data-shot]')];
for (const button of shotButtons) {
  button.addEventListener('click', () => { shot = button.dataset.shot; render(); });
}
function stepShot(amount) {
  const next = shots[shots.indexOf(shot) + amount];
  if (!next) return;
  shot = next;
  render();
}
byId('previous-shot').addEventListener('click', () => stepShot(-1));
byId('next-shot').addEventListener('click', () => stepShot(1));

const tiers = [...document.querySelectorAll('[data-tier]')];
for (const button of tiers) {
  button.addEventListener('click', () => {
    for (const candidate of tiers) {
      candidate.setAttribute('aria-pressed', String(candidate === button));
      byId(candidate.dataset.tier).hidden = candidate !== button;
    }
    byId('explore-controls').hidden = button.dataset.tier !== 'explore';
  });
}

function openLinkedControls() {
  const target = window.location.hash.slice(1);
  if (target === 'stage-cut' || target === 'frame-guides') {
    tiers.find(button => button.dataset.tier === 'explore').click();
    byId(target).scrollIntoView();
  }
}
window.addEventListener('hashchange', openLinkedControls);
openLinkedControls();

for (const id of ['look', 'cut', 'camera-side', 'busy', 'thirds', 'action-safe', 'title-safe', 'placement', 'edge-title']) {
  byId(id).addEventListener('change', render);
}
byId('reset-cinematography').addEventListener('click', () => {
  byId('look').value = reference.look;
  byId('cut').value = reference.cut;
  byId('camera-side').value = reference.side;
  byId('placement').value = reference.placement;
  byId('busy').checked = reference.busy;
  byId('edge-title').checked = reference.edgeTitle;
  render();
});
byId('copy-board').addEventListener('click', async () => {
  const notes = shotNotes(readPractice());
  try {
    await navigator.clipboard.writeText(notes);
    byId('copy-result').textContent = 'Shot notes copied.';
  } catch {
    const preview = byId('board-notes');
    preview.value = notes;
    preview.hidden = false;
    byId('board-notes-label').hidden = false;
    preview.focus();
    preview.select();
    byId('copy-result').textContent = 'Use your device’s copy command to copy the selected notes.';
  }
});
render();
