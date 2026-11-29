(() => {
  const byId = id => document.getElementById(id);
  const clock = byId('game-tick');
  const planChoice = byId('game-plan');
  const trigger = byId('trigger-game');
  const tickRate = 60;
  const lastTick = Number(clock.max);
  const contact = 12;
  const phases = [
    {id: 'windup', name: 'Windup', start: 0, count: 12},
    {id: 'press', name: 'Press', start: 12, count: 12},
    {id: 'recovery', name: 'Recovery', start: 24, count: 36}
  ];
  const ink = '#182338';
  let playback = null;

  function plan(label, holds) {
    const counts = phases.map(({count}, i) => Math.ceil(count / holds[i]));
    return {label, holds, counts, total: counts.reduce((sum, count) => sum + count, 0)};
  }

  const reference = plan('One new drawing per tick', [1, 1, 1]);
  const plans = {
    press: plan('Spend drawings on the press', [3, 1, 6]),
    sparse: plan('Sparse throughout', [6, 6, 6])
  };

  function exposureAt(tick, drawingPlan) {
    const sample = Math.min(tick, lastTick - 1);
    const phaseIndex = phases.findIndex(phase => sample < phase.start + phase.count);
    const phase = phases[phaseIndex];
    const hold = drawingPlan.holds[phaseIndex];
    const firstTick = phase.start + Math.floor((sample - phase.start) / hold) * hold;
    return {phase: phase.name, firstTick, hold};
  }

  function stroke(ctx, points, color, weight) {
    ctx.beginPath();
    ctx.moveTo(...points[0]);
    for (const point of points.slice(1)) ctx.lineTo(...point);
    ctx.strokeStyle = color;
    ctx.lineWidth = weight;
    ctx.stroke();
  }

  function box(ctx, x, y, w, h, fill) {
    ctx.fillStyle = fill;
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = ink;
    ctx.lineWidth = 4;
    ctx.strokeRect(x, y, w, h);
  }

  function oval(ctx, x, y, rx, ry, fill) {
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.strokeStyle = ink;
    ctx.lineWidth = 4;
    ctx.stroke();
  }

  function wristAt(tick) {
    if (tick < contact) {
      const retract = tick <= 5 ? tick / 5 : (contact - tick) / 7;
      const push = Math.max(0, (tick - 5) / 7);
      return [365 - 39 * retract + 82 * push, 210 - 29 * push];
    }
    if (tick < 24) {
      const release = (tick - contact) / 12;
      return [447 - 43 * release, 181 + 20 * release];
    }
    const recovery = (tick - 24) / 35;
    return [404 - 39 * recovery, 201 + 9 * recovery];
  }

  function drawScene(canvas, tick, exposureTick) {
    const ctx = canvas.getContext('2d');
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.fillStyle = '#e6eef2';
    ctx.fillRect(0, 0, 640, 360);
    ctx.fillStyle = '#d8ded5';
    ctx.fillRect(0, 286, 640, 74);
    for (let x = 36; x < 620; x += 44) stroke(ctx, [[x, 288], [x, 302]], '#a3abb0', 2);
    stroke(ctx, [[0, 286], [640, 286]], ink, 3);

    const on = tick >= contact;
    box(ctx, 464, 127, 101, 159, '#637b8e');
    box(ctx, 457, 156, 42, 49, on ? '#d9f77a' : '#f4f6fa');
    oval(ctx, 518, 148, 11, 11, on ? '#d9f77a' : '#c0cbd7');
    ctx.font = '700 20px system-ui, sans-serif';
    ctx.fillStyle = 'white';
    ctx.fillText(on ? 'ON' : 'OFF', 484, 248);
    if (tick >= contact && tick < contact + 6) {
      stroke(ctx, [[466, 146], [459, 134]], '#6537a8', 4);
      stroke(ctx, [[484, 145], [490, 133]], '#6537a8', 4);
    }

    box(ctx, 230, 217, 77, 69, '#987ac0');
    box(ctx, 220, 121, 89, 72, '#b8a0d8');
    box(ctx, 242, 140, 65, 28, '#f4f6fa');
    oval(ctx, 290, 154, 6, 6, ink);
    const wrist = wristAt(exposureTick);
    const arm = [[298, 221], [(298 + wrist[0]) / 2, wrist[1] + 22], wrist];
    stroke(ctx, arm, ink, 21);
    stroke(ctx, arm, '#aa98d4', 13);
    oval(ctx, wrist[0], wrist[1], 12, 10, '#d9f77a');
  }

  function render() {
    const tick = Number(clock.value);
    const practice = plans[planChoice.value];
    const state = tick === lastTick ? 'Ready again' : tick === contact ? 'Contact event' :
      tick < contact ? 'Input received · Windup' : tick < 24 ? 'Switch on · Press' : 'Switch on · Recovery';
    byId('game-tick-label').textContent = tick;
    clock.setAttribute('aria-valuetext', 'Tick ' + tick + ' · ' + (tick / tickRate * 1000).toFixed(0) + ' milliseconds');
    byId('game-plan-label').textContent = practice.label;
    byId('game-feedback').textContent = 'Both take one second. Switch on at tick 12 (200 ms). Your Try uses ' +
      practice.total + ' drawings.';
    phases.forEach((phase, index) => { byId('budget-' + phase.id).textContent = practice.counts[index]; });
    byId('budget-total').textContent = practice.total + ' drawings';

    for (const [name, drawingPlan] of [['reference', reference], ['practice', practice]]) {
      const exposure = exposureAt(tick, drawingPlan);
      drawScene(byId(name + '-game'), tick, exposure.firstTick);
      byId(name + '-game-caption').textContent = state + ' · Drawing from tick ' + exposure.firstTick +
        ' · Hold: ' + exposure.hold + (exposure.hold === 1 ? ' tick.' : ' ticks.');
    }
  }

  function stop() {
    if (playback !== null) cancelAnimationFrame(playback);
    playback = null;
    trigger.textContent = 'Trigger action';
  }

  function jump(tick) {
    stop();
    clock.value = tick;
    render();
  }

  clock.addEventListener('input', () => jump(Number(clock.value)));
  planChoice.addEventListener('change', () => { stop(); render(); });
  byId('game-contact').addEventListener('click', () => jump(contact));
  byId('game-reset').addEventListener('click', () => {
    planChoice.value = 'press';
    jump(0);
  });
  trigger.addEventListener('click', () => {
    if (playback !== null) {
      stop();
      return;
    }
    jump(0);
    trigger.textContent = 'Pause';
    const start = performance.now();

    function tick(now) {
      const current = Math.min(lastTick, Math.floor((now - start) * tickRate / 1000));
      if (current !== Number(clock.value)) {
        clock.value = current;
        render();
      }
      if (current >= lastTick) stop();
      else playback = requestAnimationFrame(tick);
    }
    playback = requestAnimationFrame(tick);
  });

  const tiers = [...document.querySelectorAll('[data-tier]')];
  for (const button of tiers) {
    button.addEventListener('click', () => {
      stop();
      for (const candidate of tiers) {
        candidate.setAttribute('aria-pressed', String(candidate === button));
        byId(candidate.dataset.tier).hidden = candidate !== button;
      }
      byId('game-plan-control').hidden = button.dataset.tier !== 'explore';
    });
  }
  render();
})();
