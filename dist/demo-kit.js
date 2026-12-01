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

  // Timeline: visual ruler (ticks, pose labels, key diamonds, playhead) over an accessible range input,
  // plus Previous, Play, Next, Loop and a frame readout.
  function timeline(host, {frames, fps = 24, start = 1, poses = [], keys = [], loop: looping = true, onChange}) {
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
    const transport = el('div', {class: 'transport rp-transport'}, prev, play, next, loopLabel, readout);
    host.classList.add('rp-timeline');
    host.append(ruler, scrub, transport);

    function poseName(index) {
      const pose = poses.find(item => item.frame === index);
      return pose ? ` · ${pose.label}` : '';
    }
    function set(value, fromUser = false) {
      if (fromUser) stop();
      frame = ((value - 1 + frames) % frames) + 1;
      scrub.value = frame;
      scrub.setAttribute('aria-valuetext', `Frame ${frame} of ${frames}${poseName(frame).replace(' · ', ', ')}`);
      head.style.setProperty('--at', (frame - 1) / (frames - 1));
      readout.textContent = `Frame ${frame} of ${frames}${poseName(frame)}`;
      onChange?.(frame);
    }
    function stop() {
      if (playing !== null) cancelAnimationFrame(playing);
      playing = null;
      play.textContent = 'Play';
      play.setAttribute('aria-pressed', 'false');
    }
    function begin() {
      if (frame === frames && !loop.checked) set(1);
      const began = performance.now();
      const from = frame;
      play.textContent = 'Pause';
      play.setAttribute('aria-pressed', 'true');
      function tick(now) {
        const steps = Math.floor((now - began) * fps / 1000);
        let target = from + steps;
        if (target > frames) {
          if (!loop.checked) { set(frames); stop(); return; }
          target = ((target - 1) % frames) + 1;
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
    return {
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

  window.RoughPassDemo = {sharpCanvas, timeline, toggles, check, keyAction, el, lerp, smooth, keyed, reducedMotion};
})();
