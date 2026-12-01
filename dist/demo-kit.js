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
  // The region keeps the stage's aspect ratio, so the layout never jumps.
  function sharpCanvas(canvas, width, height, draw, {narrow} = {}) {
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
      view = narrow && shown < narrow.below
        ? {x: narrow.view[0], y: narrow.view[1], w: narrow.view[2], h: narrow.view[2] * height / width}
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
    return {redraw, renderNow: render, toLocal};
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
    function addLane({label, values, name = index => `${label} ${index + 1}`, onChange: changed}) {
      const row = el('div', {class: 'rp-lane', role: 'group', 'aria-label': label});
      const title = el('span', {class: 'rp-lane-title', text: label, 'aria-hidden': 'true'});
      const track = el('div', {class: 'rp-lane-track'});
      row.append(title, track);
      lanes.append(row);
      const buttons = values.map((_, index) => {
        const button = el('button', {type: 'button', class: 'rp-lane-key' + (index % 2 ? ' is-alt' : ''), text: String(index + 1)});
        track.append(button);
        return button;
      });
      const clamp = (index, value) => Math.max(index === 0 ? 1 : values[index - 1] + 1, Math.min(index === values.length - 1 ? frames : values[index + 1] - 1, value));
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

  window.RoughPassDemo = {sharpCanvas, sound, timeline, toggles, check, keyAction, el, lerp, smooth, keyed, reducedMotion};
})();
