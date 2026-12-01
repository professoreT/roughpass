const reference = [0, 31, 56, 75, 88, 96, 100];
// Students edit frames 5 and 6 (indexes 4 and 5). The start stalls at frame 5, then lurches at frame 6.
const initial = [0, 28, 52, 72, 78, 97, 100];
const practice = [...initial];
const get = id => document.getElementById(id);
const frame = get('frame');
const position = get('position');
const marker = get('drag-marker');
const marker6 = get('drag-marker-6');
const position6 = get('position-6');
const checkText = get('spacing-check-text');
const track = get('practice-track');
const chart = get('chart-body');
const copyStatus = get('copy-status');
const chartText = get('chart-text');
const chartLabel = get('chart-label');
const play = get('play');
const motionAnnouncement = get('motion-announcement');
let timer = null;

const motionPaths = [
  {values: reference, track: get('reference-track'), readout: get('reference-readout'), gapBar: get('reference-gap')},
  {values: practice, track, readout: get('practice-readout'), gapBar: get('practice-gap')},
];
for (const path of motionPaths) {
  path.dots = path.values.map(() => {
    const dot = document.createElement('span');
    dot.className = 'motion-dot';
    path.track.append(dot);
    return dot;
  });
}

function gap(values, index) {
  return index === 0 ? '—' : values[index] - values[index - 1];
}

const chartRows = reference.map((value, index) => {
  const row = chart.insertRow();
  const label = document.createElement('th');
  label.scope = 'row';
  label.textContent = index + 1;
  row.append(label);
  for (const entry of [value, gap(reference, index), practice[index], gap(practice, index)]) {
    row.insertCell().textContent = entry;
  }
  return row;
});

function render(announce = false) {
  const index = Number(frame.value) - 1;
  get('frame-number').textContent = index + 1;
  frame.setAttribute('aria-valuetext', `Frame ${index + 1} of ${reference.length}`);
  for (const path of motionPaths) {
    const distance = index === 0 ? 0 : gap(path.values, index);
    path.track.style.setProperty('--position', path.values[index] + '%');
    path.dots.forEach((dot, dotIndex) => dot.style.setProperty('--dot-position', path.values[dotIndex] + '%'));
    path.readout.textContent = `Position ${path.values[index]}% · ${index === 0 ? 'Start of path' : `Moved ${distance}% since the last frame`}`;
    path.gapBar.style.setProperty('--gap-width', distance + '%');
  }
  track.style.setProperty('--marker-position', practice[4] + '%');
  track.style.setProperty('--marker-6-position', practice[5] + '%');
  renderCheck();
  chartRows.forEach((row, rowIndex) => {
    row.cells[3].textContent = practice[rowIndex];
    row.cells[4].textContent = gap(practice, rowIndex);
    row.setAttribute('aria-current', String(index === rowIndex));
  });
  if (!chartText.hidden) chartText.value = serializeChart();
  if (announce) {
    const describe = values => index === 0
      ? `at ${values[index]}% of the path`
      : `at ${values[index]}% of the path, moved ${gap(values, index)}% since the previous frame`;
    const text = `Frame ${index + 1}. Reference ${describe(reference)}. Your Try ${describe(practice)}.`;
    if (motionAnnouncement.textContent !== text) motionAnnouncement.textContent = text;
  }
}

function setFrame(value, announce = false) {
  frame.value = Math.max(1, Math.min(reference.length, value));
  render(announce);
}

function setPractice(value, announce = true, index = 4) {
  // Keep each edited frame strictly between its neighbours so the order never flips.
  const low = practice[index - 1] + 1;
  const high = practice[index + 1] - 1;
  practice[index] = Math.max(low, Math.min(high, Math.round(value)));
  position.value = practice[4];
  position6.value = practice[5];
  position.max = practice[5] - 1;
  position6.min = practice[4] + 1;
  copyStatus.textContent = '';
  setFrame(index + 1, announce);
}

// Check it: from frame 3 on, every gap must be smaller than the one before.
function renderCheck() {
  const gaps = [3, 4, 5, 6].map(index => practice[index] - practice[index - 1]);
  const bad = gaps.findIndex((value, index) => index > 0 && value >= gaps[index - 1]);
  const text = bad === -1
    ? `Smooth stop. From frame 3 on, the gaps are ${gaps.join('%, ')}%, and each is smaller than the one before.`
    : `Not yet. Frame ${bad + 3} to ${bad + 4} moves ${gaps[bad]}%, which is not smaller than the ${gaps[bad - 1]}% before it.`;
  if (checkText.textContent !== text) checkText.textContent = text;
}

function stop() {
  clearInterval(timer);
  timer = null;
  play.textContent = 'Play both';
}

document.querySelectorAll('[data-tier]').forEach(button => {
  button.addEventListener('click', () => {
    const selected = button.dataset.tier;
    document.querySelectorAll('[data-tier]').forEach(candidate => {
      const active = candidate === button;
      candidate.setAttribute('aria-pressed', String(active));
      get(candidate.dataset.tier).hidden = !active;
    });
    get('edit').hidden = selected !== 'explore';
    marker.hidden = selected !== 'explore';
    marker6.hidden = selected !== 'explore';
  });
});

frame.addEventListener('input', () => {
  stop();
  render(true);
});
get('prev').addEventListener('click', () => {
  stop();
  setFrame(Number(frame.value) - 1, true);
});
get('next').addEventListener('click', () => {
  stop();
  setFrame(Number(frame.value) + 1, true);
});
play.addEventListener('click', () => {
  if (timer !== null) {
    stop();
    render(true);
    return;
  }
  setFrame(1);
  play.textContent = 'Pause';
  timer = setInterval(() => {
    const next = Number(frame.value) + 1;
    setFrame(next, next === reference.length);
    if (next === reference.length) stop();
  }, 180);
});
position.addEventListener('change', () => {
  stop();
  setPractice(position.value === '' ? practice[4] : Number(position.value));
});
position6.addEventListener('change', () => {
  stop();
  setPractice(position6.value === '' ? practice[5] : Number(position6.value), true, 5);
});
get('reset').addEventListener('click', () => {
  stop();
  practice.splice(0, practice.length, ...initial);
  setPractice(initial[4]);
});
get('smooth-stop').addEventListener('click', () => {
  stop();
  practice[5] = 95;
  setPractice(86);
});

function moveMarker(event, announce, index) {
  const bounds = track.getBoundingClientRect();
  setPractice((event.clientX - bounds.left) / bounds.width * 100, announce, index);
}

for (const [handle, index] of [[marker, 4], [marker6, 5]]) {
  handle.addEventListener('pointerdown', event => {
    if (!event.isPrimary || event.button !== 0) return;
    stop();
    handle.setPointerCapture(event.pointerId);
    setFrame(index + 1);
  });
  handle.addEventListener('pointermove', event => {
    if (handle.hasPointerCapture(event.pointerId)) moveMarker(event, false, index);
  });
  handle.addEventListener('pointerup', event => {
    if (handle.hasPointerCapture(event.pointerId)) moveMarker(event, true, index);
  });
}

function serializeChart() {
  const columns = 'Frame,Reference position (%),Reference gap (%),Your Try position (%),Your Try gap (%)';
  return [columns, ...reference.map((value, index) =>
    [index + 1, value, gap(reference, index), practice[index], gap(practice, index)].join(',')
  )].join('\n');
}

get('copy').addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(serializeChart());
    copyStatus.textContent = 'Frame chart copied.';
  } catch {
    chartText.value = serializeChart();
    chartText.hidden = false;
    chartLabel.hidden = false;
    chartText.focus();
    chartText.select();
    copyStatus.textContent = 'Select and copy the frame chart text.';
  }
});
setPractice(initial[4], false);
setFrame(1);
