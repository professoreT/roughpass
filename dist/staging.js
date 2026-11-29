const byId = id => document.getElementById(id);
const actor = byId('actor');
const crop = byId('crop');
const beats = [
  {name: 'Notice', frames: '1–36', action: 'The character looks screen right and spots the cup.',
    sfx: 'None.', note: 'Establish the cup before the hand moves.'},
  {name: 'Reach', frames: '37–84', action: 'The right hand reaches screen right toward the cup.',
    sfx: 'Optional sleeve rustle as the arm extends.', note: 'Keep the arm silhouette readable and leave a gap before contact.'},
  {name: 'Arrive', frames: '85–120', action: 'The fingertips touch the cup. Hold briefly so the contact reads.',
    sfx: 'Soft ceramic tap on frame 85, when the fingertips touch.',
    note: 'Keep the cup and hand on separate layers for the next action.'}
];
const armSpans = [7, 21, 24];
const viewNames = {storyboard: 'Storyboard', layout: 'Camera layout', background: 'Background'};
let view = 'storyboard';
let beat = 1;

const shots = ['reference', 'practice'].map(name => {
  const shot = byId('shot-' + name);
  const set = document.createElement('div');
  set.className = 'set';
  for (const part of ['wall', 'floor', 'window', 'shelf', 'guides', 'table', 'cup', 'figure', 'head', 'arm']) {
    const shape = document.createElement('span');
    shape.className = part;
    set.append(shape);
  }
  shot.append(set);
  return shot;
});

function shotDescription(position, framing) {
  const leftEdge = framing === 'tight' ? 22.5 : 0;
  const rightEdge = framing === 'tight' ? 22.5 + 100 / 1.45 : 100;
  const cupVisible = leftEdge <= 71 && rightEdge >= 78;
  const figureVisible = leftEdge <= position && rightEdge >= position + 14;
  const reachesCup = position + 9 + armSpans[beat] >= 71;
  return (figureVisible ? 'Character in frame' : 'Character cropped') + ' · ' +
    (cupVisible ? 'Cup in frame' : 'Cup cropped') + ' · ' +
    (beat === 0 ? 'Hand at rest' : reachesCup ? 'Hand reaches cup' : 'Hand falls short');
}

function renderPanelNotes() {
  const panel = beats[beat];
  for (const [id, value] of [
    ['board-id', boardId()], ['board-timing', 'Frames ' + panel.frames],
    ['board-action', panel.action], ['board-sfx', panel.sfx], ['board-note', panel.note]
  ]) byId(id).textContent = value;
}

function boardId() {
  return 'SEQ 01 · SC 01 · SH 01 · P 0' + (beat + 1);
}

function renderShot() {
  const position = Number(actor.value);
  byId('actor-value').textContent = position;
  for (const [index, x, framing, label] of [[0, 40, 'wide', 'reference'], [1, position, crop.value, 'practice']]) {
    const shot = shots[index];
    shot.dataset.view = view;
    shot.dataset.crop = framing;
    shot.style.setProperty('--actor', x + '%');
    shot.style.setProperty('--arm', armSpans[beat] + '%');
    byId(label + '-note').textContent = shotDescription(x, framing);
  }
  byId('copy-note').textContent = '';
  if (!byId('plan-text').hidden) byId('plan-text').value = shotPlan();
}

function shotPlan() {
  const panel = beats[beat];
  return [boardId(), 'Beat: ' + panel.name, 'Timing: Frames ' + panel.frames + ' at 24 fps',
    'Action: ' + panel.action, 'Reference camera: Medium-wide, locked', 'Your camera crop: ' + crop.value,
    'Character position: ' + actor.value + '% of set', 'View: ' + viewNames[view], 'Ambience: Quiet kitchen room tone',
    'Dialogue and music: None', 'SFX: ' + panel.sfx, 'Production note: ' + panel.note,
    'Check: ' + shotDescription(Number(actor.value), crop.value)].join('\n');
}

const tiers = [...document.querySelectorAll('[data-panel]')];
for (const button of tiers) {
  button.addEventListener('click', () => {
    for (const candidate of tiers) {
      candidate.setAttribute('aria-pressed', String(candidate === button));
      byId(candidate.dataset.panel).hidden = candidate !== button;
    }
    byId('blocking').hidden = button.dataset.panel !== 'explore';
  });
}

for (const key of ['view', 'beat']) {
  const buttons = [...document.querySelectorAll('[data-' + key + ']')];
  for (const button of buttons) {
    button.addEventListener('click', () => {
      for (const candidate of buttons) candidate.setAttribute('aria-pressed', String(candidate === button));
      if (key === 'view') view = button.dataset.view;
      else {
        beat = Number(button.dataset.beat);
        renderPanelNotes();
      }
      renderShot();
    });
  }
}
actor.addEventListener('input', renderShot);
crop.addEventListener('change', renderShot);
byId('reset-shot').addEventListener('click', () => {
  actor.value = 26;
  crop.value = 'tight';
  renderShot();
});

byId('copy-plan').addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(shotPlan());
    byId('copy-note').textContent = 'Shot plan copied.';
  } catch {
    const preview = byId('plan-text');
    preview.value = shotPlan();
    preview.hidden = false;
    byId('plan-label').hidden = false;
    preview.focus();
    preview.select();
    byId('copy-note').textContent = 'Use your device’s copy command to copy the selected plan.';
  }
});
renderPanelNotes();
renderShot();
