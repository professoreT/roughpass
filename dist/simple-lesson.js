// Simple lesson pattern: motion demos, one-app-at-a-time steps, and check lists.
(() => {
  // ---------- 1 · Try it: tracks that play in sync ----------
  // Each [data-motion-demo] holds .demo-track elements whose data-frames is a list of
  // [x%, y%, scaleX, scaleY] per frame (y is height above the floor).
  for (const demo of document.querySelectorAll('[data-motion-demo]')) {
    const tracks = [...demo.querySelectorAll('.demo-track')].map(track => {
      const frames = JSON.parse(track.dataset.frames).map(f => Array.isArray(f) ? f : [f, 0, 1, 1]);
      const stage = track.querySelector('.demo-stage');
      // A floor mark (where a foot should stay) and a block (something to arc over).
      if (track.dataset.mark) {
        const mark = document.createElement('span');
        mark.className = 'floor-mark';
        mark.style.left = track.dataset.mark + '%';
        stage.append(mark);
      }
      if (track.dataset.block) {
        const [x0, x1, h] = JSON.parse(track.dataset.block);
        const block = document.createElement('span');
        block.className = 'block';
        Object.assign(block.style, {left: x0 + '%', width: (x1 - x0) + '%', height: `calc(${h}% * .78)`});
        stage.append(block);
      }
      // One ghost per drawing: a held drawing (same spot as the frame before) gets no new ghost.
      let drawing = 0;
      frames.forEach(([x, y, sx, sy], i) => {
        const prev = frames[i - 1];
        if (prev && prev[0] === x && prev[1] === y && prev[2] === sx && prev[3] === sy) return;
        const ghost = document.createElement('span');
        ghost.className = 'ghost';
        ghost.setAttribute('aria-hidden', 'true');
        ghost.textContent = ++drawing;
        ghost.style.left = x + '%';
        ghost.style.bottom = `calc(${y}% * .78)`;
        stage.append(ghost);
      });
      const ball = document.createElement('span');
      ball.className = 'ball';
      ball.setAttribute('aria-hidden', 'true');
      stage.append(ball);
      return {frames, ball};
    });
    const count = Math.max(...tracks.map(t => t.frames.length));
    const playButton = demo.querySelector('[data-demo-play]');
    const stepButton = demo.querySelector('[data-demo-step]');
    const ghostToggle = demo.querySelector('[data-demo-ghosts]');
    const readout = demo.querySelector('.demo-frame');
    const fps = Number(demo.dataset.fps || 8);
    let frame = 0;
    let timer;

    function show() {
      for (const {frames, ball} of tracks) {
        const [x, y, sx, sy] = frames[Math.min(frame, frames.length - 1)];
        ball.style.left = x + '%';
        ball.style.bottom = `calc(${y}% * .78)`;
        ball.style.transform = `scale(${sx}, ${sy})`;
      }
      if (readout) readout.textContent = `Frame ${frame + 1} of ${count}`;
    }
    function stop() {
      clearTimeout(timer);
      timer = undefined;
      playButton.textContent = 'Play';
      playButton.setAttribute('aria-pressed', 'false');
    }
    function tick() {
      frame = (frame + 1) % count;
      show();
      // Hold the last frame so the stop is easy to see.
      timer = setTimeout(tick, frame === count - 1 ? 900 : 1000 / fps);
    }
    playButton.addEventListener('click', () => {
      if (timer) return stop();
      playButton.textContent = 'Pause';
      playButton.setAttribute('aria-pressed', 'true');
      timer = setTimeout(tick, 1000 / fps);
    });
    stepButton?.addEventListener('click', () => { stop(); frame = (frame + 1) % count; show(); });
    ghostToggle?.addEventListener('change', () => demo.classList.toggle('hide-ghosts', !ghostToggle.checked));
    show();
    // Autoplay only when motion is welcome and the demo is on screen.
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches && 'IntersectionObserver' in window) {
      const seen = new IntersectionObserver(entries => {
        if (entries.some(e => e.isIntersecting) && !timer && !demo.dataset.autoplayed) {
          demo.dataset.autoplayed = 'yes';
          playButton.click();
        }
      }, {threshold: .6});
      seen.observe(demo);
    }
  }

  // ---------- 2 · Do it in your app: show one app, remember the choice ----------
  for (const picker of document.querySelectorAll('[data-app-picker]')) {
    const key = 'rough-pass-app-' + picker.dataset.appPicker;
    const buttons = [...picker.querySelectorAll('button[data-app]')];
    const panels = [...document.querySelectorAll(`[data-app-panel="${picker.dataset.appPicker}"]`)];
    function choose(app) {
      for (const b of buttons) b.setAttribute('aria-pressed', String(b.dataset.app === app));
      for (const p of panels) p.hidden = p.dataset.app !== app;
    }
    let saved = '';
    try { saved = localStorage.getItem(key) || ''; } catch {}
    choose(buttons.some(b => b.dataset.app === saved) ? saved : buttons[0].dataset.app);
    for (const b of buttons) b.addEventListener('click', () => {
      choose(b.dataset.app);
      try { localStorage.setItem(key, b.dataset.app); } catch {}
    });
  }

  // ---------- One-tap question: say why, right or wrong ----------
  for (const choice of document.querySelectorAll('[data-choice]')) {
    const feedback = choice.querySelector('.choice-feedback');
    for (const b of choice.querySelectorAll('button[data-correct]')) b.addEventListener('click', () => {
      for (const other of choice.querySelectorAll('button[data-correct]')) other.setAttribute('aria-pressed', String(other === b));
      const right = b.dataset.correct === 'yes';
      feedback.className = 'choice-feedback ' + (right ? 'is-right' : 'is-wrong');
      feedback.textContent = (right ? 'Yes. ' : 'Not quite. ') + b.dataset.feedback;
    });
  }

  // ---------- Open a closed "More" box when a link points inside it ----------
  function openTarget() {
    const target = location.hash && document.getElementById(decodeURIComponent(location.hash.slice(1)));
    if (!target) return;
    for (let el = target; el; el = el.parentElement) if (el.tagName === 'DETAILS') el.open = true;
    target.scrollIntoView();
  }
  addEventListener('hashchange', openTarget);
  openTarget();
})();
