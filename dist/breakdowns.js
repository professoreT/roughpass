const byId = id => document.getElementById(id);
const timeline = byId('reach-frame');
const lift = byId('lift');
const play = byId('play-reach');
const middle = 13;
const last = Number(timeline.max);
const fps = 24;
const baseline = 198;
const ink = '#182338';
const shoulder = [132, 176];
let playback = null;

function wrist(frame, rise) {
  const progress = (frame - 1) / (last - 1);
  return [191 + 267 * progress, baseline - 4 * rise * progress * (1 - progress)];
}

function elbowFor([x, y]) {
  const upper = 174;
  const forearm = 158;
  const dx = x - shoulder[0];
  const dy = y - shoulder[1];
  const distance = Math.hypot(dx, dy);
  const along = (upper ** 2 - forearm ** 2 + distance ** 2) / (2 * distance);
  const down = Math.sqrt(Math.max(0, upper ** 2 - along ** 2));
  return [
    shoulder[0] + (dx * along - dy * down) / distance,
    shoulder[1] + (dy * along + dx * down) / distance
  ];
}

function stroke(ctx, points, color, weight) {
  ctx.beginPath();
  ctx.moveTo(...points[0]);
  for (const point of points.slice(1)) ctx.lineTo(...point);
  ctx.strokeStyle = color;
  ctx.lineWidth = weight;
  ctx.stroke();
}

function oval(ctx, x, y, rx, ry, fill, edge = ink) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = edge;
  ctx.lineWidth = 4;
  ctx.stroke();
}

function drawReach(canvas, frame, rise) {
  const ctx = canvas.getContext('2d');
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.fillStyle = '#e7edf2';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = '#d5ddd5';
  ctx.fillRect(0, 286, canvas.width, 74);
  stroke(ctx, [[470, 241], [592, 241]], ink, 8);
  stroke(ctx, [[486, 242], [486, 295]], ink, 7);
  stroke(ctx, [[577, 242], [577, 295]], ink, 7);
  ctx.strokeStyle = ink;
  ctx.lineWidth = 5;
  ctx.strokeRect(527, 194, 20, 27);
  ctx.fillStyle = '#d9f77a';
  ctx.fillRect(480, 181, 51, 59);
  ctx.strokeRect(480, 181, 51, 59);
  oval(ctx, 505, 181, 25, 6, '#f4f8d6');

  const path = Array.from({length: last}, (_, i) => wrist(i + 1, rise));
  ctx.setLineDash([8, 7]);
  stroke(ctx, path, '#6537a8', 4);
  ctx.setLineDash([]);

  oval(ctx, 87, 229, 47, 81, '#aa98d4');
  oval(ctx, 94, 134, 47, 56, '#f4c9a5');
  oval(ctx, 115, 128, 9, 10, '#fff');
  oval(ctx, 118, 128, 3, 4, ink);

  const hand = wrist(frame, rise);
  const arm = [shoulder, elbowFor(hand), hand];
  stroke(ctx, arm, ink, 21);
  stroke(ctx, arm, '#f4c9a5', 13);
  oval(ctx, hand[0] + 10, hand[1], 12, 10, '#f4c9a5');
  for (const marker of [1, middle, last]) {
    const [x, y] = path[marker - 1];
    oval(ctx, x, y, 5, 5, marker === middle ? '#d9f77a' : '#fff', '#6537a8');
  }
}

function describe(frame, rise) {
  const height = Math.round(baseline - wrist(frame, rise)[1]);
  const path = rise > 0 ? 'Lifted reach' : 'Direct reach';
  const drawing = frame === 1 ? 'Start key' : frame === middle ? 'Breakdown' : frame === last ? 'Finish key' : 'In-between';
  const position = height ? ' · Wrist ' + height + ' px above the key poses.' : ' · Wrist level with the key poses.';
  return path + ' · ' + drawing + position;
}

function render() {
  const frame = Number(timeline.value);
  byId('reach-frame-label').textContent = frame;
  byId('lift-value').textContent = lift.value;
  byId('prev-reach').setAttribute('aria-disabled', String(frame === 1));
  byId('next-reach').setAttribute('aria-disabled', String(frame === last));
  for (const [name, rise] of [['reference', 0], ['practice', Number(lift.value)]]) {
    drawReach(byId(name + '-reach'), frame, rise);
    byId(name + '-pose').textContent = describe(frame, rise);
  }
}

function stop() {
  if (playback !== null) cancelAnimationFrame(playback);
  playback = null;
  play.textContent = 'Play both';
}

function jump(frame) {
  stop();
  timeline.value = Math.max(1, Math.min(last, frame));
  render();
}

timeline.addEventListener('input', () => jump(Number(timeline.value)));
lift.addEventListener('input', () => jump(middle));
byId('prev-reach').addEventListener('click', event => {
  if (event.currentTarget.getAttribute('aria-disabled') === 'true') return;
  jump(Number(timeline.value) - 1);
});
byId('next-reach').addEventListener('click', event => {
  if (event.currentTarget.getAttribute('aria-disabled') === 'true') return;
  jump(Number(timeline.value) + 1);
});
byId('middle-reach').addEventListener('click', () => jump(middle));
byId('reset-reach').addEventListener('click', () => {
  lift.value = lift.defaultValue;
  jump(middle);
});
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
    const frame = Math.min(last, 1 + Math.floor(elapsed * fps / 1000));
    if (frame !== Number(timeline.value)) {
      timeline.value = frame;
      render();
    }
    if (elapsed >= last * 1000 / fps) stop();
    else playback = requestAnimationFrame(tick);
  }
  playback = requestAnimationFrame(tick);
});

const tiers = [...document.querySelectorAll('[data-tier]')];
for (const button of tiers) {
  button.addEventListener('click', () => {
    stop();
    for (const candidate of tiers) {
      candidate.setAttribute('aria-pressed', String(candidate === button));
      byId(candidate.dataset.tier).hidden = candidate !== button;
    }
    byId('edit-reach').hidden = button.dataset.tier !== 'explore';
  });
}
render();
