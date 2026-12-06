// Same Keys, Different Breakdown · 2D Animation week 2.
// The start pose (hand at rest) and the end pose (hand on the mug) never change.
// Students drag the breakdown hand so the reach arcs over the counter edge, and drag the
// breakdown in time to see how favoring the start or the end changes the spacing.
(() => {
  const {sharpCanvas, timeline, toggles, check, keyAction, arcFit, bow, spacing, spacingBars} = window.RoughPassDemo;
  const {drawFigure, shoulderOf, INK} = window.RoughPassRig;
  const byId = id => document.getElementById(id);

  const W = 640;
  const H = 360;
  const FRAMES = 25;
  // World to screen: a medium shot, head to knees.
  const S = 1.6;
  const OX = -112;
  const OY = -68;
  const toWorld = ([x, y]) => [(x - OX) / S, (y - OY) / S];

  const GROUND = 320;
  const HIP = [205, 198];
  const COUNTER = {left: 255, top: 186, right: 470};
  const HAND = 6.5;
  const MUG_HANDLE = [279, 173];
  const feet = {
    near: {heel: [208, GROUND], toe: [236, GROUND]},
    far: {heel: [184, GROUND], toe: [212, GROUND]},
  };
  const restPose = {hip: HIP, lean: .05, feet, arms: {near: 0, far: .05}};
  const SHOULDER = shoulderOf(restPose);
  const REST = [SHOULDER[0] + 8, SHOULDER[1] + 74];
  const REACH = 74;

  const reference = {b: 13, B: [236, 160]};
  const starting = () => ({b: 13, B: [(REST[0] + MUG_HANDLE[0]) / 2, (REST[1] + MUG_HANDLE[1]) / 2]});
  let mine = starting();
  const lanes = {b: [mine.b]};
  const show = {arc: true, onion: false, ghost: false};
  let hover = false;
  let dragging = false;

  // ---- Motion model -------------------------------------------------------------
  // The path is the curve through rest, breakdown and mug. The breakdown sits halfway
  // along it. Slow out of rest to the breakdown, slow in from the breakdown to the mug.
  function pathAt(u, B) {
    const C = [2 * B[0] - (REST[0] + MUG_HANDLE[0]) / 2, 2 * B[1] - (REST[1] + MUG_HANDLE[1]) / 2];
    const a = (1 - u) ** 2;
    const b = 2 * u * (1 - u);
    const c = u * u;
    return [a * REST[0] + b * C[0] + c * MUG_HANDLE[0], a * REST[1] + b * C[1] + c * MUG_HANDLE[1]];
  }
  function progress(frame, b) {
    if (frame <= b) {
      const t = (frame - 1) / (b - 1);
      return .5 * t * t;
    }
    const t = (frame - b) / (FRAMES - b);
    return .5 + .5 * (1 - (1 - t) ** 2);
  }
  const handAt = (frame, set) => pathAt(progress(frame, set.b), set.B);
  const framesOf = set => Array.from({length: FRAMES}, (_, index) => handAt(index + 1, set));

  function poseAt(frame, set) {
    const u = progress(frame, set.b);
    return {hip: HIP, lean: .05 + .2 * u, feet, arms: {near: {hand: handAt(frame, set)}, far: .05 - .1 * u}};
  }

  // First frame whose drawn path enters the counter (the hand is a circle, so pad by its size).
  function collision(set) {
    for (let step = 0; step <= 200; step++) {
      const u = step / 200;
      const [x, y] = pathAt(u, set.B);
      if (x >= COUNTER.left - HAND && x <= COUNTER.right && y >= COUNTER.top - HAND) {
        for (let frame = 1; frame <= FRAMES; frame++) if (progress(frame, set.b) >= u) return frame;
        return FRAMES;
      }
    }
    return 0;
  }

  // ---- Drawing ------------------------------------------------------------------
  function drawSet(ctx) {
    ctx.fillStyle = '#fbfbf9';
    ctx.fillRect(0, 0, 600, 400);
    // Counter: side view, with a front panel line, and the mug with its handle.
    ctx.fillStyle = '#fff';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.rect(COUNTER.left, COUNTER.top, COUNTER.right - COUNTER.left, 200);
    ctx.fill();
    ctx.stroke();
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(COUNTER.left, COUNTER.top + 9);
    ctx.lineTo(COUNTER.right, COUNTER.top + 9);
    ctx.stroke();
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.rect(285, 160, 22, 26);
    ctx.fillStyle = '#fff';
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(285, 173, 6.5, Math.PI * .5, Math.PI * 1.5);
    ctx.stroke();
  }

  function drawArc(ctx, points, frame) {
    ctx.fillStyle = '#6537a8';
    points.forEach(([x, y], index) => {
      ctx.globalAlpha = index + 1 === frame ? 1 : .55;
      ctx.beginPath();
      ctx.arc(x, y, 1.9, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.globalAlpha = 1;
    const fit = arcFit(points);
    if (!fit) return;
    // Draw the fitted circle only over the stretch the hand travels.
    const angles = points.map(([x, y]) => Math.atan2(y - fit.cy, x - fit.cx));
    let [from, to] = [angles[0], angles[angles.length - 1]];
    const mid = angles[Math.floor(angles.length / 2)];
    const inside = (a, b, c) => { const span = (b - a + Math.PI * 4) % (Math.PI * 2); return ((c - a + Math.PI * 4) % (Math.PI * 2)) <= span; };
    const anticlockwise = !inside(from, to, mid);
    ctx.setLineDash([3, 3]);
    ctx.strokeStyle = '#6537a8';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(fit.cx, fit.cy, fit.r, from, to, anticlockwise);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  function draw(ctx, view) {
    const frame = clock ? clock.frame : 13;
    const set = {b: lanes.b[0], B: mine.B};
    ctx.save();
    ctx.translate(OX, OY);
    ctx.scale(S, S);
    drawSet(ctx);
    // The straight path, for comparison.
    ctx.setLineDash([2, 4]);
    ctx.strokeStyle = '#9a9a94';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(...REST);
    ctx.lineTo(...MUG_HANDLE);
    ctx.stroke();
    ctx.setLineDash([]);
    const hit = collision(set);
    if (hit) {
      ctx.fillStyle = 'rgba(214, 96, 28, .35)';
      ctx.fillRect(COUNTER.left - 3, COUNTER.top - 3, 16, 10);
    }
    if (show.ghost) drawFigure(ctx, poseAt(frame, reference), {ghost: '#00665f', alpha: .7});
    if (show.onion) {
      for (const [offset, color, alpha] of [[-2, '#00665f', .25], [-1, '#00665f', .45], [2, '#6537a8', .25], [1, '#6537a8', .45]]) {
        const at = frame + offset;
        if (at >= 1 && at <= FRAMES) drawFigure(ctx, poseAt(at, set), {ghost: color, alpha});
      }
    }
    drawFigure(ctx, poseAt(frame, set));
    // Arc tracer on top of the figure so every frame's dot stays visible.
    if (show.arc) drawArc(ctx, framesOf(set), frame);
    // The hand being measured carries the only accent color.
    const hand = handAt(frame, set);
    ctx.beginPath();
    ctx.arc(hand[0], hand[1], HAND, 0, Math.PI * 2);
    ctx.fillStyle = '#d9f77a';
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.stroke();
    if (frame === set.b && (hover || dragging || document.activeElement === canvas)) {
      ctx.setLineDash([3, 3]);
      ctx.strokeStyle = '#6537a8';
      ctx.beginPath();
      ctx.arc(hand[0], hand[1], 13, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    ctx.restore();

    // Badge in screen space.
    const onKey = frame === set.b;
    const compact = view.w < W;
    const text = frame === 1 ? 'Key · Start' : frame === FRAMES ? (compact ? 'Key · Contact' : 'Key · Contact with the mug')
      : onKey ? (compact ? '◆ Breakdown' : '◆ Breakdown · drag the lime hand') : 'In-between';
    ctx.font = '700 14px system-ui, sans-serif';
    const width = ctx.measureText(text).width + 20;
    ctx.fillStyle = onKey ? '#d9f77a' : 'rgba(255,255,255,.9)';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(view.x + 10, view.y + 10, width, 28, 14);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = INK;
    ctx.textAlign = 'left';
    ctx.fillText(text, view.x + 20, view.y + 29);
  }

  // ---- Wiring -------------------------------------------------------------------
  let clock = null;
  const root = byId('reach-demo');
  const canvas = byId('reach-canvas');
  const describe = byId('reach-describe');
  // On phones, zoom to the figure, the counter and the mug.
  const stage = sharpCanvas(canvas, W, H, draw, {narrow: {below: 520, view: [130, 52, 460]}});
  const result = check(byId('reach-check'));
  const bars = spacingBars(byId('reach-spacing'), {label: 'Hand spacing, frame to frame'});

  function update() {
    const frame = clock.frame;
    const set = {b: lanes.b[0], B: mine.B};
    const points = framesOf(set);
    const lift = Math.round(bow(REST, set.B, MUG_HANDLE));
    const space = spacing(points);
    bars.update(space.gaps, frame, space.pops);
    describe.textContent = `Frame ${frame} of ${FRAMES}. ${frame === set.b ? 'Breakdown frame. ' : ''}`
      + `The breakdown hand is ${Math.abs(lift)} px ${lift >= 0 ? 'above' : 'below'} the straight path, on frame ${set.b}. Spacing: ${space.profile}.`;
    canvas.setAttribute('aria-valuenow', String(lift));
    canvas.setAttribute('aria-valuetext', `Breakdown hand ${Math.abs(lift)} px ${lift >= 0 ? 'above' : 'below'} the straight path`);
    const hit = collision(set);
    if (hit) {
      result.set(false, `The hand passes through the counter edge around frame ${hit}. Lift the breakdown hand so the path arcs over the edge.`);
    } else if (space.hitches.length) {
      const {index, from, to, kind} = space.hitches[0];
      const what = kind === 'jump' ? 'suddenly speeds up' : 'suddenly slows down';
      result.set(false, `The hand clears the counter, but it ${what} between frames ${index + 1} and ${index + 2} (${Math.round(to)} px after ${Math.round(from)} px). The breakdown favors one end too hard: drag the Breakdown key back toward frame 13.`);
    } else {
      result.set(true, `The hand arcs ${lift} px over the straight path and clears the counter edge. Spacing: ${space.profile}.`);
    }
    stage.redraw();
  }

  clock = timeline(byId('reach-timeline'), {
    frames: FRAMES, fps: 24, start: 13, loop: false,
    poses: [{frame: 1, label: 'Start'}, {frame: FRAMES, label: 'Contact'}],
    keys: [1, FRAMES],
    onChange: () => clock && update(),
  });
  const lane = clock.addLane({label: 'Breakdown', values: lanes.b, min: 4, max: 22, name: () => 'Breakdown', onChange: () => update()});
  keyAction(root, clock);
  toggles(byId('reach-toggles'), [
    {name: 'arc', label: 'Arc tracer', checked: true, hint: 'Hand on every frame, plus the arc that fits it'},
    {name: 'onion', label: 'Onion skin'},
    {name: 'ghost', label: 'Reference ghost'},
  ], (name, on) => {
    show[name] = on;
    stage.redraw();
  });

  // Drag the breakdown hand, kept within arm's reach.
  function setBreakdown([x, y]) {
    const dx = x - SHOULDER[0];
    const dy = y - SHOULDER[1];
    const distance = Math.hypot(dx, dy);
    const scale = distance > REACH ? REACH / distance : 1;
    mine.B = [Math.round(SHOULDER[0] + dx * scale), Math.round(SHOULDER[1] + dy * scale)];
    update();
  }
  const nearHand = point => {
    const hand = handAt(clock.frame, {b: lanes.b[0], B: mine.B});
    return Math.hypot(point[0] - hand[0], point[1] - hand[1]) < 18;
  };
  canvas.addEventListener('pointermove', event => {
    const point = toWorld(stage.toLocal(event));
    if (dragging) return setBreakdown(point);
    const over = nearHand(point);
    if (over !== hover) {
      hover = over;
      canvas.classList.toggle('is-grabbable', over);
      stage.redraw();
    }
  });
  canvas.addEventListener('pointerdown', event => {
    if (event.button !== 0) return;
    const point = toWorld(stage.toLocal(event));
    if (clock.frame !== lanes.b[0]) {
      if (!nearHand(point)) return;
      clock.set(lanes.b[0]);
    } else if (!nearHand(point)) return;
    dragging = true;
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
  canvas.addEventListener('keydown', event => {
    const move = {ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1]}[event.key];
    if (!move) return;
    event.preventDefault();
    if (clock.frame !== lanes.b[0]) return clock.set(lanes.b[0]);
    const step = event.shiftKey ? 5 : 1;
    setBreakdown([mine.B[0] + move[0] * step, mine.B[1] + move[1] * step]);
  });
  canvas.addEventListener('focus', () => stage.redraw());
  canvas.addEventListener('blur', () => stage.redraw());

  byId('reach-reset').addEventListener('click', () => {
    mine = starting();
    lane.set([13]);
    clock.set(13);
  });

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
