// Weight and Foot Contact · one step, 25 frames at 24 fps.
// Students drag the lime (planted) shoe on four key frames until it stops sliding.
// Uses demo-kit.js (stage, timeline, toggles, Check it) and rig-2d.js (the character).
(() => {
  const {sharpCanvas, timeline, toggles, check, keyAction, keyed, lerp, smooth} = window.RoughPassDemo;
  const {drawFigure, INK} = window.RoughPassRig;
  const byId = id => document.getElementById(id);

  const W = 640;
  const H = 360;
  const GROUND = 300;
  const MARK = 294; // heel x at first contact
  const FRAMES = 25;
  const FOOT = 28; // heel to toe
  const poses = [
    {frame: 1, label: 'Contact'},
    {frame: 5, label: 'Down'},
    {frame: 13, label: 'Passing'},
    {frame: 19, label: 'Up'},
  ];
  const keyFrames = poses.map(pose => pose.frame);
  const sliding = [MARK, MARK + 10, MARK + 26, MARK + 40]; // starting Your Try: the foot skates with the body
  const reference = keyFrames.map(() => MARK);
  let keys = [...sliding];
  const show = {trail: false, onion: false, ghost: false};
  let hover = false;
  let clock = null;
  let dragging = false;

  // ---- Pose model ---------------------------------------------------------
  const hipX = frame => 250 + (frame - 1) * 4.6;
  const hipY = frame => keyed([[1, 186], [5, 195], [13, 182], [19, 176], [25, 186]], frame);
  const footAt = (heel, angle) => ({heel, toe: [heel[0] + FOOT * Math.cos(angle), heel[1] + FOOT * Math.sin(angle)]});
  const footFromToe = (toe, angle) => ({heel: [toe[0] - FOOT * Math.cos(angle), toe[1] - FOOT * Math.sin(angle)], toe});

  // Heel x while the foot carries weight, linear between the four keys, held after Up.
  function plantedHeel(frame, values) {
    const at = Math.min(frame, 19);
    for (let index = 1; index < keyFrames.length; index++) {
      if (at <= keyFrames[index]) {
        const t = (at - keyFrames[index - 1]) / (keyFrames[index] - keyFrames[index - 1]);
        return lerp(values[index - 1], values[index], t);
      }
    }
    return values[values.length - 1];
  }

  // Near (lime) foot: heel strike 1–3, flat to 15, rolls on the toe to 21, then lifts.
  function nearFoot(frame, values) {
    const heelX = plantedHeel(frame, values);
    if (frame <= 15) return footAt([heelX, GROUND], keyed([[1, -.25], [3, 0]], frame));
    const toeX = plantedHeel(15, values) + FOOT + (heelX - plantedHeel(15, values));
    if (frame <= 21) return footFromToe([toeX, GROUND], keyed([[15, 0], [21, .75]], frame));
    const t = (frame - 21) / 4;
    return footFromToe([toeX + 23 * smooth(t), GROUND - 8 * Math.sin(t * Math.PI / 2)], lerp(.75, .5, t));
  }

  // Far foot: pushes off on its toe, swings through, and lands at frame 25.
  function farFoot(frame) {
    if (frame <= 3) return footFromToe([212, GROUND], keyed([[1, .75], [3, .9]], frame));
    const t = (frame - 3) / 22;
    const start = footFromToe([212, GROUND], .9).heel;
    const heel = [lerp(start[0], 404, smooth(t)), lerp(start[1], GROUND, t) - 16 * Math.sin(Math.PI * t)];
    return footAt(heel, keyed([[3, .9], [9, .1], [17, -.05], [25, -.25]], frame));
  }

  function pose(frame, values) {
    const swing = .45 * Math.cos(Math.PI * (frame - 1) / (FRAMES - 1));
    return {
      hip: [hipX(frame), hipY(frame)],
      lean: .08,
      feet: {near: nearFoot(frame, values), far: farFoot(frame)},
      arms: {near: -swing, far: swing},
    };
  }

  const drift = values => Math.round(Math.max(...values) - Math.min(...values));

  // ---- Drawing ------------------------------------------------------------
  function drawSet(ctx) {
    const sky = ctx.createLinearGradient(0, 0, 0, GROUND);
    sky.addColorStop(0, '#fbfbf9');
    sky.addColorStop(1, '#f1f1ed');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, GROUND);
    ctx.fillStyle = '#e4e4df';
    ctx.fillRect(0, GROUND, W, H - GROUND);
    // Floorboard ticks every 20 px make any slide easy to measure by eye.
    ctx.strokeStyle = '#b9b9b2';
    ctx.lineWidth = 1.5;
    for (let x = 14; x < W; x += 20) {
      ctx.beginPath();
      ctx.moveTo(x, GROUND + 4);
      ctx.lineTo(x - 10, H);
      ctx.stroke();
    }
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, GROUND);
    ctx.lineTo(W, GROUND);
    ctx.stroke();
  }

  function drawMark(ctx, view) {
    ctx.fillStyle = '#6537a8';
    ctx.beginPath();
    ctx.moveTo(MARK, GROUND + 6);
    ctx.lineTo(MARK - 8, GROUND + 20);
    ctx.lineTo(MARK + 8, GROUND + 20);
    ctx.closePath();
    ctx.fill();
    ctx.font = '700 13px system-ui, sans-serif';
    ctx.textAlign = 'center';
    if (view.y + view.h > GROUND + 36) ctx.fillText('Floor mark', MARK, GROUND + 33);
  }

  function drawSlide(ctx) {
    const amount = drift(keys);
    if (amount <= 2) return;
    const left = Math.min(...keys);
    ctx.fillStyle = 'rgba(214, 96, 28, .28)';
    ctx.fillRect(left, GROUND - 3, amount + FOOT, 8);
    ctx.fillStyle = '#9a3d0c';
    ctx.font = '700 13px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`Slide ${amount} px`, left + amount + FOOT + 6, GROUND - 8);
  }

  function drawTrail(ctx) {
    const lines = [
      {pick: frame => pose(frame, keys).hip, color: '#6537a8'},
      {pick: frame => pose(frame, keys).feet.near.heel, color: '#1d6b2f'},
    ];
    for (const {pick, color} of lines) {
      const points = Array.from({length: FRAMES}, (_, index) => pick(index + 1));
      ctx.strokeStyle = color;
      ctx.globalAlpha = .45;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      points.forEach((point, index) => (index ? ctx.lineTo(...point) : ctx.moveTo(...point)));
      ctx.stroke();
      ctx.globalAlpha = 1;
      ctx.fillStyle = color;
      for (const point of points) {
        ctx.beginPath();
        ctx.arc(point[0], point[1], 2.6, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  function drawKeyBadge(ctx, frame, view) {
    const onKey = keyFrames.includes(frame);
    const compact = view.w < W;
    const label = onKey ? poses.find(item => item.frame === frame).label : '';
    const text = compact
      ? (onKey ? `◆ ${label} key` : 'Between keys')
      : (onKey ? `◆ Key · ${label} · drag the lime shoe` : 'Between keys · the shoe follows the ◆ keys');
    ctx.font = '700 14px system-ui, sans-serif';
    const width = ctx.measureText(text).width + 20;
    ctx.fillStyle = onKey ? '#d9f77a' : 'rgba(255,255,255,.85)';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(view.x + 12, view.y + 12, width, 28, 14);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = INK;
    ctx.textAlign = 'left';
    ctx.fillText(text, view.x + 22, view.y + 31);
  }

  function drawGrab(ctx, frame) {
    if (!keyFrames.includes(frame) || !(hover || dragging || document.activeElement === canvas)) return;
    const {heel} = pose(frame, keys).feet.near;
    ctx.setLineDash([5, 5]);
    ctx.strokeStyle = '#6537a8';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(heel[0] + 14, heel[1] - 6, 30, 18, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  function draw(ctx, view) {
    const frame = clock ? clock.frame : 13;
    drawSet(ctx);
    drawMark(ctx, view);
    drawSlide(ctx);
    if (show.trail) drawTrail(ctx);
    if (show.ghost) drawFigure(ctx, pose(frame, reference), {ghost: '#00665f', alpha: .7});
    if (show.onion) {
      for (const [offset, color, alpha] of [[-2, '#00665f', .25], [-1, '#00665f', .45], [2, '#6537a8', .25], [1, '#6537a8', .45]]) {
        const at = frame + offset;
        if (at >= 1 && at <= FRAMES) drawFigure(ctx, pose(at, keys), {ghost: color, alpha});
      }
    }
    drawFigure(ctx, pose(frame, keys), {accent: {nearShoe: '#d9f77a'}});
    drawGrab(ctx, frame);
    drawKeyBadge(ctx, frame, view);
  }

  // ---- Wiring ---------------------------------------------------------------
  const root = byId('step-demo');
  const canvas = byId('step-canvas');
  const describe = byId('step-describe');
  // On phones, zoom to the region the step travels through.
  const stage = sharpCanvas(canvas, W, H, draw, {narrow: {below: 520, view: [68, 52, 480]}});
  const result = check(byId('step-check'));

  function phase(frame) {
    if (frame <= 2) return 'Contact. The heel strikes the floor.';
    if (frame <= 8) return 'Down. Weight loads onto the lime leg and the hip drops.';
    if (frame <= 14) return 'Passing. The hip travels over the planted foot while the other leg swings through.';
    if (frame <= 20) return 'Up. The body rises, the heel peels off, and the foot rolls onto the toe.';
    return 'Lift. The toe pushes off and the other foot reaches its contact.';
  }

  function nearestKey(frame) {
    return keyFrames.reduce((best, key) => (Math.abs(key - frame) < Math.abs(best - frame) ? key : best), keyFrames[0]);
  }

  function update() {
    const frame = clock.frame;
    const heel = Math.round(pose(frame, keys).feet.near.heel[0] - MARK);
    const where = frame > 15 ? 'The foot is rolling or lifting.' : heel === 0 ? 'The heel is on the floor mark.' : `The heel is ${Math.abs(heel)} px ${heel > 0 ? 'past' : 'behind'} the floor mark.`;
    describe.textContent = `${phase(frame)} ${where}`;
    const keyIndex = keyFrames.indexOf(nearestKey(frame));
    const offset = Math.round(keys[keyIndex] - MARK);
    canvas.setAttribute('aria-valuenow', String(Math.round(keys[keyIndex])));
    canvas.setAttribute('aria-valuetext', `${poses[keyIndex].label} key, frame ${keyFrames[keyIndex]}: heel ${offset === 0 ? 'on the floor mark' : `${Math.abs(offset)} px ${offset > 0 ? 'past' : 'behind'} the mark`}`);
    const amount = drift(keys);
    if (amount <= 2) {
      result.set(true, `The foot stays planted from Contact to Up (drift ${amount} px). The hip now travels over a foot that can push off.`);
    } else {
      const off = keyFrames.filter((_, index) => Math.abs(keys[index] - MARK) > 2).map(key => `${poses[keyFrames.indexOf(key)].label} (${key})`);
      result.set(false, `The foot slides ${amount} px while it carries the weight. Drag it back to the floor mark on ${off.join(', ')}.`);
    }
    stage.redraw();
  }

  clock = timeline(byId('step-timeline'), {frames: FRAMES, fps: 24, start: 13, poses, keys: keyFrames, loop: false, onChange: () => clock && update()});
  keyAction(root, clock);

  const switches = toggles(byId('step-toggles'), [
    {name: 'onion', label: 'Onion skin', hint: 'Two frames before (teal) and after (violet)'},
    {name: 'trail', label: 'Motion trail', hint: 'Hip and heel position on every frame'},
    {name: 'ghost', label: 'Reference ghost', hint: 'A planted step drawn as an outline'},
  ], (name, on) => {
    show[name] = on;
    stage.redraw();
  });
  void switches;

  // Drag the lime shoe. Off a key frame, the first touch jumps to the nearest key.
  function nearShoe(point) {
    const {heel} = pose(clock.frame, keys).feet.near;
    return Math.hypot(point[0] - (heel[0] + 14), (point[1] - (heel[1] - 6)) * 1.6) < 40;
  }
  function setKey(frame, x) {
    keys[keyFrames.indexOf(frame)] = Math.round(Math.max(240, Math.min(360, x)));
    update();
  }
  let grabOffset = 0;
  canvas.addEventListener('pointermove', event => {
    const point = stage.toLocal(event);
    if (dragging) {
      setKey(clock.frame, point[0] - grabOffset);
      return;
    }
    const over = nearShoe(point);
    if (over !== hover) {
      hover = over;
      canvas.classList.toggle('is-grabbable', over);
      stage.redraw();
    }
  });
  canvas.addEventListener('pointerleave', () => {
    hover = false;
    canvas.classList.remove('is-grabbable');
    stage.redraw();
  });
  canvas.addEventListener('pointerdown', event => {
    if (event.button !== 0) return;
    const point = stage.toLocal(event);
    if (!keyFrames.includes(clock.frame)) {
      if (!nearShoe(point)) return;
      clock.set(nearestKey(clock.frame));
    } else if (!nearShoe(point)) return;
    clock.stop();
    dragging = true;
    grabOffset = point[0] - pose(clock.frame, keys).feet.near.heel[0];
    canvas.setPointerCapture(event.pointerId);
    canvas.classList.add('is-dragging');
    event.preventDefault();
  });
  const endDrag = () => {
    dragging = false;
    canvas.classList.remove('is-dragging');
    stage.redraw();
  };
  canvas.addEventListener('pointerup', endDrag);
  canvas.addEventListener('pointercancel', endDrag);

  // Keyboard: arrows nudge the shoe on the nearest key (Shift for 5 px).
  canvas.addEventListener('keydown', event => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    if (!keyFrames.includes(clock.frame)) {
      clock.set(nearestKey(clock.frame));
      return;
    }
    const step = (event.shiftKey ? 5 : 1) * (event.key === 'ArrowLeft' ? -1 : 1);
    setKey(clock.frame, keys[keyFrames.indexOf(clock.frame)] + step);
  });
  canvas.addEventListener('focus', () => stage.redraw());
  canvas.addEventListener('blur', () => stage.redraw());

  byId('reset-step').addEventListener('click', () => {
    keys = [...sliding];
    clock.set(13);
  });
  byId('ice-step').addEventListener('click', () => {
    keys = [MARK, MARK + 14, MARK + 40, MARK + 60];
    clock.set(1);
  });

  // Tier buttons (shared pattern on lesson pages).
  const tiers = [...document.querySelectorAll('[data-tier]')];
  for (const button of tiers) {
    button.addEventListener('click', () => {
      clock.stop();
      for (const candidate of tiers) {
        candidate.setAttribute('aria-pressed', String(candidate === button));
        byId(candidate.dataset.tier).hidden = candidate !== button;
      }
    });
  }
  update();
})();
