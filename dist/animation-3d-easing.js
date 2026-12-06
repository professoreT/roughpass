(() => {
  const get = id => document.getElementById(id);
  const mode = get('easing-mode');
  const shape = get('easing-shape');
  const path = get('easing-path');
  const frame = get('easing-frame');
  const play = get('easing-play');
  const status = get('easing-status');
  const steps = [...document.querySelectorAll('[data-easing-step]')];
  const first = Number(frame.min);
  const last = Number(frame.max);
  const fps = 24;
  const travel = 6;
  const palette = {
    ink: '#182338', paper: '#f4f6fa', line: '#6c7a90', grid: '#cbd3df',
    reference: '#00665f', practice: '#6537a8',
  };
  const graph = get('easing-graph');
  const graphContext = graph.getContext('2d');
  const views = ['reference', 'practice'].map(name => {
    const canvas = get('easing-' + name);
    return {canvas, context: canvas.getContext('2d'), readout: get('easing-' + name + '-readout')};
  });
  const open3d = get('easing-open-3d');
  const threePanel = get('easing-3d-panel');
  const threeStatus = get('easing-3d-status');
  const cameras = [...threePanel.querySelectorAll('[data-easing-camera]')];
  const colors = [palette.reference, palette.practice];
  const sampleTimes = Array.from({length: (last - first) / 4 + 1}, (_, index) => timeAt(first + index * 4));
  let playback = null;
  let viewer = null;

  function timeAt(current) {
    return (current - first) / (last - first);
  }

  function stroke(context, points, color, width = 1) {
    context.beginPath();
    points.forEach(([x, y], index) => {
      if (index === 0) context.moveTo(x, y);
      else context.lineTo(x, y);
    });
    context.strokeStyle = color;
    context.lineWidth = width;
    context.stroke();
  }

  function dot(context, [x, y], radius, fill, color, width = 1) {
    context.beginPath();
    context.arc(x, y, radius, 0, Math.PI * 2);
    context.fillStyle = fill;
    context.fill();
    context.lineWidth = width;
    context.strokeStyle = color;
    context.stroke();
  }

  function drawGraph(t, preset, circle) {
    if (!graphContext) return;
    const ctx = graphContext;
    const {width, height} = graph;
    const left = 112;
    const right = width - 33;
    const top = 27;
    const bottom = height - 53;
    const x = value => left + value * (right - left);
    const y = value => bottom - value * (bottom - top);
    const graphPoint = (time, value) => [x(time), y(value)];
    ctx.fillStyle = palette.paper;
    ctx.fillRect(0, 0, width, height);
    ctx.setLineDash([]);
    const fontSize = Math.min(32, Math.ceil(width / (graph.clientWidth || width) * 16));
    ctx.font = fontSize + 'px system-ui, sans-serif';
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'right';
    for (const value of [0, .25, .5, .75, 1]) {
      stroke(ctx, [[left, y(value)], [right, y(value)]], palette.grid);
      ctx.fillStyle = palette.ink;
      ctx.fillText(circle ? (value * 100) + '%' : String(value * travel), left - 10, y(value));
    }
    ctx.textAlign = 'center';
    for (const tick of [1, 7, 13, 19, 25]) {
      const at = x(timeAt(tick));
      stroke(ctx, [[at, top], [at, bottom]], palette.grid);
      ctx.fillStyle = palette.ink;
      ctx.fillText(String(tick), at, bottom + 24);
    }
    stroke(ctx, [[left, top], [left, bottom], [right, bottom]], palette.line, 2);
    stroke(ctx, [[x(t), top], [x(t), bottom]], palette.ink, 1.5);

    const curve = Array.from({length: 61}, (_, i) => graphPoint(i / 60, preset.value(i / 60)));
    stroke(ctx, curve, palette.practice, 4);
    ctx.setLineDash([9, 7]);
    stroke(ctx, [graphPoint(0, 0), graphPoint(1, 1)], palette.reference, 3);
    ctx.setLineDash([]);
    for (const key of [graphPoint(0, 0), graphPoint(1, 1)]) {
      const [kx, ky] = key;
      stroke(ctx, [[kx, ky - 5], [kx + 5, ky], [kx, ky + 5], [kx - 5, ky], [kx, ky - 5]], palette.ink, 2);
    }
    dot(ctx, graphPoint(t, t), 7, palette.paper, palette.reference, 3);
    dot(ctx, graphPoint(t, preset.value(t)), preset === easingPresets.linear ? 3 : 6, palette.practice, palette.ink, 1.5);
  }

  function polygon(ctx, points, fill) {
    ctx.beginPath();
    points.forEach(([x, y], index) => {
      if (index === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.strokeStyle = palette.ink;
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }

  function drawMesh(ctx, point, primitive, color) {
    const [x, y] = point;
    ctx.save();
    ctx.translate(x, y);
    if (primitive === 'cube') {
      polygon(ctx, [[-15,-9], [0,-17], [15,-9], [0,-1]], '#e0e8ed');
      polygon(ctx, [[-15,-9], [0,-1], [0,17], [-15,9]], color);
      polygon(ctx, [[0,-1], [15,-9], [15,9], [0,17]], '#aab8cb');
    } else if (primitive === 'sphere') {
      dot(ctx, [0,0], 14, color, palette.ink, 2);
      ctx.beginPath();
      ctx.ellipse(0, 0, 6, 13, 0, 0, Math.PI * 2);
      ctx.strokeStyle = '#e0e8ed';
      ctx.lineWidth = 1.4;
      ctx.stroke();
      stroke(ctx, [[-13,0], [13,0]], '#e0e8ed', 1.4);
    } else {
      polygon(ctx, [[0,-18], [14,10], [7,15], [-7,15], [-14,10]], color);
      stroke(ctx, [[-14,10], [0,7], [14,10]], '#e0e8ed', 1.4);
    }
    ctx.restore();
  }

  function drawMotion(view, motion, circle, color) {
    if (!view.context) return;
    const {canvas, context: ctx} = view;
    const {width, height} = canvas;
    const center = [width / 2, height / 2];
    const radius = 76;
    function point(progress) {
      if (!circle) return [46 + progress * (width - 92), center[1]];
      const angle = -Math.PI / 2 + progress * 2 * Math.PI;
      return [center[0] + radius * Math.cos(angle), center[1] + radius * Math.sin(angle)];
    }
    ctx.fillStyle = palette.paper;
    ctx.fillRect(0, 0, width, height);
    if (circle) dot(ctx, center, radius, palette.paper, palette.line, 2);
    else stroke(ctx, [point(0), point(1)], palette.line, 2);
    for (const sample of motion.samples) {
      dot(ctx, point(sample), 3.5, palette.paper, color, 2);
    }
    const current = point(motion.progress);
    dot(ctx, current, 22, '#fff', color, 3);
    drawMesh(ctx, current, shape.value, color);
  }

  function render(announce = false) {
    const current = Number(frame.value);
    const t = timeAt(current);
    const previous = timeAt(Math.max(first, current - 1));
    const preset = easingPresets[mode.value];
    const circle = path.value === 'circle';
    get('easing-frame-label').textContent = `${current} of ${last}`;
    frame.setAttribute('aria-valuetext', `Frame ${current} of ${last}`);
    get('easing-axis').textContent = circle
      ? 'Vertical · Path progress (%). Horizontal · Frame.'
      : 'Vertical · X Location (Blender units). Horizontal · Frame.';
    for (const id of ['easing-curve-name', 'easing-practice-title']) {
      get(id).textContent = 'Your Try · ' + preset.name;
    }
    steps.forEach(button => {
      const boundary = Number(button.dataset.easingStep) < 0 ? first : last;
      button.setAttribute('aria-disabled', String(current === boundary));
    });
    drawGraph(t, preset, circle);
    const motion = [easingPresets.linear, preset].map(item => {
      const progress = item.value(t);
      return {progress, distance: progress - item.value(previous), samples: sampleTimes.map(item.value)};
    });
    const descriptions = motion.map(({progress, distance}, index) => {
      const value = circle ? `${(progress * 100).toFixed(2)}% of a lap` : `X ${(progress * travel).toFixed(2)} units`;
      const gap = circle ? `${(distance * 100).toFixed(2)}% of a lap` : `${(distance * travel).toFixed(2)} units`;
      const text = `${value}. ${current === first ? 'Start key.' : `Moved ${gap} since the last frame.`}`;
      views[index].readout.textContent = text;
      if (threePanel.hidden) drawMotion(views[index], motion[index], circle, colors[index]);
      return text;
    });
    if (!threePanel.hidden) viewer.setMotion({primitive: shape.value, circle, views: motion});
    if (announce) {
      const text = `Frame ${current} of ${last}. Reference. ${descriptions[0]} Your Try, ${preset.name}. ${descriptions[1]}`;
      if (status.textContent !== text) status.textContent = text;
    }
  }

  function pause() {
    if (playback !== null) cancelAnimationFrame(playback);
    playback = null;
    play.textContent = 'Play both';
  }

  function goTo(value) {
    pause();
    frame.value = Math.max(first, Math.min(last, value));
    render(true);
  }

  function selectCamera(active) {
    for (const button of cameras) button.setAttribute('aria-pressed', String(button === active));
  }

  function show3d(open) {
    if (!open) {
      viewer?.leaveInput();
      if (threePanel.contains(document.activeElement)) open3d.focus();
    }
    threePanel.hidden = !open;
    open3d.setAttribute('aria-expanded', String(open));
    open3d.textContent = open ? 'Close 3D view' : 'Open 3D view';
    for (const view of views) view.canvas.hidden = open;
    render();
  }

  function useDiagram(restoreFocus = false) {
    viewer = null;
    show3d(false);
    threeStatus.textContent = '3D view unavailable. Continue with the motion diagrams and frame controls.';
    if (restoreFocus) open3d.focus({preventScroll: true});
  }

  open3d.addEventListener('click', async () => {
    if (open3d.getAttribute('aria-disabled') === 'true') return;
    if (viewer) {
      show3d(threePanel.hidden);
      return;
    }
    open3d.setAttribute('aria-disabled', 'true');
    threeStatus.textContent = 'Loading the 3D view…';
    try {
      const {createEasingViewer} = await import('./animation-3d-easing-3d.js');
      viewer = createEasingViewer(get('easing-3d-viewport'), {
        travel, colors, onOrbit: () => selectCamera(null), onUnavailable: useDiagram,
      });
      selectCamera(cameras[0]);
      show3d(true);
      threeStatus.textContent = '';
    } catch {
      useDiagram();
    } finally {
      open3d.removeAttribute('aria-disabled');
    }
  });

  for (const button of cameras) {
    button.addEventListener('click', () => {
      viewer?.setView(button.dataset.easingCamera);
      selectCamera(button);
    });
  }

  frame.addEventListener('input', () => goTo(Number(frame.value)));
  for (const control of [mode, shape, path]) control.addEventListener('change', () => goTo(Number(frame.value)));
  for (const button of steps) {
    button.addEventListener('click', () => {
      if (button.getAttribute('aria-disabled') === 'true') return;
      goTo(Number(frame.value) + Number(button.dataset.easingStep));
    });
  }
  for (const button of document.querySelectorAll('[data-easing-frame]')) {
    button.addEventListener('click', () => goTo(Number(button.dataset.easingFrame)));
  }
  play.addEventListener('click', () => {
    if (playback !== null) {
      pause();
      render(true);
      return;
    }
    frame.value = first;
    play.textContent = 'Pause';
    render();
    let started;
    function tick(now) {
      started ??= now;
      const next = Math.min(last, first + Math.floor((now - started) * fps / 1000));
      if (next !== Number(frame.value)) {
        frame.value = next;
        render(next === last);
      }
      if (next === last) pause();
      else playback = requestAnimationFrame(tick);
    }
    playback = requestAnimationFrame(tick);
  });
  window.addEventListener('resize', () => render());
  get('easing-controls').hidden = false;
  render();
})();
