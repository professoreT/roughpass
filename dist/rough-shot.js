const byId = id => document.getElementById(id);
const timeline = byId('rough-frame');
const background = byId('rough-background');
const tableHeight = byId('table-height');
const character = byId('character-position');
const play = byId('play-rough');
const feedback = byId('rough-feedback');

const width = 960;
const height = 540;
const fps = 24;
const reachStart = 37;
const cue = 85;
const lastFrame = Number(timeline.max);
const cupLeft = 740;
const fingertipY = 316;
const ink = '#182338';
const reference = {background: 'simple', tableHeight: 0, position: 50};
const startingPractice = {background: 'busy', tableHeight: -42, position: 42};
let playback = null;

function practiceSettings() {
  return {background: background.value, tableHeight: Number(tableHeight.value), position: Number(character.value)};
}

function layout(settings) {
  const characterX = width * settings.position / 100;
  return {characterX, reachShift: characterX - width / 2, tableY: 369 - settings.tableHeight};
}

function cupInReach(tableY) {
  const cupTop = tableY - 63;
  return fingertipY >= cupTop + 8 && fingertipY <= tableY - 8;
}

function pose(frame, settings) {
  const {characterX, reachShift, tableY} = layout(settings);
  const extension = 5 * Math.min(56, Math.max(0, frame - reachStart));
  const reachX = 500 + reachShift + extension;
  const levelContact = cupInReach(tableY);
  return {
    characterX, tableY,
    handX: levelContact ? Math.min(cupLeft, reachX) : reachX,
    handY: fingertipY + (1 - Math.min(1, extension / 90)) * 52,
    touches: levelContact && reachX >= cupLeft
  };
}

function firstContact(settings) {
  for (let frame = reachStart; frame <= lastFrame; frame += 1) {
    if (pose(frame, settings).touches) return frame;
  }
  return null;
}

function stroke(ctx, points, color, weight) {
  ctx.beginPath();
  ctx.moveTo(...points[0]);
  for (const point of points.slice(1)) ctx.lineTo(...point);
  ctx.strokeStyle = color;
  ctx.lineWidth = weight;
  ctx.stroke();
}

function oval(ctx, x, y, rx, ry, color, outline = ink) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fillStyle = color;
  ctx.fill();
  ctx.strokeStyle = outline;
  ctx.lineWidth = 6;
  ctx.stroke();
}

function drawBackground(ctx, busy) {
  ctx.fillStyle = '#e7edf2';
  ctx.fillRect(0, 0, width, height);
  ctx.fillStyle = '#d5ddd5';
  ctx.fillRect(0, 430, width, height - 430);
  if (!busy) return;
  for (let y = 40; y < 425; y += 75) {
    for (let x = 20; x < width; x += 75) {
      ctx.fillStyle = (x + y) % 2 ? '#b8a9c6' : '#c5bbc9';
      ctx.fillRect(x, y, 52, 50);
      stroke(ctx, [[x, y + 50], [x + 52, y]], '#7e6e89', 6);
    }
  }
}

function drawShot(canvas, settings, frame) {
  const ctx = canvas.getContext('2d');
  const {characterX, tableY, handX, handY, touches} = pose(frame, settings);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  drawBackground(ctx, settings.background === 'busy');

  stroke(ctx, [[685, tableY], [909, tableY]], ink, 10);
  for (const x of [708, 886]) stroke(ctx, [[x, tableY], [x, 480]], ink, 8);
  ctx.strokeStyle = ink;
  ctx.lineWidth = 6;
  ctx.strokeRect(cupLeft + 78, tableY - 48, 23, 29);
  ctx.fillStyle = '#d9f77a';
  ctx.fillRect(cupLeft + 3, tableY - 63, 78, 62);
  ctx.strokeRect(cupLeft + 3, tableY - 63, 78, 62);
  oval(ctx, cupLeft + 42, tableY - 63, 39, 9, '#f4f8d6');

  oval(ctx, characterX, 374, 66, 104, '#aa98d4');
  oval(ctx, characterX + 9, 244, 62, 67, '#f4c9a5');
  oval(ctx, characterX + 34, 231, 13, 13, '#fff');
  oval(ctx, characterX + 39, 231, 4, 5, ink);

  const arm = [[characterX + 35, 329], [(characterX + handX) / 2, handY + 36], [handX - 13, handY]];
  stroke(ctx, arm, ink, 25);
  stroke(ctx, arm, '#f4c9a5', 15);
  oval(ctx, handX - 13, handY, 10, 10, '#f4c9a5');
  if (touches) {
    stroke(ctx, [[cupLeft - 8, handY - 23], [cupLeft - 14, handY - 35]], '#6537a8', 5);
    stroke(ctx, [[cupLeft + 5, handY - 25], [cupLeft + 10, handY - 37]], '#6537a8', 5);
  }
}

function describePose(settings, frame) {
  const current = pose(frame, settings);
  let alignment = 'The hand is still reaching.';
  if (frame < reachStart) alignment = 'The character looks at the cup.';
  else if (current.touches) alignment = 'Fingertips touch the cup.';
  else if (current.handY < current.tableY - 63 + 8) alignment = 'The fingertips pass above the contact area.';
  else if (current.handY > current.tableY - 8) alignment = 'The fingertips pass below the contact area.';
  else if (frame >= cue) alignment = 'There is still a gap between the hand and cup.';
  return alignment + (settings.background === 'busy' ? ' Busy background.' : ' Simple background.');
}

function render() {
  const frame = Number(timeline.value);
  const practice = practiceSettings();
  byId('rough-frame-label').textContent = frame;
  byId('position-value').textContent = practice.position;
  byId('rough-cue').textContent = frame === cue ? 'Tap cue now · Frame 85' : 'Tap cue · Frame 85';
  byId('back-frame').setAttribute('aria-disabled', String(frame === 1));
  byId('forward-frame').setAttribute('aria-disabled', String(frame === lastFrame));
  for (const [name, settings] of [['reference', reference], ['practice', practice]]) {
    drawShot(byId(name + '-shot'), settings, frame);
    byId(name + '-readout').textContent = describePose(settings, frame);
  }
}

function stop() {
  if (playback !== null) cancelAnimationFrame(playback);
  playback = null;
  play.textContent = 'Play from start';
}

function jump(frame) {
  stop();
  timeline.value = Math.max(1, Math.min(lastFrame, frame));
  render();
}

timeline.addEventListener('input', () => jump(Number(timeline.value)));
byId('back-frame').addEventListener('click', event => {
  if (event.currentTarget.getAttribute('aria-disabled') === 'true') return;
  jump(Number(timeline.value) - 1);
});
byId('forward-frame').addEventListener('click', event => {
  if (event.currentTarget.getAttribute('aria-disabled') === 'true') return;
  jump(Number(timeline.value) + 1);
});
byId('cue-frame').addEventListener('click', () => jump(cue));
play.addEventListener('click', () => {
  if (playback !== null) {
    stop();
    return;
  }
  timeline.value = 1;
  render();
  play.textContent = 'Pause';
  const start = performance.now();
  function tick(now) {
    const elapsed = now - start;
    const frame = Math.min(lastFrame, 1 + Math.floor(elapsed * fps / 1000));
    if (frame !== Number(timeline.value)) {
      timeline.value = frame;
      render();
    }
    if (elapsed >= lastFrame * 1000 / fps) stop();
    else playback = requestAnimationFrame(tick);
  }
  playback = requestAnimationFrame(tick);
});

for (const control of [background, tableHeight, character]) {
  control.addEventListener('input', () => {
    stop();
    feedback.textContent = '';
    render();
  });
}

byId('check-rough').addEventListener('click', () => {
  jump(cue);
  const settings = practiceSettings();
  const contact = firstContact(settings);
  let message;
  if (contact === cue) message = 'The fingertips first touch on frame 85, on the tap cue.';
  else if (contact === null) message = 'The hand misses the cup. Check its height and the gap at frame 85.';
  else message = 'First contact is on frame ' + contact + '. The tap is on frame 85.';
  feedback.textContent = message + (settings.background === 'busy'
    ? ' Compare the hand against a simple background.'
    : ' What did your adjustment change?');
});

byId('reset-rough').addEventListener('click', () => {
  background.value = startingPractice.background;
  tableHeight.value = startingPractice.tableHeight;
  character.value = startingPractice.position;
  feedback.textContent = '';
  jump(cue);
});

const tiers = [...document.querySelectorAll('[data-tier]')];
for (const button of tiers) {
  button.addEventListener('click', () => {
    stop();
    for (const candidate of tiers) {
      candidate.setAttribute('aria-pressed', String(candidate === button));
      byId(candidate.dataset.tier).hidden = candidate !== button;
    }
    byId('rough-adjustments').hidden = button.dataset.tier !== 'explore';
  });
}

byId('copy-checklist').addEventListener('click', async () => {
  const items = [...byId('rough-checklist').querySelectorAll('li')];
  const text = items.map((item, i) => (i + 1) + '. ' + item.textContent.trim()).join('\n');
  try {
    await navigator.clipboard.writeText(text);
    byId('copy-status').textContent = 'Checklist copied.';
  } catch {
    const preview = byId('checklist-text');
    preview.value = text;
    preview.hidden = false;
    byId('checklist-label').hidden = false;
    preview.focus();
    preview.select();
    byId('copy-status').textContent = 'Use your device’s copy command to copy the selected checklist.';
  }
});
render();
