// Sound as a Ruler · 2D Animation week 1.
// A ball bounces across 4 seconds (96 frames at 24 fps). Students drag its five floor
// contacts onto the five hits in the track. Check it passes when every contact lands on
// its hit or up to two frames before it, which reads as in sync.
(() => {
  const {sharpCanvas, sound, timeline, toggles, check, keyAction} = window.RoughPassDemo;
  const byId = id => document.getElementById(id);

  const W = 640;
  const H = 360;
  const GROUND = 318;
  const RADIUS = 18;
  const FPS = 24;
  const FRAMES = 96;
  const INK = '#141414';
  const hits = [13, 31, 43, 55, 79]; // 0.50, 1.25, 1.75, 2.25, 3.25 s
  const starting = [10, 34, 41, 60, 74];
  let contacts = [...starting];
  const show = {trail: false, hits: true};
  const G = 1.45; // px per frame², the same gravity for every arc

  // ---- Motion model -----------------------------------------------------------
  // The ball falls from rest at frame 1, bounces at each contact, then rises after the last.
  const xAt = frame => 60 + (frame - 1) * (520 / (FRAMES - 1));
  function heightAt(frame) {
    const first = contacts[0];
    if (frame <= first) {
      // Dropped from the hand: always starts at the same height, then falls with gravity-like spacing.
      const t = (frame - 1) / Math.max(1, first - 1);
      return 215 * (1 - t * t);
    }
    for (let index = 1; index < contacts.length; index++) {
      const [a, b] = [contacts[index - 1], contacts[index]];
      if (frame <= b) return arc(frame - a, b - a);
    }
    const last = contacts[contacts.length - 1];
    return arc(frame - last, 24);
  }
  function arc(t, gap) {
    const half = gap / 2;
    const peak = Math.min(215, G * half ** 2);
    const scale = peak / (G * half ** 2 || 1); // only differs when capped
    return Math.max(0, G * scale * t * (gap - t));
  }
  const isContact = frame => contacts.includes(frame);

  // ---- Drawing ------------------------------------------------------------------
  function draw(ctx, view) {
    const frame = clock ? clock.frame : 1;
    ctx.fillStyle = '#fbfbf9';
    ctx.fillRect(0, 0, W, GROUND);
    ctx.fillStyle = '#e4e4df';
    ctx.fillRect(0, GROUND, W, H - GROUND);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, GROUND);
    ctx.lineTo(W, GROUND);
    ctx.stroke();

    if (show.trail) {
      ctx.fillStyle = '#6537a8';
      for (let at = 1; at <= FRAMES; at++) {
        ctx.globalAlpha = at === frame ? 1 : .45;
        ctx.beginPath();
        ctx.arc(xAt(at), GROUND - RADIUS - heightAt(at), 2.6, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }

    if (show.hits) {
      // Where each sound lands, drawn on the floor so sound and picture can be compared by eye.
      hits.forEach((hit, index) => {
        const x = xAt(hit);
        ctx.strokeStyle = '#b4541a';
        ctx.setLineDash([4, 4]);
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(x, GROUND + 4);
        ctx.lineTo(x, GROUND + 17);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = '#8a3c0e';
        ctx.font = '700 12px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(`♪${index + 1}`, x, GROUND + 33);
      });
    }

    // Visual pulse for a hit on this frame and the three after it, so the sound is also seen.
    const heard = hits.findIndex(hit => frame >= hit && frame < hit + 4);
    if (heard !== -1) {
      const age = frame - hits[heard];
      const cx = view.x + view.w - 70;
      const cy = view.y + 44;
      ctx.strokeStyle = '#b4541a';
      ctx.globalAlpha = 1 - age / 4;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(cx, cy, 16 + age * 7, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 1;
      ctx.fillStyle = '#8a3c0e';
      ctx.font = '800 15px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`♪ Hit ${heard + 1}`, cx, cy + 5);
    }

    // Shadow, then the ball with squash on contact and a little stretch either side.
    const x = xAt(frame);
    const height = heightAt(frame);
    const contact = isContact(frame);
    const nearContact = !contact && (isContact(frame - 1) || isContact(frame + 1)) && height > 10;
    const [sx, sy] = contact ? [1.3, .72] : nearContact ? [.88, 1.14] : [1, 1];
    ctx.fillStyle = 'rgba(20,20,20,.14)';
    const shadow = Math.max(.35, 1 - height / 300);
    ctx.beginPath();
    ctx.ellipse(x, GROUND + 3, RADIUS * 1.3 * shadow, 5 * shadow, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.save();
    ctx.translate(x, GROUND - height);
    ctx.scale(sx, sy);
    ctx.beginPath();
    ctx.arc(0, -RADIUS, RADIUS, 0, Math.PI * 2);
    ctx.fillStyle = '#fff';
    ctx.fill();
    ctx.lineWidth = 3 / Math.min(sx, sy);
    ctx.strokeStyle = INK;
    ctx.stroke();
    ctx.restore();
    if (contact) {
      const index = contacts.indexOf(frame);
      ctx.fillStyle = INK;
      ctx.font = '700 13px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`Contact ${index + 1}`, x, GROUND - RADIUS * 2 - 14);
    }

    // Frame counter, like the corner of an animation app.
    ctx.fillStyle = INK;
    ctx.font = '800 16px ui-monospace, monospace';
    ctx.textAlign = 'left';
    ctx.fillText(`${String(frame).padStart(2, '0')} / ${FRAMES}`, view.x + 14, view.y + 28);
    ctx.font = '600 12px system-ui, sans-serif';
    ctx.fillText(`${((frame - 1) / FPS).toFixed(2)} s`, view.x + 14, view.y + 46);
  }

  // ---- Wiring -------------------------------------------------------------------
  let clock = null;
  const root = byId('sound-demo');
  const canvas = byId('sound-canvas');
  const describe = byId('sound-describe');
  const table = byId('sound-offsets');
  // No phone zoom here: the bounce uses the full width of the stage.
  const stage = sharpCanvas(canvas, W, H, draw);
  const result = check(byId('sound-check'));
  const track = sound('assets/audio/hit-track.wav');

  const offsetText = offset => (offset === 0 ? 'On the hit' : offset < 0 ? `${-offset} early` : `${offset} late`);
  const inSync = offset => offset <= 0 && offset >= -2;

  function update() {
    const frame = clock.frame;
    const contact = contacts.indexOf(frame);
    const hit = hits.indexOf(frame);
    describe.textContent = `Frame ${frame}, ${((frame - 1) / FPS).toFixed(2)} seconds. `
      + (contact !== -1 ? `The ball touches the floor: contact ${contact + 1}. ` : 'The ball is in the air. ')
      + (hit !== -1 ? `Sound hit ${hit + 1} starts on this frame.` : '');
    table.replaceChildren(...hits.map((hitFrame, index) => {
      const offset = contacts[index] - hitFrame;
      const row = document.createElement('tr');
      row.dataset.sync = String(inSync(offset));
      for (const text of [`Hit ${index + 1}`, String(hitFrame), String(contacts[index]), offsetText(offset)]) {
        const cell = document.createElement(row.children.length ? 'td' : 'th');
        if (!row.children.length) cell.scope = 'row';
        cell.textContent = text;
        row.append(cell);
      }
      return row;
    }));
    const off = hits.map((hitFrame, index) => ({index, offset: contacts[index] - hitFrame})).filter(item => !inSync(item.offset));
    if (!off.length) {
      result.set(true, 'Every contact lands on its hit or up to two frames before it. That reads as in sync: we see the impact as we hear it.');
    } else {
      const list = off.map(({index, offset}) => `contact ${index + 1} is ${offsetText(offset)}`).join(', ');
      result.set(false, `${list[0].toUpperCase()}${list.slice(1)}. Drag those keys onto the orange marks, or one or two frames before them.`);
    }
    stage.redraw();
  }

  clock = timeline(byId('sound-timeline'), {
    frames: FRAMES, fps: FPS, start: 1, loop: false, sound: track,
    cues: hits.map((frame, index) => ({frame, label: `♪${index + 1}`})),
    onChange: () => clock && update(),
  });
  const lane = clock.addLane({label: 'Ball contacts', values: contacts, name: index => `Contact ${index + 1}`, onChange: () => update()});
  keyAction(root, clock);
  toggles(byId('sound-toggles'), [
    {name: 'hits', label: 'Show hits on the floor', checked: true},
    {name: 'trail', label: 'Motion trail', hint: 'The ball on every frame: watch the spacing'},
  ], (name, on) => {
    show[name] = on;
    stage.redraw();
  });

  byId('sound-reset').addEventListener('click', () => {
    lane.set(starting);
    clock.set(1);
  });

  // Seconds to frames: frame numbers start at 1, so a sound at 0 s is on frame 1.
  const seconds = byId('to-frames-seconds');
  const frameOut = byId('to-frames-result');
  function convert() {
    const value = Number(seconds.value);
    frameOut.textContent = Number.isFinite(value) && value >= 0
      ? `${value} s × 24 + 1 = frame ${Math.round(value * FPS) + 1}`
      : 'Type a time in seconds, like 1.25.';
  }
  seconds.addEventListener('input', convert);
  convert();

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
