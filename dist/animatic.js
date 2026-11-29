const byId = id => document.getElementById(id);
const frameInput = byId('animatic-frame');
const play = byId('play-animatic');
const notice = byId('notice-hold');
const reach = byId('reach-hold');
const tap = byId('tap-at');
const listen = byId('listen');
const fps = 24;
const totalFrames = Number(frameInput.max);
const assetPath = 'templates/animatic/';
const panels = [
  {name: 'Notice', file: '01-notice.png', description: 'The character looks toward the cup.'},
  {name: 'Reach', file: '02-reach.png', description: 'The character extends an arm. A gap remains before the cup.'},
  {name: 'Arrive', file: '03-arrive.png', description: 'The character’s fingertips touch the cup.'}
];
const reference = {notice: 36, reach: 48, tap: 85};
let pendingFrame = null;
let audioContext;
let tapBuffer;
let loadingTap;
let downloadUrl;

function contactFrame(timing) {
  return timing.notice + timing.reach + 1;
}

function readFrame(input) {
  const frame = Number(input.value || input.defaultValue);
  return Math.max(Number(input.min), Math.min(Number(input.max), Math.round(frame)));
}

function getPractice() {
  return {notice: readFrame(notice), reach: readFrame(reach), tap: readFrame(tap)};
}

function ranges(timing) {
  const contact = contactFrame(timing);
  return [[1, timing.notice], [timing.notice + 1, contact - 1], [contact, totalFrames]];
}

function tapDescription(timing) {
  const difference = timing.tap - contactFrame(timing);
  const count = Math.abs(difference);
  if (difference === 0) return 'At contact';
  return count + (count === 1 ? ' frame ' : ' frames ') + (difference < 0 ? 'early' : 'late');
}

function renderComparison() {
  const frame = Number(frameInput.value);
  byId('animatic-frame-label').textContent = frame;
  for (const [name, timing] of [['reference', reference], ['practice', getPractice()]]) {
    const panelRanges = ranges(timing);
    const index = panelRanges.findIndex(([start, end]) => start <= frame && frame <= end);
    const panel = panels[index];
    const img = byId(name + '-image');
    const path = assetPath + 'panels/' + panel.file;
    if (img.getAttribute('src') !== path) img.setAttribute('src', path);
    img.alt = panel.description;
    byId(name + '-state').textContent = panel.name + ' · frames ' + panelRanges[index].join('–');
    const cueState = frame === timing.tap ? ' · Tap now' : '';
    byId(name + '-cue').textContent = 'Tap on frame ' + timing.tap + ' · ' + tapDescription(timing) + cueState;
  }
}

function setFrame(frame) {
  frameInput.value = Math.max(1, Math.min(totalFrames, frame));
  renderComparison();
}

function stop() {
  if (pendingFrame !== null) cancelAnimationFrame(pendingFrame);
  pendingFrame = null;
  play.textContent = 'Play both';
}

function prepareAudio() {
  const Audio = window.AudioContext || window.webkitAudioContext;
  if (!Audio) {
    byId('audio-status').textContent = 'Audio unavailable. Follow the marked tap frames.';
    return;
  }
  try {
    audioContext ??= new Audio();
    audioContext.resume().catch(() => {
      byId('audio-status').textContent = 'Audio unavailable. Follow the marked tap frames.';
    });
    loadingTap ??= fetch(assetPath + 'ceramic-tap.wav')
      .then(response => {
        if (!response.ok) throw new Error('Audio file unavailable');
        return response.arrayBuffer();
      })
      .then(bytes => audioContext.decodeAudioData(bytes))
      .then(buffer => { tapBuffer = buffer; })
      .catch(() => {
        byId('audio-status').textContent = 'Audio could not load. Follow the marked tap frames.';
        loadingTap = undefined;
      });
  } catch {
    byId('audio-status').textContent = 'Audio unavailable. Follow the marked tap frames.';
  }
}

function soundTap() {
  if (!tapBuffer || audioContext.state !== 'running') {
    byId('audio-status').textContent = 'Tap audio was unavailable. The cue frame still works.';
    return;
  }
  const source = audioContext.createBufferSource();
  source.buffer = tapBuffer;
  source.connect(audioContext.destination);
  source.start();
}

play.addEventListener('click', () => {
  if (pendingFrame !== null) {
    stop();
    return;
  }
  if (listen.value !== 'mute') prepareAudio();
  const playFrom = Number(frameInput.value) === totalFrames ? 1 : Number(frameInput.value);
  const startTime = performance.now();
  let previous = playFrom - 1;
  setFrame(playFrom);
  play.textContent = 'Pause';
  function tick(now) {
    const frame = Math.min(totalFrames, playFrom + Math.floor((now - startTime) * fps / 1000));
    if (frame !== previous) {
      const cue = listen.value === 'reference' ? reference.tap : readFrame(tap);
      if (listen.value !== 'mute' && previous < cue && frame >= cue) soundTap();
      setFrame(frame);
      previous = frame;
    }
    if (now - startTime >= (totalFrames - playFrom + 1) * 1000 / fps) {
      stop();
      return;
    }
    pendingFrame = requestAnimationFrame(tick);
  }
  pendingFrame = requestAnimationFrame(tick);
});

frameInput.addEventListener('input', () => { stop(); renderComparison(); });
byId('previous-frame').addEventListener('click', () => { stop(); setFrame(Number(frameInput.value) - 1); });
byId('next-frame').addEventListener('click', () => { stop(); setFrame(Number(frameInput.value) + 1); });
listen.addEventListener('change', () => {
  byId('audio-status').textContent = '';
  if (listen.value !== 'mute') prepareAudio();
});

function timingCsv() {
  const timing = getPractice();
  const rows = ranges(timing).map(([first, last], index) => [
    panels[index].name, first, last, last - first + 1, fps, panels[index].file
  ]);
  return ['Panel,Start frame,End frame,Hold frames,FPS,Image', ...rows.map(row => row.join(',')),
    '', 'Cue,Frame,FPS,Sync,Audio',
    ['Ceramic tap', timing.tap, fps, tapDescription(timing), 'ceramic-tap.wav'].join(',')
  ].join('\n');
}

function updateTiming() {
  stop();
  renderComparison();
  const csv = timingCsv();
  byId('copy-status').textContent = '';
  byId('timing-text').value = csv;
  if (downloadUrl) URL.revokeObjectURL(downloadUrl);
  downloadUrl = URL.createObjectURL(new Blob([csv], {type: 'text/csv;charset=utf-8'}));
  byId('download-timing').href = downloadUrl;
}

for (const input of [notice, reach, tap]) {
  input.addEventListener('change', () => {
    input.value = readFrame(input);
    updateTiming();
  });
}
byId('sync-tap').addEventListener('click', () => {
  tap.value = contactFrame(getPractice());
  updateTiming();
  setFrame(Number(tap.value));
});
byId('reset-animatic').addEventListener('click', () => {
  notice.value = 36;
  reach.value = 48;
  tap.value = 73;
  updateTiming();
  setFrame(1);
});
byId('copy-timing').addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(timingCsv());
    byId('copy-status').textContent = 'Timing chart copied.';
  } catch {
    const preview = byId('timing-text');
    preview.hidden = false;
    byId('timing-label').hidden = false;
    preview.focus();
    preview.select();
    byId('copy-status').textContent = 'Use your device’s copy command to copy the selected chart.';
  }
});

const tiers = [...document.querySelectorAll('[data-panel]')];
for (const button of tiers) {
  button.addEventListener('click', () => {
    for (const candidate of tiers) {
      candidate.setAttribute('aria-pressed', String(candidate === button));
      byId(candidate.dataset.panel).hidden = candidate !== button;
    }
    byId('animatic-edits').hidden = button.dataset.panel !== 'explore';
  });
}

const linkedGuides = {
  '#rough-shot-handoff': [byId('rough-shot-handoff').parentElement],
  '#starter': [byId('starter')],
  '#2dope-story': [byId('starter'), byId('2dope-story')],
  '#vowel-map': [byId('vowel-map')]
};
function openGuides(hash) {
  for (const guide of linkedGuides[hash] ?? []) guide.open = true;
}
function openLinkedGuide() {
  const hash = window.location.hash;
  if (linkedGuides[hash]) {
    openGuides(hash);
    byId(hash.slice(1)).scrollIntoView();
  }
}
for (const link of document.querySelectorAll('a[href^="#"]')) {
  if (linkedGuides[link.hash]) link.addEventListener('click', () => openGuides(link.hash));
}
window.addEventListener('hashchange', openLinkedGuide);
openLinkedGuide();
updateTiming();
