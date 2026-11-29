const find = id => document.getElementById(id);
const timeline = find('timeline');
const exposureControls = [...document.querySelectorAll('.exposure')];
const playToss = find('play-toss');
const chart = find('exposure-rows');
const strip = find('exposure-timeline');
const fallbackText = find('exposure-text');
const copyStatus = find('exposure-status');
const framesPerSecond = 24;
const finalFrame = Number(timeline.max);
const beats = [
  {name: 'Windup', first: 1, last: 6},
  {name: 'Release', first: 7, last: 12},
  {name: 'Settle', first: 13, last: finalFrame}
];
let tossTimer = null;
let stillTimer = null;
let still = 0;
let currentChart = [];
let highlightedDrawing = -1;

function exposureRows(exposures) {
  let drawing = 0;
  return beats.flatMap(({name, first, last}, beatIndex) => {
    const hold = exposures[beatIndex];
    const rows = [];
    for (let frame = first; frame <= last; frame += hold) {
      const end = Math.min(frame + hold - 1, last);
      rows.push({first: frame, last: end, hold: end - frame + 1, drawing: ++drawing, beat: name});
    }
    return rows;
  });
}

const referenceChart = exposureRows([1, 1, 1]);

function tossPosition(frame) {
  if (frame <= 6) return [22 - (frame - 1) * 2.2, 38 + (frame - 1) * 2];
  if (frame <= 12) {
    const t = (frame - 7) / 5;
    return [13 + 54 * t, 51 + 25 * Math.sin(Math.PI * t)];
  }
  const t = (frame - 13) / 10;
  return [72 + 14 * Math.min(t, 1), 47 - 18 * Math.min(t * 1.25, 1)];
}

function renderToss(announce = false) {
  const frame = Number(timeline.value);
  find('frame-count').textContent = frame;
  timeline.setAttribute('aria-valuetext', `Frame ${frame} of ${finalFrame}`);
  const descriptions = [];
  for (const [id, rows] of [['reference', referenceChart], ['practice', currentChart]]) {
    const drawing = rows.find(row => row.first <= frame && frame <= row.last);
    const [x, y] = tossPosition(drawing.first);
    const stage = find(id + '-toss');
    stage.style.setProperty('--x', x + '%');
    stage.style.setProperty('--y', y + '%');
    find(id + '-drawing').textContent = drawing.beat + ' · Drawing ' + drawing.drawing +
      ' · Frames ' + frameRange(drawing) + ' · Position ' + Math.round(x) + '%, height ' + Math.round(y) + '%';
    if (announce) {
      const label = id === 'reference' ? 'Reference' : 'Your Try';
      descriptions.push(`${label} drawing ${drawing.drawing}, ${drawing.beat}, ${drawing.hold === 1 ? `shown on frame ${drawing.first}` : `held on frames ${drawing.first} to ${drawing.last}`}.`);
    }
  }
  highlightExposure(frame);
  if (announce) {
    const status = find('toss-announcement');
    const text = `Frame ${frame}. ${descriptions.join(' ')}`;
    if (status.textContent !== text) status.textContent = text;
  }
}

function highlightExposure(frame) {
  const index = currentChart.findIndex(row => row.first <= frame && frame <= row.last);
  if (highlightedDrawing !== index) {
    chart.rows[highlightedDrawing]?.removeAttribute('aria-current');
    strip.children[highlightedDrawing]?.removeAttribute('data-current');
    chart.rows[index].setAttribute('aria-current', 'true');
    strip.children[index].setAttribute('data-current', '');
    highlightedDrawing = index;
  }
  const row = currentChart[index];
  find('exposure-current').textContent = 'Frame ' + frame + ' · Drawing ' + row.drawing + ' · Hold: ' + row.hold +
    (row.hold === 1 ? ' frame.' : ' frames.');
}

function frameRange(row) {
  return row.first === row.last ? String(row.first) : row.first + '–' + row.last;
}

function chartCsv() {
  return ['First frame,Last frame,Drawing,Hold frames,Beat', ...currentChart.map(
    row => [row.first, row.last, row.drawing, row.hold, row.beat].join(',')
  )].join('\n');
}

function updateChart() {
  currentChart = exposureRows(exposureControls.map(control => Number(control.value)));
  const seconds = finalFrame / framesPerSecond;
  const message = 'Reference: ' + referenceChart.length + ' drawings · Your Try: ' + currentChart.length +
    ' drawings · ' + seconds + ' second each at ' + framesPerSecond + ' fps.';
  find('drawing-count').textContent = message;
  find('chart-summary').textContent = message;
  chart.replaceChildren();
  strip.replaceChildren();
  highlightedDrawing = -1;
  for (const row of currentChart) {
    const chartRow = chart.insertRow();
    const label = document.createElement('th');
    label.scope = 'row';
    label.textContent = frameRange(row);
    chartRow.append(label);
    for (const value of [row.drawing, row.hold, row.beat]) chartRow.insertCell().textContent = value;
    const block = document.createElement('span');
    block.style.gridColumn = 'span ' + row.hold;
    block.textContent = row.drawing;
    strip.append(block);
  }
  copyStatus.textContent = '';
  if (!fallbackText.hidden) fallbackText.value = chartCsv();
  renderToss();
}

function stopToss() {
  clearInterval(tossTimer);
  tossTimer = null;
  playToss.textContent = 'Play both';
}

function stepToss(amount) {
  stopToss();
  timeline.value = Math.max(1, Math.min(finalFrame, Number(timeline.value) + amount));
  renderToss(true);
}

find('previous').addEventListener('click', () => stepToss(-1));
find('next').addEventListener('click', () => stepToss(1));
timeline.addEventListener('input', () => stepToss(0));
playToss.addEventListener('click', () => {
  if (tossTimer !== null) {
    stopToss();
    renderToss(true);
    return;
  }
  timeline.value = 1;
  renderToss();
  playToss.textContent = 'Pause';
  tossTimer = setInterval(() => {
    const frame = Number(timeline.value);
    if (frame === finalFrame) {
      stopToss();
      return;
    }
    timeline.value = frame + 1;
    renderToss(frame + 1 === finalFrame);
  }, 1000 / framesPerSecond);
});
for (const control of exposureControls) control.addEventListener('change', updateChart);
find('reset-exposure').addEventListener('click', () => {
  stopToss();
  for (const control of exposureControls) {
    control.value = [...control.options].find(option => option.defaultSelected).value;
  }
  timeline.value = timeline.defaultValue;
  updateChart();
});

find('copy-exposure').addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(chartCsv());
    copyStatus.textContent = 'Exposure chart copied.';
  } catch {
    fallbackText.value = chartCsv();
    fallbackText.hidden = false;
    find('exposure-label').hidden = false;
    fallbackText.focus();
    fallbackText.select();
    copyStatus.textContent = 'Use your device’s copy command to copy the selected text.';
  }
});

function stopStills() {
  clearInterval(stillTimer);
  stillTimer = null;
}

function nextStill(announce = false) {
  still = 1 - still;
  find('perception-stage').style.setProperty('--x', still ? '76%' : '24%');
  find('image-label').textContent = still ? 'Still B · right' : 'Still A · left';
  if (announce) {
    const status = find('still-announcement');
    const text = still ? 'Still B. The dot is on the right.' : 'Still A. The dot is on the left.';
    if (status.textContent !== text) status.textContent = text;
  }
}

function playStills(interval) {
  stopStills();
  let changes = 0;
  stillTimer = setInterval(() => {
    const finished = ++changes === 4;
    nextStill(finished);
    if (finished) stopStills();
  }, interval);
}
find('still').addEventListener('click', () => { stopStills(); nextStill(true); });
find('slow').addEventListener('click', () => playStills(650));
find('fast').addEventListener('click', () => playStills(150));
find('perception-stop').addEventListener('click', stopStills);

const tierButtons = [...document.querySelectorAll('[data-panel]')];
for (const button of tierButtons) {
  button.addEventListener('click', () => {
    stopToss();
    stopStills();
    for (const candidate of tierButtons) {
      candidate.setAttribute('aria-pressed', String(candidate === button));
      find(candidate.dataset.panel).hidden = candidate !== button;
    }
  });
}

function openLinkedTier() {
  const panel = window.location.hash.slice(1);
  const button = tierButtons.find(candidate => candidate.dataset.panel === panel);
  if (button) {
    button.click();
    find(panel).scrollIntoView();
  }
}
window.addEventListener('hashchange', openLinkedTier);
openLinkedTier();
updateChart();
