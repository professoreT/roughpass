(() => {
  const get = id => document.getElementById('drawing-' + id);
  const scene = get('scene');
  const ease = get('ease');
  const hold = get('hold');
  const onion = get('onion');
  const slow = get('slow');
  const frame = get('frame');
  const play = get('play');
  const status = get('status');
  const steps = [...document.querySelectorAll('[data-drawing-step]')];
  const first = Number(frame.min);
  const last = Number(frame.max);
  const duration = last - first;
  const fps = 24;
  const holdNames = {1: 'ones', 2: 'twos', 3: 'threes'};
  const positionFormat = new Intl.NumberFormat('en', {style: 'percent', maximumFractionDigits: 2});
  const scenes = {
    slide: 'Slide the ball across the stage. Compare the spacing along a straight line.',
    kite: 'Follow the kite up and over. Both kites travel the same arc.',
    swing: 'Watch the sign swing around its fixed pivot. Compare when it crosses the center.',
  };
  const palette = {ink: '#182338', paper: '#f4f6fa', line: '#6c7a90', grid: '#dbe2eb'};
  const views = [
    {name: 'reference', accent: '#00665f', fill: '#aee2d5'},
    {name: 'practice', accent: '#6537a8', fill: '#dacef1'},
  ].map(view => {
    const canvas = get(view.name);
    const ctx = canvas.getContext('2d');
    canvas.hidden = !ctx;
    return {
      ...view, canvas, ctx,
      position: get(view.name + '-position'),
      exposure: get(view.name + '-exposure'),
      strip: get(view.name + '-strip'),
      chips: [],
    };
  });
  let current = Number(frame.value);
  let animation = null;

  function drawingAt(frameNumber, holdLength, preset) {
    const index = Math.floor((frameNumber - first) / holdLength);
    const start = first + index * holdLength;
    return {
      index,
      start,
      end: Math.min(last, start + holdLength - 1),
      progress: preset.value((start - first) / duration),
    };
  }

  function pointAt(progress) {
    if (scene.value === 'slide') return {x: 55 + 310 * progress, y: 130};
    if (scene.value === 'kite') {
      const angle = -2.78 + 2.42 * progress;
      return {x: 210 + Math.cos(angle) * 158, y: 208 + Math.sin(angle) * 158, angle: -.25 + .5 * progress};
    }
    const angle = -.98 + 1.96 * progress;
    return {x: 210 + Math.sin(angle) * 115, y: 36 + Math.cos(angle) * 115, angle: -angle};
  }

  function strokeLine(ctx, x1, y1, x2, y2) {
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
  }

  function drawStage({ctx, canvas, accent}, holdLength, preset) {
    ctx.fillStyle = palette.paper;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.strokeStyle = palette.grid;
    ctx.lineWidth = 1;
    for (let x = 20; x < canvas.width; x += 20) strokeLine(ctx, x, 12, x, canvas.height - 12);
    for (let y = 15; y < canvas.height; y += 20) strokeLine(ctx, 12, y, canvas.width - 12, y);

    ctx.strokeStyle = palette.line;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    for (let step = 0; step <= 40; step += 1) {
      const {x, y} = pointAt(step / 40);
      if (step === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
    ctx.fillStyle = accent;
    for (let start = first + holdLength; start < last; start += holdLength) {
      const {x, y} = pointAt(preset.value((start - first) / duration));
      ctx.beginPath();
      ctx.arc(x, y, 2.25, 0, 2 * Math.PI);
      ctx.fill();
    }

    ctx.fillStyle = palette.ink;
    ctx.font = '700 14px system-ui, sans-serif';
    ctx.textAlign = 'center';
    for (const [fraction, label] of [[0, 'Start'], [1, 'Finish']]) {
      const {x, y} = pointAt(fraction);
      ctx.beginPath();
      ctx.arc(x, y, 4, 0, 2 * Math.PI);
      ctx.fill();
      ctx.fillText(label, x, y + (scene.value === 'kite' ? 56 : 39));
    }
  }

  function drawPose({ctx, accent, fill}, progress, ghost = false) {
    const {x, y, angle} = pointAt(progress);
    ctx.save();
    ctx.strokeStyle = ghost ? accent : palette.ink;
    ctx.fillStyle = fill;
    ctx.lineWidth = 2;
    ctx.lineJoin = 'round';
    if (ghost) ctx.setLineDash([4, 4]);
    if (scene.value === 'swing') strokeLine(ctx, 210, 36, x, y);

    ctx.translate(x, y);
    ctx.rotate(angle ?? 0);
    ctx.beginPath();
    if (scene.value === 'slide') {
      ctx.arc(0, 0, 19, 0, 2 * Math.PI);
    } else if (scene.value === 'kite') {
      ctx.moveTo(0, -25);
      ctx.lineTo(19, -5);
      ctx.lineTo(0, 22);
      ctx.lineTo(-19, -5);
      ctx.closePath();
    } else {
      ctx.rect(-22, -8, 44, 25);
    }
    if (!ghost) ctx.fill();
    ctx.stroke();
    if (!ghost) {
      ctx.strokeStyle = accent;
      if (scene.value === 'slide') {
        ctx.beginPath();
        ctx.arc(0, 0, 12, Math.PI, 1.65 * Math.PI);
        ctx.stroke();
      } else if (scene.value === 'kite') {
        strokeLine(ctx, 0, -25, 0, 22);
        strokeLine(ctx, -19, -5, 19, -5);
        ctx.beginPath();
        ctx.moveTo(0, 22);
        ctx.quadraticCurveTo(-12, 27, 2, 36);
        ctx.quadraticCurveTo(13, 44, 0, 49);
        ctx.stroke();
      } else {
        strokeLine(ctx, -13, 1, 13, 1);
        strokeLine(ctx, -9, 8, 9, 8);
      }
    }
    ctx.restore();
  }

  function updateStrip(view, holdLength, drawing) {
    if (view.holdLength !== holdLength) {
      view.chips = [];
      for (let start = first; start <= last; start += holdLength) {
        const chip = document.createElement('span');
        chip.style.gridColumn = 'span ' + Math.min(holdLength, last - start + 1);
        view.chips.push(chip);
      }
      view.strip.replaceChildren(...view.chips);
      view.holdLength = holdLength;
    }
    view.activeChip?.classList.remove('is-current');
    view.activeChip = view.chips[drawing.index];
    view.activeChip.classList.add('is-current');
  }

  function renderView(view, holdLength, preset) {
    const drawing = drawingAt(current, holdLength, preset);
    if (view.ctx) {
      drawStage(view, holdLength, preset);
      if (onion.checked && drawing.start > first) {
        const previous = drawingAt(drawing.start - 1, holdLength, preset);
        drawPose(view, previous.progress, true);
      }
      drawPose(view, drawing.progress);
      if (scene.value === 'swing') {
        view.ctx.fillStyle = palette.ink;
        view.ctx.beginPath();
        view.ctx.arc(210, 36, 5, 0, 2 * Math.PI);
        view.ctx.fill();
      }
    }

    const position = positionFormat.format(drawing.progress) + ' through the move';
    const frames = drawing.start === drawing.end ? 'Frame ' + drawing.start : 'Frames ' + drawing.start + '–' + drawing.end;
    const exposure = 'Drawing ' + (drawing.index + 1) + ' of ' + (Math.floor(duration / holdLength) + 1) + ' · ' + frames;
    view.position.textContent = position;
    view.exposure.textContent = exposure;
    updateStrip(view, holdLength, drawing);
    return position + '. ' + exposure;
  }

  function render(prefix = '') {
    const preset = easingPresets[ease.value];
    const holdLength = Number(hold.value);
    const recipe = preset.name + ' on ' + holdNames[holdLength];
    const label = current + ' of ' + last;
    frame.value = current;
    frame.setAttribute('aria-valuetext', 'Frame ' + label);
    get('frame-label').textContent = label;
    get('practice-title').textContent = 'Your Try · ' + recipe;
    for (const button of steps) {
      const target = current + Number(button.dataset.drawingStep);
      button.setAttribute('aria-disabled', String(target < first || target > last));
    }
    const reference = renderView(views[0], 1, easingPresets.linear);
    const practice = renderView(views[1], holdLength, preset);
    if (prefix) status.textContent = prefix + ' Frame ' + current + '. Reference. ' + reference + '. Your Try, ' + recipe + '. ' + practice + '.';
  }

  function stop() {
    if (animation !== null) cancelAnimationFrame(animation);
    animation = null;
    play.textContent = 'Play from start';
  }

  function goTo(target) {
    stop();
    current = target;
    render('Compared.');
  }

  play.addEventListener('click', () => {
    if (animation !== null) {
      stop();
      render('Paused.');
      return;
    }

    let started;
    const previewFps = slow.checked ? fps / 2 : fps;
    play.textContent = 'Pause both';
    current = first;
    render('Playing.');
    function tick(time) {
      started ??= time;
      const next = Math.min(last, first + Math.floor((time - started) * previewFps / 1000));
      if (next === last) {
        current = last;
        stop();
        render('Finished.');
        return;
      }
      if (next !== current) {
        current = next;
        render();
      }
      animation = requestAnimationFrame(tick);
    }
    animation = requestAnimationFrame(tick);
  });

  frame.addEventListener('input', () => goTo(Number(frame.value)));
  for (const step of steps) {
    step.addEventListener('click', () => {
      if (step.getAttribute('aria-disabled') === 'true') return;
      goTo(current + Number(step.dataset.drawingStep));
    });
  }
  for (const button of document.querySelectorAll('[data-drawing-frame]')) {
    button.addEventListener('click', () => goTo(Number(button.dataset.drawingFrame)));
  }
  for (const control of [scene, ease, hold, onion, slow]) {
    control.addEventListener('change', () => {
      stop();
      get('scene-note').textContent = scenes[scene.value];
      render('Updated.');
    });
  }
  get('scene-note').textContent = scenes[scene.value];
  render();
  get('controls').hidden = false;
})();
