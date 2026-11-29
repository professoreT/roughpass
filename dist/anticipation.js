const byId = id => document.getElementById(id);
const frameControl = byId('hit-frame');
const playButton = byId('hit-play');
const windupControl = byId('hit-windup');
const offsetControl = byId('hit-offset');
const settleControl = byId('hit-settle');
const audioControl = byId('hit-audio');
const fps = 24;
const lastFrame = 24;
const cueFrame = 13;
let audioContext;
let animation = null;

function poseAt(frame, lead, hit, follow) {
  if (frame < hit - lead) return ['ready', 'Ready'];
  if (frame < hit) return ['prepare', 'Wind-up'];
  if (frame === hit) return ['hit', 'Hit'];
  if (follow && frame <= hit + 5) return ['follow', 'Follow-through'];
  return ['rest', 'Settled'];
}

function render(frame, announce = true) {
  const offset = Number(offsetControl.value);
  const reference = poseAt(frame, 4, cueFrame, true);
  const practice = poseAt(frame, Number(windupControl.value), cueFrame + offset, settleControl.checked);
  frameControl.value = frame;
  byId('hit-frame-label').textContent = frame;
  byId('hit-reference').dataset.pose = reference[0];
  byId('hit-try').dataset.pose = practice[0];
  byId('hit-reference-readout').textContent = reference[1];
  byId('hit-try-readout').textContent = practice[1];
  if (announce) {
    const alignment = offset === 0 ? 'Your Try hits on the cue.' : `Your Try hits on frame ${cueFrame + offset}, ${offset} frames late.`;
    byId('hit-cue-status').textContent = `Frame ${frame}${frame === cueFrame ? ' · Cue now.' : ` · Cue at frame ${cueFrame}.`} ${alignment}`;
  }
}

function stop() {
  if (animation !== null) cancelAnimationFrame(animation);
  animation = null;
  playButton.textContent = 'Play both';
}

function prepareAudio() {
  const status = byId('hit-audio-status');
  status.textContent = '';
  if (!audioControl.checked) return;
  try {
    const Audio = window.AudioContext || window.webkitAudioContext;
    audioContext ??= new Audio();
    audioContext.resume().catch(() => {
      status.textContent = 'The click could not play. Use the marked cue frame.';
    });
  } catch {
    status.textContent = 'The click could not play. Use the marked cue frame.';
  }
}

function playClick() {
  if (!audioControl.checked || audioContext?.state !== 'running') return;
  const pulse = audioContext.createOscillator();
  const volume = audioContext.createGain();
  const time = audioContext.currentTime;
  pulse.frequency.value = 620;
  volume.gain.setValueAtTime(.14, time);
  volume.gain.exponentialRampToValueAtTime(.001, time + .05);
  pulse.connect(volume);
  volume.connect(audioContext.destination);
  pulse.start(time);
  pulse.stop(time + .05);
}

playButton.addEventListener('click', () => {
  if (animation !== null) {
    stop();
    return;
  }
  prepareAudio();
  render(1);
  playButton.textContent = 'Pause';
  const start = performance.now();
  let previous = 1;
  function tick(now) {
    const frame = Math.min(lastFrame, 1 + Math.floor((now - start) * fps / 1000));
    if (frame !== previous) {
      const atCue = previous < cueFrame && frame >= cueFrame;
      if (atCue) playClick();
      render(frame, atCue || frame === lastFrame);
      previous = frame;
    }
    if (frame === lastFrame) stop();
    else animation = requestAnimationFrame(tick);
  }
  animation = requestAnimationFrame(tick);
});

function reviewFrame(frame) {
  stop();
  render(frame);
}
frameControl.addEventListener('input', () => reviewFrame(Number(frameControl.value)));
byId('hit-jump').addEventListener('click', () => reviewFrame(cueFrame));
for (const control of [windupControl, offsetControl, settleControl]) {
  control.addEventListener('change', () => reviewFrame(Number(frameControl.value)));
}

const tiers = Array.from(document.querySelectorAll('[data-tier]'));
for (const button of tiers) {
  button.addEventListener('click', () => {
    for (const candidate of tiers) {
      const selected = candidate === button;
      candidate.setAttribute('aria-pressed', String(selected));
      byId(candidate.dataset.tier).hidden = !selected;
    }
  });
}
render(1);
