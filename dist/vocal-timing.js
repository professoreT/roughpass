// Vocal Timing and Mouth Shapes · 2D Animation week 3.
// Students listen to a line, then key mouth shapes on the frames where sounds begin.
// Check it tests four things that work for any recording, including the student's own:
//   1. the mouth starts to move on the sound, or up to 3 frames before it
//   2. every word opens the mouth (A I, E or O) at least once
//   3. pauses rest (Rest or M B P)
//   4. every shape holds at least 2 frames, so it reads
(() => {
  const {sharpCanvas, sound, timeline, toggles, check, keyAction, soundSegments} = window.RoughPassDemo;
  const {SHAPES, OPEN, CLOSED, VISEME, drawMouth, drawFace} = window.RoughPassMouth;
  const byId = id => document.getElementById(id);

  const W = 640;
  const H = 360;
  const FPS = 24;
  const MAX_FRAMES = 20 * FPS;
  const EXAMPLE = {url: 'assets/audio/vocal-line.wav', timing: 'assets/audio/vocal-line.json', name: 'Example line: “Wait. What? No way!”'};
  const shapeOf = id => SHAPES.find(shape => shape.id === id);
  const short = {rest: 'R', mbp: 'MBP', ai: 'AI', e: 'E', o: 'O', u: 'UW', fv: 'FV', cds: 'CDS'};

  let clip = null;
  let frames = 0;
  let energy = [];
  let segments = [];
  let words = []; // [{frame, text}] when the example's timing is known
  let reference = null; // [{frame, shape}] for the example only
  let keys = [{frame: 1, shape: 'rest'}];
  let clock = null;
  let lane = null;
  const show = {reference: false};

  // ---- Drawing ------------------------------------------------------------------
  const shapeAt = (list, frame) => {
    let current = list[0]?.shape || 'rest';
    for (const key of list) if (key.frame <= frame) current = key.shape;
    return current;
  };

  function draw(ctx) {
    const frame = clock ? clock.frame : 1;
    ctx.fillStyle = '#fbfbf9';
    ctx.fillRect(0, 0, W, H);
    const shape = shapeAt(keys, frame);
    drawFace(ctx, 200, 185, 140, shape);
    const info = shapeOf(shape);
    ctx.fillStyle = '#141414';
    ctx.textAlign = 'left';
    ctx.font = '800 34px system-ui, sans-serif';
    ctx.fillText(info.label, 380, 120);
    ctx.font = '500 15px system-ui, sans-serif';
    ctx.fillStyle = '#4d5b70';
    ctx.fillText(info.sounds, 380, 146);
    const onKey = keys.some(key => key.frame === frame);
    ctx.font = '700 14px system-ui, sans-serif';
    ctx.fillStyle = onKey ? '#6537a8' : '#4d5b70';
    ctx.fillText(onKey ? '◆ Key on this frame' : 'Held from the last key', 380, 172);

    // Sound you can see: a loudness bar, so the timing also works with the sound off.
    const level = energy[frame - 1] || 0;
    ctx.fillStyle = '#e4e4df';
    ctx.fillRect(380, 200, 18, 110);
    ctx.fillStyle = level > .06 ? '#b4541a' : '#b9b9b2';
    ctx.fillRect(380, 310 - level * 110, 18, level * 110);
    ctx.fillStyle = '#4d5b70';
    ctx.font = '600 12px system-ui, sans-serif';
    ctx.fillText(level > .06 ? '♪ sound' : 'quiet', 404, 306);
    const word = [...words].reverse().find(item => item.frame <= frame && frame <= item.frame + 10);
    if (word) {
      ctx.fillStyle = '#8a3c0e';
      ctx.font = '800 22px system-ui, sans-serif';
      ctx.fillText(`“${word.text}”`, 404, 240);
    }

    if (show.reference && reference) {
      const ref = shapeAt(reference, frame);
      drawFace(ctx, 560, 255, 52, ref, {ghost: true});
      ctx.fillStyle = '#00665f';
      ctx.font = '700 13px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`Reference · ${shapeOf(ref).label}`, 560, 330);
    }

    ctx.fillStyle = '#141414';
    ctx.textAlign = 'left';
    ctx.font = '800 16px ui-monospace, monospace';
    ctx.fillText(`${String(frame).padStart(3, '0')} / ${frames}`, 16, 30);
    ctx.font = '600 12px system-ui, sans-serif';
    ctx.fillText(`${((frame - 1) / FPS).toFixed(2)} s`, 16, 48);
  }

  // ---- Checking -----------------------------------------------------------------
  function nameOf(segment, index) {
    const word = words.filter(item => item.frame >= segment.start - 2 && item.frame <= segment.end).map(item => item.text).join(' ');
    return word ? `“${word}”` : `sound ${index + 1} (frames ${segment.start}–${segment.end})`;
  }

  function findIssues() {
    const issues = [];
    segments.forEach((segment, index) => {
      const name = nameOf(segment, index);
      const starts = keys.filter(key => key.frame >= segment.start - 3 && key.frame <= segment.start && key.shape !== 'rest');
      if (!starts.length) {
        const late = keys.find(key => key.frame > segment.start && key.frame <= segment.end && key.shape !== 'rest');
        issues.push(late
          ? `${name} starts on frame ${segment.start}, but the mouth only moves on frame ${late.frame} (${late.frame - segment.start} late).`
          : `Nothing moves for ${name}. Add a key on frame ${segment.start}, or up to 3 frames before it.`);
      }
      let opens = false;
      for (let frame = segment.start; frame <= segment.end + 1; frame++) if (OPEN.has(shapeAt(keys, frame))) opens = true;
      if (!opens) issues.push(`${name} never opens the mouth. Use A I, E or O on its loudest vowel.`);
    });
    // Pauses: from 3 frames after a sound ends to 3 frames before the next starts.
    const edges = [{end: -2}, ...segments, {start: frames + 4}];
    for (let index = 1; index < edges.length; index++) {
      const from = edges[index - 1].end + 3;
      const to = edges[index].start - 4;
      if (to - from < 2) continue;
      let open = 0;
      for (let frame = Math.max(1, from); frame <= Math.min(frames, to); frame++) if (!CLOSED.has(shapeAt(keys, frame))) open++;
      if (open) issues.push(`The mouth stays open during the pause at frames ${Math.max(1, from)}–${Math.min(frames, to)}. Close it with Rest or M B P.`);
    }
    keys.forEach((key, index) => {
      const next = keys[index + 1];
      if (next && next.frame - key.frame < 2) issues.push(`The ${shapeOf(key.shape).label} key on frame ${key.frame} lasts only 1 frame. Hold each shape at least 2 frames so it reads.`);
    });
    return issues;
  }

  function update() {
    if (!clock) return;
    const issues = findIssues();
    const result = byId('vocal-check-list');
    if (!issues.length) {
      checkResult.set(true, 'Every sound starts on time, every word opens the mouth, the pauses rest, and every shape holds long enough to read.');
      result.replaceChildren();
    } else {
      checkResult.set(false, `${issues.length} thing${issues.length > 1 ? 's' : ''} to fix. Start with the first one.`);
      result.replaceChildren(...issues.slice(0, 5).map(text => Object.assign(document.createElement('li'), {textContent: text})));
    }
    const frame = clock.frame;
    describe.textContent = `Frame ${frame}. Mouth: ${shapeOf(shapeAt(keys, frame)).label}. ${energy[frame - 1] > .06 ? 'Sound is playing.' : 'Quiet.'}`;
    for (const button of palette.querySelectorAll('button')) button.setAttribute('aria-pressed', String(button.dataset.shape === shapeAt(keys, frame)));
    stage.redraw();
  }

  // ---- Keys ---------------------------------------------------------------------
  function buildLane() {
    lane?.remove();
    lane = clock.addLane({
      label: 'Mouth keys',
      values: keys.map(key => key.frame),
      name: index => `${shapeOf(keys[index].shape).label} key`,
      text: index => short[keys[index].shape],
      onChange: values => {
        values.forEach((value, index) => { keys[index].frame = value; });
        update();
      },
    });
  }
  function setShape(id) {
    const frame = clock.frame;
    const existing = keys.find(key => key.frame === frame);
    if (existing) existing.shape = id;
    else keys = [...keys, {frame, shape: id}].sort((a, b) => a.frame - b.frame);
    buildLane();
    update();
  }
  function removeKey() {
    const frame = clock.frame;
    if (frame === 1 || !keys.some(key => key.frame === frame)) return;
    keys = keys.filter(key => key.frame !== frame);
    buildLane();
    update();
  }

  // ---- Loading a line -------------------------------------------------------------
  async function setClip(url, {timingUrl = null, label}) {
    byId('vocal-status').textContent = 'Reading the sound…';
    const next = sound(url);
    try {
      await next.load();
    } catch {
      byId('vocal-status').textContent = 'That file couldn’t be read. Try an MP3, M4A or WAV voice memo.';
      return;
    }
    clock?.stop();
    clip = next;
    energy = clip.energy(FPS);
    frames = Math.min(MAX_FRAMES, Math.max(24, energy.length));
    energy = energy.slice(0, frames);
    segments = soundSegments(energy);
    words = [];
    reference = null;
    if (timingUrl) {
      const timing = await fetch(timingUrl).then(response => response.json()).catch(() => null);
      if (timing) {
        const toFrame = ms => Math.round(ms / 1000 * FPS) + 1;
        words = timing.events.filter(event => event.type === 'word').map(event => ({frame: toFrame(event.ms), text: event.text.trim()}));
        const raw = timing.events.filter(event => event.type === 'viseme').map(event => ({frame: toFrame(event.ms), shape: VISEME[event.viseme] || 'rest'}));
        reference = raw.filter((key, index) => index === 0 || key.shape !== raw[index - 1].shape)
          .filter((key, index, list) => !list[index + 1] || list[index + 1].frame !== key.frame);
        if (reference[0]?.frame !== 1) reference.unshift({frame: 1, shape: 'rest'});
      }
    }
    byId('reference-chip').hidden = !reference;
    keys = [{frame: 1, shape: 'rest'}];
    const host = byId('vocal-timeline');
    host.replaceChildren();
    host.className = '';
    clock = null;
    lane = null;
    clock = timeline(host, {frames, fps: FPS, start: 1, loop: false, sound: clip,
      cues: segments.map((segment, index) => ({frame: segment.start, label: `♪${index + 1}`})),
      onChange: () => clock && update()});
    buildLane();
    byId('vocal-status').textContent = `${label}: ${frames} frames, ${segments.length} sound${segments.length === 1 ? '' : 's'} found.`;
    update();
  }

  // ---- Wiring ---------------------------------------------------------------------
  const root = byId('vocal-demo');
  const canvas = byId('vocal-canvas');
  const describe = byId('vocal-describe');
  const stage = sharpCanvas(canvas, W, H, draw);
  const checkResult = check(byId('vocal-check'));
  const palette = byId('mouth-palette');

  for (const shape of SHAPES) {
    const mini = Object.assign(document.createElement('canvas'), {width: 120, height: 72});
    mini.setAttribute('aria-hidden', 'true');
    const ctx = mini.getContext('2d');
    drawMouth(ctx, 60, 36, 96, shape.id);
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'mouth-button';
    button.dataset.shape = shape.id;
    button.setAttribute('aria-pressed', 'false');
    button.setAttribute('aria-label', `${shape.label} (${shape.sounds}). Key ${shape.key}.`);
    button.append(mini, Object.assign(document.createElement('span'), {textContent: shape.label}), Object.assign(document.createElement('kbd'), {textContent: shape.key}));
    button.addEventListener('click', () => clock && setShape(shape.id));
    palette.append(button);
  }

  toggles(byId('vocal-toggles'), [{name: 'reference', label: 'Show the reference face'}], (name, on) => {
    show[name] = on;
    stage.redraw();
  });
  byId('vocal-toggles').querySelector('label').id = 'reference-chip';

  const jump = direction => {
    if (!clock) return;
    const frame = clock.frame;
    const targets = segments.map(segment => Math.max(1, segment.start - 2));
    const next = direction > 0 ? targets.find(target => target > frame) : [...targets].reverse().find(target => target < frame);
    if (next) clock.set(next);
  };
  byId('prev-sound').addEventListener('click', () => jump(-1));
  byId('next-sound').addEventListener('click', () => jump(1));
  byId('remove-key').addEventListener('click', removeKey);
  byId('clear-keys').addEventListener('click', () => {
    keys = [{frame: 1, shape: 'rest'}];
    buildLane();
    update();
  });
  root.addEventListener('keydown', event => {
    if (event.target.matches('input, select, textarea') || event.ctrlKey || event.metaKey || event.altKey) return;
    const shape = SHAPES.find(item => item.key === event.key);
    if (shape && clock) { event.preventDefault(); setShape(shape.id); }
    if ((event.key === 'Delete' || event.key === 'Backspace') && clock) { event.preventDefault(); removeKey(); }
  });
  keyAction(root, {step: delta => clock?.step(delta), toggle: () => clock?.toggle()});

  byId('use-example').addEventListener('click', () => setClip(EXAMPLE.url, {timingUrl: EXAMPLE.timing, label: EXAMPLE.name}));
  const file = byId('own-line');
  let ownUrl = null;
  file.addEventListener('change', () => {
    if (!file.files[0]) return;
    if (ownUrl) URL.revokeObjectURL(ownUrl);
    ownUrl = URL.createObjectURL(file.files[0]);
    setClip(ownUrl, {label: file.files[0].name});
  });

  const tiers = [...document.querySelectorAll('[data-tier]')];
  for (const button of tiers) {
    button.addEventListener('click', () => {
      clock?.stop();
      for (const candidate of tiers) {
        candidate.setAttribute('aria-pressed', String(candidate === button));
        byId(candidate.dataset.tier).hidden = candidate !== button;
      }
    });
  }
  setClip(EXAMPLE.url, {timingUrl: EXAMPLE.timing, label: EXAMPLE.name});
})();
