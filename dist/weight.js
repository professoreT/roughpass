(() => {
  const byId = id => document.getElementById(id);
  const timeline = byId('step-frame');
  const slideControl = byId('foot-slide');
  const play = byId('play-step');
  const passing = 13;
  const lift = 20;
  const last = Number(timeline.max);
  const fps = 24;
  const ground = 309;
  const ankleHeight = 298;
  const mark = 310;
  const ink = '#182338';
  let playback = null;

  function stepPose(frame, slide) {
    const progress = (frame - 1) / (last - 1);
    const stanceProgress = Math.min(1, (frame - 1) / (lift - 2));
    const offGround = Math.max(0, (frame - lift + 1) / (last - lift + 1));
    return {
      hip: [222 + 176 * progress, 222 + 6 * Math.cos(2 * Math.PI * progress)],
      tracked: [mark + slide * stanceProgress + 56 * offGround, ankleHeight - 40 * offGround],
      other: [160 + 245 * stanceProgress, ankleHeight - 48 * Math.sin(Math.PI * stanceProgress)],
      offGround
    };
  }

  function stroke(ctx, points, color, weight) {
    ctx.beginPath();
    ctx.moveTo(...points[0]);
    for (const point of points.slice(1)) ctx.lineTo(...point);
    ctx.strokeStyle = color;
    ctx.lineWidth = weight;
    ctx.stroke();
  }

  function ellipse(ctx, x, y, rx, ry, fill, weight = 4) {
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.strokeStyle = ink;
    ctx.lineWidth = weight;
    ctx.stroke();
  }

  function kneeFor(hip, ankle) {
    const dx = ankle[0] - hip[0];
    const dy = ankle[1] - hip[1];
    const distance = Math.hypot(dx, dy);
    const bend = Math.sqrt(Math.max(0, 74 ** 2 - (distance / 2) ** 2));
    return [(hip[0] + ankle[0]) / 2 + dy / distance * bend,
      (hip[1] + ankle[1]) / 2 - dx / distance * bend];
  }

  function drawLeg(ctx, hip, ankle, tracked) {
    stroke(ctx, [hip, kneeFor(hip, ankle), ankle], tracked ? ink : '#4d5b70', tracked ? 16 : 13);
    ellipse(ctx, ankle[0] + 9, ankle[1] + 4, 21, 6, tracked ? '#d9f77a' : '#aebcce', 2);
    if (tracked) stroke(ctx, [[ankle[0] + 4, ankle[1] + 1], [ankle[0] + 17, ankle[1] + 1]], ink, 2);
  }

  function drawStep(canvas, frame, slide) {
    const ctx = canvas.getContext('2d');
    const {hip, tracked, other} = stepPose(frame, slide);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.fillStyle = '#e7edf2';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = '#d5ddd5';
    ctx.fillRect(0, ground, canvas.width, canvas.height - ground);
    stroke(ctx, [[0, ground], [canvas.width, ground]], ink, 3);
    for (let x = 30; x < canvas.width; x += 28) {
      stroke(ctx, [[x, ground], [x, ground + 7]], '#4d5b70', 2);
    }
    stroke(ctx, [[mark - 7, ground + 23], [mark, ground + 12], [mark + 7, ground + 23]], '#6537a8', 4);
    drawLeg(ctx, hip, other, false);
    drawLeg(ctx, hip, tracked, true);
    ellipse(ctx, hip[0] + 4, hip[1] - 39, 27, 44, '#aa98d4');
    ellipse(ctx, hip[0] + 14, hip[1] - 102, 29, 33, '#edc7ad');
    ellipse(ctx, hip[0] + 29, hip[1] - 105, 4, 4, ink, 2);
    ctx.setLineDash([5, 7]);
    stroke(ctx, [[hip[0], hip[1] + 7], [hip[0], ground - 3]], '#6537a8', 3);
    ctx.setLineDash([]);
    ellipse(ctx, hip[0], hip[1], 5, 5, 'white', 2);
  }

  function contactText(frame, slide) {
    const {tracked, offGround} = stepPose(frame, slide);
    if (offGround) return 'The tracked foot has lifted. The other foot is on the floor.';
    if (frame === 1) return 'The tracked foot lands on the floor mark.';
    if (!slide) return 'The tracked foot stays on the mark as the hip moves.';
    return 'The tracked foot is on the floor, ' + Math.round(tracked[0] - mark) + ' px past the mark.';
  }

  function render() {
    const frame = Number(timeline.value);
    byId('step-frame-label').textContent = frame;
    byId('foot-slide-label').textContent = slideControl.value;
    for (const [name, slide] of [['reference', 0], ['practice', Number(slideControl.value)]]) {
      drawStep(byId(name + '-step'), frame, slide);
      byId(name + '-contact').textContent = contactText(frame, slide);
    }
  }

  function stop() {
    if (playback !== null) cancelAnimationFrame(playback);
    playback = null;
    play.textContent = 'Play both';
  }

  function jump(frame) {
    stop();
    timeline.value = frame;
    render();
  }

  timeline.addEventListener('input', () => jump(Number(timeline.value)));
  slideControl.addEventListener('input', () => jump(Number(timeline.value) === 1 || Number(timeline.value) >= lift
    ? passing : Number(timeline.value)));
  for (const [id, frame] of [['step-contact', 1], ['step-passing', passing], ['step-lift', lift]]) {
    byId(id).addEventListener('click', () => jump(frame));
  }
  byId('reset-step').addEventListener('click', () => {
    slideControl.value = slideControl.defaultValue;
    jump(passing);
  });
  play.addEventListener('click', () => {
    if (playback !== null) {
      stop();
      return;
    }
    timeline.value = 1;
    render();
    const start = performance.now();
    play.textContent = 'Pause';
    function tick(now) {
      const elapsed = now - start;
      const frame = Math.min(last, Math.floor(elapsed * fps / 1000) + 1);
      if (frame !== Number(timeline.value)) {
        timeline.value = frame;
        render();
      }
      if (elapsed >= last * 1000 / fps) stop();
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
      byId('step-adjustment').hidden = button.dataset.tier !== 'explore';
    });
  }
  render();
})();
