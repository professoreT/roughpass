// Rough Pass demo kit · shared pieces for interactive animation demos.
// One global (RoughPassDemo) so lesson scripts never collide.
// Pieces: sharpCanvas, timeline, toggles, check, keyAction.
(() => {
  if (window.RoughPassDemo) return;

  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const el = (tag, attrs = {}, ...children) => {
    const node = document.createElement(tag);
    for (const [key, value] of Object.entries(attrs)) {
      if (key === 'class') node.className = value;
      else if (key === 'text') node.textContent = value;
      else if (key.startsWith('on')) node.addEventListener(key.slice(2), value);
      else node.setAttribute(key, value);
    }
    node.append(...children);
    return node;
  };

  // Canvas drawn in fixed logical units (for example 640 × 360) but rendered at the
  // displayed size × devicePixelRatio, so lines stay crisp on Retina, iPad and zoom.
  // Optional `narrow`: {below: css px, view: [x, y, w]} zooms into a region on small screens.
  // Optional `view`: a function returning [x, y, w] for a live zoom (it wins over `narrow`).
  // The region keeps the stage's aspect ratio, so the layout never jumps.
  function sharpCanvas(canvas, width, height, draw, {narrow, view: liveView} = {}) {
    canvas.style.aspectRatio = `${width} / ${height}`;
    let queued = false;
    let view = {x: 0, y: 0, w: width, h: height};
    function render() {
      queued = false;
      const ratio = window.devicePixelRatio || 1;
      const shown = canvas.clientWidth || width;
      const backing = Math.max(1, Math.round(shown * ratio));
      if (canvas.width !== backing) {
        canvas.width = backing;
        canvas.height = Math.round(backing * height / width);
      }
      const region = liveView?.() || (narrow && shown < narrow.below ? narrow.view : null);
      view = region
        ? {x: region[0], y: region[1], w: region[2], h: region[2] * height / width}
        : {x: 0, y: 0, w: width, h: height};
      const ctx = canvas.getContext('2d');
      const scale = backing / view.w;
      ctx.setTransform(scale, 0, 0, scale, -view.x * scale, -view.y * scale);
      ctx.clearRect(view.x, view.y, view.w, view.h);
      draw(ctx, view);
    }
    function redraw() {
      if (queued) return;
      queued = true;
      requestAnimationFrame(render);
    }
    new ResizeObserver(redraw).observe(canvas);
    // Convert a pointer event to logical canvas units.
    function toLocal(event) {
      const box = canvas.getBoundingClientRect();
      return [view.x + (event.clientX - box.left) / box.width * view.w, view.y + (event.clientY - box.top) / box.height * view.h];
    }
    render();
    return {redraw, renderNow: render, toLocal, get view() { return view; }};
  }

  // Sound for a timeline: sample-accurate playback with Web Audio, one-frame scrubbing
  // (like stepping with audio scrub on in an animation app) and waveform peaks.
  function sound(url) {
    let context = null;
    let buffer = null;
    let loading = null;
    let source = null;
    let startedAt = 0;
    let offset = 0;
    const audio = () => (context ??= new (window.AudioContext || window.webkitAudioContext)());
    function load() {
      loading ??= fetch(url).then(response => response.arrayBuffer())
        .then(data => audio().decodeAudioData(data)).then(decoded => (buffer = decoded));
      return loading;
    }
    function halt() {
      if (source) { try { source.stop(); } catch {} source.disconnect(); }
      source = null;
    }
    async function start(at, length) {
      await load();
      // Browsers can keep audio suspended without a user gesture. Don't wait forever for it.
      await Promise.race([audio().resume(), new Promise(resolve => setTimeout(resolve, 300))]);
      halt();
      source = context.createBufferSource();
      source.buffer = buffer;
      source.connect(context.destination);
      source.start(0, Math.max(0, at), length);
      startedAt = context.currentTime;
      offset = at;
    }
    return {
      url,
      load,
      get ready() { return Boolean(buffer); },
      get duration() { return buffer ? buffer.duration : 0; },
      play: at => start(at),
      // Hear exactly one frame of sound, the way scrubbing works in 2Dope or Procreate Dreams.
      scrub: (at, fps) => start(at, 1.4 / fps),
      stop: halt,
      // Seconds since the start of the clip, corrected for output latency so picture and sound line up.
      time() {
        // No running audio: the timeline falls back to its own clock.
        if (!source || !context || context.state !== 'running') return null;
        return offset + context.currentTime - startedAt - (context.outputLatency || context.baseLatency || 0);
      },
      // Loudness per film frame (RMS), scaled so the loudest frame is 1.
      energy(fps) {
        if (!buffer) return [];
        const data = buffer.getChannelData(0);
        const size = Math.round(buffer.sampleRate / fps);
        const out = [];
        for (let start = 0; start < data.length; start += size) {
          let sum = 0;
          const end = Math.min(data.length, start + size);
          for (let i = start; i < end; i++) sum += data[i] * data[i];
          out.push(Math.sqrt(sum / Math.max(1, end - start)));
        }
        const loudest = Math.max(...out, 1e-6);
        return out.map(value => value / loudest);
      },
      peaks(columns) {
        if (!buffer) return [];
        const data = buffer.getChannelData(0);
        const size = Math.max(1, Math.floor(data.length / columns));
        return Array.from({length: columns}, (_, column) => {
          let peak = 0;
          for (let index = column * size; index < Math.min(data.length, (column + 1) * size); index++) peak = Math.max(peak, Math.abs(data[index]));
          return peak;
        });
      },
    };
  }

  // Timeline: visual ruler (ticks, pose labels, key diamonds, playhead) over an accessible range input,
  // plus Previous, Play, Next, Loop and a frame readout.
  // Optional: `sound` (from sound()) plays in sync and draws a waveform; `cues` mark frames in the sound;
  // lanes added with addLane() hold keys students drag along the same frames.
  function timeline(host, {frames, fps = 24, start = 1, poses = [], keys = [], loop: looping = true, sound: clip = null, cues = [], onChange}) {
    let frame = start;
    let playing = null;
    const ruler = el('div', {class: 'rp-ruler', 'aria-hidden': 'true'});
    for (let index = 1; index <= frames; index++) {
      const pose = poses.find(item => item.frame === index);
      const tick = el('span', {class: 'rp-tick' + (pose ? ' is-pose' : '') + (keys.includes(index) ? ' is-key' : '')});
      tick.style.setProperty('--at', (index - 1) / (frames - 1));
      if (pose) tick.append(el('span', {class: 'rp-tick-label', text: pose.label}));
      ruler.append(tick);
    }
    const at = frameNumber => (frameNumber - 1) / (frames - 1);
    if (clip) {
      ruler.classList.add('has-wave');
      const wave = el('canvas', {class: 'rp-wave'});
      ruler.prepend(wave);
      const paint = () => {
        const ratio = window.devicePixelRatio || 1;
        const width = Math.max(1, Math.round(wave.clientWidth * ratio));
        const height = Math.max(1, Math.round(wave.clientHeight * ratio));
        wave.width = width;
        wave.height = height;
        const ctx = wave.getContext('2d');
        ctx.fillStyle = '#8b8b86';
        // The ruler spans frame 1 to the start of the last frame, so map seconds to that span.
        const span = (frames - 1) / fps;
        const columns = Math.round(width / (2 * ratio));
        const peaks = clip.peaks(Math.round(columns * clip.duration / span));
        peaks.slice(0, columns).forEach((peak, column) => {
          const bar = Math.max(ratio, peak * height * .92);
          ctx.fillRect(column * 2 * ratio, (height - bar) / 2, ratio * 1.2, bar);
        });
      };
      clip.load().then(() => { paint(); new ResizeObserver(paint).observe(wave); }).catch(() => {});
    }
    for (const cue of cues) {
      const mark = el('span', {class: 'rp-cue'}, el('span', {class: 'rp-cue-label', text: cue.label}));
      mark.style.setProperty('--at', at(cue.frame));
      ruler.append(mark);
    }
    const head = el('span', {class: 'rp-playhead'});
    ruler.append(head);
    // Click or drag along the ruler to scrub, like a timeline in an animation app.
    const frameAt = event => {
      const box = ruler.getBoundingClientRect();
      return Math.round(Math.min(1, Math.max(0, (event.clientX - box.left) / box.width)) * (frames - 1)) + 1;
    };
    ruler.addEventListener('pointerdown', event => {
      ruler.setPointerCapture(event.pointerId);
      set(frameAt(event), true);
    });
    ruler.addEventListener('pointermove', event => {
      if (ruler.hasPointerCapture(event.pointerId)) set(frameAt(event), true);
    });
    const scrub = el('input', {type: 'range', min: '1', max: String(frames), step: '1', value: String(frame), class: 'rp-scrub', 'aria-label': 'Frame'});
    const readout = el('span', {class: 'rp-readout'});
    const prev = el('button', {type: 'button', class: 'secondary', text: 'Previous', 'aria-label': 'Previous frame'});
    const play = el('button', {type: 'button', class: 'rp-play', text: 'Play'});
    const next = el('button', {type: 'button', class: 'secondary', text: 'Next', 'aria-label': 'Next frame'});
    const loop = el('input', {type: 'checkbox'});
    loop.checked = looping;
    const loopLabel = el('label', {class: 'rp-chip'}, loop, ' Loop');
    const scrubSound = el('input', {type: 'checkbox'});
    scrubSound.checked = Boolean(clip);
    const scrubLabel = el('label', {class: 'rp-chip'}, scrubSound, ' Scrub sound');
    const transport = el('div', {class: 'transport rp-transport'}, prev, play, next, loopLabel, ...(clip ? [scrubLabel] : []), readout);
    const lanes = el('div', {class: 'rp-lanes'});
    host.classList.add('rp-timeline');
    host.append(ruler, lanes, scrub, transport);

    function poseName(index) {
      const pose = poses.find(item => item.frame === index);
      return pose ? ` · ${pose.label}` : '';
    }
    function set(value, fromUser = false) {
      if (fromUser) stop();
      const previous = frame;
      frame = ((value - 1 + frames) % frames) + 1;
      if (fromUser && clip && scrubSound.checked && frame !== previous) clip.scrub((frame - 1) / fps, fps).catch(() => {});
      scrub.value = frame;
      scrub.setAttribute('aria-valuetext', `Frame ${frame} of ${frames}${poseName(frame).replace(' · ', ', ')}`);
      head.style.setProperty('--at', (frame - 1) / (frames - 1));
      readout.textContent = `Frame ${frame} of ${frames}${poseName(frame)}`;
      onChange?.(frame);
    }
    function stop() {
      if (playing !== null) {
        cancelAnimationFrame(playing);
        clip?.stop();
      }
      playing = null;
      play.textContent = 'Play';
      play.setAttribute('aria-pressed', 'false');
    }
    function begin() {
      if (frame === frames && !loop.checked) set(1);
      let began = performance.now();
      let from = frame;
      play.textContent = 'Pause';
      play.setAttribute('aria-pressed', 'true');
      const startSound = () => clip?.play((from - 1) / fps).catch(() => {});
      startSound();
      function tick(now) {
        // With sound, the audio clock leads so picture never drifts from the track.
        const heard = clip?.time();
        const seconds = heard == null ? (now - began) / 1000 : heard - (from - 1) / fps;
        let target = from + Math.floor(Math.max(0, seconds) * fps);
        if (target > frames) {
          if (!loop.checked) { set(frames); stop(); return; }
          from = 1;
          began = now;
          target = 1;
          startSound();
        }
        if (target !== frame) set(target);
        playing = requestAnimationFrame(tick);
      }
      playing = requestAnimationFrame(tick);
    }
    play.addEventListener('click', () => (playing === null ? begin() : stop()));
    prev.addEventListener('click', () => set(frame - 1, true));
    next.addEventListener('click', () => set(frame + 1, true));
    scrub.addEventListener('input', () => set(Number(scrub.value), true));
    play.setAttribute('aria-pressed', 'false');
    set(frame);

    // A lane of keys a student drags along the frames (mouse, touch or arrow keys).
    // Keys keep their order: each stays between its neighbours.
    function addLane({label, values, min = 1, max = frames, name = index => `${label} ${index + 1}`, text = index => String(index + 1), onChange: changed}) {
      const row = el('div', {class: 'rp-lane', role: 'group', 'aria-label': label});
      const title = el('span', {class: 'rp-lane-title', text: label, 'aria-hidden': 'true'});
      const track = el('div', {class: 'rp-lane-track'});
      row.append(title, track);
      lanes.append(row);
      const buttons = values.map((_, index) => {
        const button = el('button', {type: 'button', class: 'rp-lane-key' + (index % 2 ? ' is-alt' : ''), text: text(index)});
        track.append(button);
        return button;
      });
      const clamp = (index, value) => Math.max(index === 0 ? min : values[index - 1] + 1, Math.min(index === values.length - 1 ? max : values[index + 1] - 1, value));
      function paint() {
        buttons.forEach((button, index) => {
          button.style.setProperty('--at', at(values[index]));
          button.setAttribute('aria-label', `${name(index)}, frame ${values[index]}. Left and right arrows move it one frame.`);
        });
      }
      function move(index, value) {
        values[index] = clamp(index, Math.round(value));
        paint();
        set(values[index], true);
        changed?.(values);
      }
      buttons.forEach((button, index) => {
        button.addEventListener('keydown', event => {
          const step = {ArrowLeft: -1, ArrowRight: 1, ArrowDown: -1, ArrowUp: 1}[event.key];
          if (!step) return;
          event.preventDefault();
          move(index, values[index] + step * (event.shiftKey ? 4 : 1));
        });
        button.addEventListener('click', () => set(values[index], true));
        button.addEventListener('pointerdown', event => {
          button.setPointerCapture(event.pointerId);
          button.classList.add('is-dragging');
        });
        button.addEventListener('pointermove', event => {
          if (!button.hasPointerCapture(event.pointerId)) return;
          const box = track.getBoundingClientRect();
          const value = Math.round(Math.min(1, Math.max(0, (event.clientX - box.left) / box.width)) * (frames - 1)) + 1;
          if (value !== values[index]) move(index, value);
        });
        const release = () => button.classList.remove('is-dragging');
        button.addEventListener('pointerup', release);
        button.addEventListener('pointercancel', release);
      });
      paint();
      return {
        get values() { return values; },
        set(next) { next.forEach((value, index) => { values[index] = value; }); paint(); changed?.(values); },
        focus(index) { buttons[index]?.focus(); },
        remove() { row.remove(); },
      };
    }

    return {
      addLane,
      get frame() { return frame; },
      get playing() { return playing !== null; },
      set: value => set(value, true),
      step: delta => set(frame + delta, true),
      toggle: () => (playing === null ? begin() : stop()),
      stop,
    };
  }

  // A row of checkbox chips. Returns {name: input}.
  function toggles(host, items, onChange) {
    host.classList.add('rp-toggles');
    const inputs = {};
    for (const {name, label, checked = false, hint} of items) {
      const input = el('input', {type: 'checkbox'});
      input.checked = checked;
      input.addEventListener('change', () => onChange?.(name, input.checked));
      const chip = el('label', {class: 'rp-chip'}, input, ' ' + label);
      if (hint) chip.title = hint;
      host.append(chip);
      inputs[name] = input;
    }
    return inputs;
  }

  // Check it: a live status line that is either passing or not yet.
  function check(host) {
    host.classList.add('rp-check');
    host.setAttribute('role', 'status');
    const badge = el('strong', {class: 'rp-check-badge'});
    const text = el('span');
    host.append(badge, ' ', text);
    return {
      set(pass, message) {
        host.dataset.pass = String(pass);
        badge.textContent = pass ? 'Check it · Passed' : 'Check it · Not yet';
        if (text.textContent !== message) text.textContent = message;
      },
    };
  }

  // Comma and period step frames, space or K plays, when focus is inside the demo but not in a text field.
  function keyAction(root, clock) {
    root.addEventListener('keydown', event => {
      if (event.target.matches('input[type="number"], input[type="text"], textarea, select')) return;
      if (event.key === ',') { clock.step(-1); event.preventDefault(); }
      else if (event.key === '.') { clock.step(1); event.preventDefault(); }
      else if (event.key === 'k' || event.key === 'K') { clock.toggle(); event.preventDefault(); }
    });
  }

  // Interpolation helpers shared by pose models.
  const lerp = (a, b, t) => a + (b - a) * t;
  const smooth = t => t * t * (3 - 2 * t);
  // Keys: [[frame, value], ...] sorted. Smooth (ease in/out) between keys, held outside.
  function keyed(keys, frame, ease = smooth) {
    if (frame <= keys[0][0]) return keys[0][1];
    for (let index = 1; index < keys.length; index++) {
      const [f1, v1] = keys[index];
      const [f0, v0] = keys[index - 1];
      if (frame <= f1) return lerp(v0, v1, ease((frame - f0) / (f1 - f0)));
    }
    return keys[keys.length - 1][1];
  }


  // ---- Measuring ---------------------------------------------------------------
  // Arc fit: the circle that best fits a path (Kasa least-squares fit), plus how far each
  // point sits off it. A point far off the circle is the frame that breaks the arc.
  function arcFit(points) {
    if (points.length < 3) return null;
    let sx = 0, sy = 0, sxx = 0, syy = 0, sxy = 0, sxz = 0, syz = 0, sz = 0;
    for (const [x, y] of points) {
      const z = x * x + y * y;
      sx += x; sy += y; sxx += x * x; syy += y * y; sxy += x * y; sxz += x * z; syz += y * z; sz += z;
    }
    const n = points.length;
    // Solve [sxx sxy sx; sxy syy sy; sx sy n] [D E F] = -[sxz syz sz]
    const m = [[sxx, sxy, sx, -sxz], [sxy, syy, sy, -syz], [sx, sy, n, -sz]];
    for (let col = 0; col < 3; col++) {
      let pivot = col;
      for (let row = col + 1; row < 3; row++) if (Math.abs(m[row][col]) > Math.abs(m[pivot][col])) pivot = row;
      [m[col], m[pivot]] = [m[pivot], m[col]];
      if (Math.abs(m[col][col]) < 1e-9) return null; // straight line: no single arc
      for (let row = 0; row < 3; row++) {
        if (row === col) continue;
        const factor = m[row][col] / m[col][col];
        for (let k = col; k < 4; k++) m[row][k] -= factor * m[col][k];
      }
    }
    const [D, E, F] = [m[0][3] / m[0][0], m[1][3] / m[1][1], m[2][3] / m[2][2]];
    const cx = -D / 2;
    const cy = -E / 2;
    const r = Math.sqrt(Math.max(0, cx * cx + cy * cy - F));
    if (!Number.isFinite(r) || r > 1e5) return null;
    const deviations = points.map(([x, y]) => Math.hypot(x - cx, y - cy) - r);
    let worst = 0;
    deviations.forEach((value, index) => { if (Math.abs(value) > Math.abs(deviations[worst])) worst = index; });
    return {cx, cy, r, deviations, worst: {index: worst, value: deviations[worst]}};
  }

  // Arc breaks on a tracked path that may hold several arcs (a bounce, a walk).
  // points: [{frame, x, y}] in frame order. Contacts (fast vertical reversals, like a ball
  // hitting the floor) split the path into separate arcs. Each other point is predicted from
  // nearby points on its own arc (a curve through them, by frame time), leaving itself out.
  // The miss splits into:
  //   off   — distance across the path (the drawing leaves the arc)
  //   along — distance along the path (a spacing problem, not an arc problem)
  function arcBreaks(points, {threshold = 4} = {}) {
    const unique = points.filter((point, index) => index === 0 || Math.hypot(point.x - points[index - 1].x, point.y - points[index - 1].y) > .5);
    const n = unique.length;
    const speed = unique.slice(1).map((point, index) => (point.y - unique[index].y) / (point.frame - unique[index].frame));
    const fastest = Math.max(...speed.map(Math.abs), 0);
    const contacts = [];
    for (let index = 1; index < n - 1; index++) {
      const [before, after] = [speed[index - 1], speed[index]];
      // Moving down the screen, then up: a hit on the floor (or any surface below), not the top of an arc.
      if (before > 0 && after < 0 && Math.min(before, -after) > fastest * .2) contacts.push(index);
    }
    const bounds = [0, ...contacts, n - 1];
    const segmentOf = index => {
      for (let k = 1; k < bounds.length; k++) if (index <= bounds[k]) return [bounds[k - 1], bounds[k]];
      return [0, n - 1];
    };
    const windows = index => [[-2, -1, 1, 2], [-1, 1, 2, 3], [-3, -2, -1, 1], [-1, 1, 2], [-2, -1, 1]].map(offsets => offsets.map(offset => index + offset));
    const checked = [];
    for (let index = 1; index < n - 1; index++) {
      if (contacts.includes(index)) continue;
      const [from, to] = segmentOf(index);
      const around = windows(index).find(list => list.every(k => k >= from && k <= to))?.map(k => unique[k]);
      if (!around) continue;
      const at = unique[index].frame;
      const predict = key => around.reduce((sum, point, i) => {
        let weight = 1;
        around.forEach((other, j) => { if (i !== j) weight *= (at - other.frame) / (point.frame - other.frame); });
        return sum + weight * point[key];
      }, 0);
      const miss = [unique[index].x - predict('x'), unique[index].y - predict('y')];
      const tangent = [unique[Math.min(index + 1, to)].x - unique[Math.max(index - 1, from)].x, unique[Math.min(index + 1, to)].y - unique[Math.max(index - 1, from)].y];
      const length = Math.hypot(...tangent) || 1;
      const along = (miss[0] * tangent[0] + miss[1] * tangent[1]) / length;
      const off = Math.abs(miss[0] * tangent[1] - miss[1] * tangent[0]) / length;
      checked.push({frame: at, index, off, along});
    }
    // A bad drawing also throws off the prediction for its neighbours. Keep the worst one only.
    const breaks = [];
    for (const item of checked.filter(entry => entry.off > threshold).sort((a, b) => b.off - a.off)) {
      if (!breaks.some(kept => Math.abs(kept.index - item.index) <= 2)) breaks.push(item);
    }
    return {checked: checked.length, breaks, contacts: contacts.map(index => unique[index].frame), points: unique};
  }

  // Speech or sound segments from per-frame loudness: where sound starts and stops.
  // Returns [{start, end}] in 1-based frame numbers. Short dips (under `bridge` frames) are
  // joined so one word with a soft consonant stays one segment.
  function soundSegments(energy, {on = .06, bridge = 3, shortest = 2} = {}) {
    const segments = [];
    let start = null;
    energy.forEach((value, index) => {
      if (value > on && start === null) start = index;
      if (value <= on && start !== null) { segments.push({start: start + 1, end: index}); start = null; }
    });
    if (start !== null) segments.push({start: start + 1, end: energy.length});
    const joined = [];
    for (const segment of segments) {
      const last = joined[joined.length - 1];
      if (last && segment.start - last.end <= bridge) last.end = segment.end;
      else joined.push({...segment});
    }
    return joined.filter(segment => segment.end - segment.start + 1 >= shortest);
  }

  // Sagitta: how far a middle point bows away from the straight line between two ends.
  // Positive means it bows up on screen (smaller y).
  function bow(start, middle, end) {
    const dx = end[0] - start[0];
    const dy = end[1] - start[1];
    const length = Math.hypot(dx, dy) || 1;
    return ((middle[0] - start[0]) * dy - (middle[1] - start[1]) * dx) / length * (dx >= 0 ? 1 : -1);
  }

  // Spacing: the gap between each frame and the next, and any pop (a gap far bigger than the one before).
  function spacing(points, {pop = 2.2, floor = 3} = {}) {
    const gaps = points.slice(1).map((point, index) => Math.hypot(point[0] - points[index][0], point[1] - points[index][1]));
    // A hitch is an abrupt change: one gap at least `pop` times bigger or smaller than the one before,
    // and the change is large compared with the fastest gap (so a gentle slow out never counts).
    const fastest = Math.max(...gaps, 0);
    const hitches = [];
    gaps.forEach((gap, index) => {
      if (index === 0) return;
      const before = gaps[index - 1];
      const ratio = Math.max(gap, before) / Math.max(Math.min(gap, before), .5);
      if (Math.max(gap, before) > floor && ratio >= pop && Math.abs(gap - before) >= fastest * .4) {
        hitches.push({index, from: before, to: gap, kind: gap > before ? 'jump' : 'stall'});
      }
    });
    const pops = hitches.map(hitch => hitch.index);
    // Describe the shape of the spacing from where the biggest gap sits.
    const most = Math.max(...gaps, 0);
    const least = Math.min(...gaps);
    const peak = gaps.indexOf(most) / Math.max(1, gaps.length - 1);
    const soft = edge => edge < most * .5;
    const profile = most < 1 || most / Math.max(least, .5) < 1.5 ? 'about even spacing'
      : peak <= .2 && soft(gaps[gaps.length - 1]) ? 'starts fast, then slows in'
      : peak >= .8 && soft(gaps[0]) ? 'slow out, then ends fast'
      : soft(gaps[0]) && soft(gaps[gaps.length - 1]) ? 'slow out, fastest in the middle, slow in'
      : 'uneven spacing';
    return {gaps, pops, hitches, profile};
  }

  // Spacing bars: one bar per gap, the current frame highlighted, pops flagged.
  function spacingBars(host, {label = 'Spacing between frames'} = {}) {
    host.classList.add('rp-bars');
    const title = el('p', {class: 'rp-bars-title', text: label});
    const row = el('div', {class: 'rp-bars-row', 'aria-hidden': 'true'});
    host.append(title, row);
    return {
      update(gaps, current, pops = []) {
        const max = Math.max(...gaps, 1);
        if (row.children.length !== gaps.length) row.replaceChildren(...gaps.map(() => el('span', {class: 'rp-bar'})));
        gaps.forEach((gap, index) => {
          const bar = row.children[index];
          bar.style.setProperty('--h', Math.max(.04, gap / max));
          bar.classList.toggle('is-current', index + 2 === current);
          bar.classList.toggle('is-pop', pops.includes(index));
          bar.title = `Frame ${index + 1} to ${index + 2}: ${Math.round(gap)} px`;
        });
      },
    };
  }

  window.RoughPassDemo = {arcFit, arcBreaks, soundSegments, bow, spacing, spacingBars, sharpCanvas, sound, timeline, toggles, check, keyAction, el, lerp, smooth, keyed, reducedMotion};
})();
