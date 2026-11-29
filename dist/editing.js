(() => {
  const byId = id => document.getElementById(id);
  const frameControl = byId('edit-frame');
  const finalHold = byId('final-hold');
  const study = byId('edit-study');
  const play = byId('play-edit');
  const fps = 24;
  const totalFrames = Number(frameControl.max);
  const actionLength = 48;
  const ink = '#182338';
  const studies = {
    character: {
      final: 'Reaction',
      captions: [
        'A wide shot places the character beside a dark lamp.',
        'An insert shows the hand pressing the switch.',
        'A close-up shows the character react to the light.'
      ]
    },
    abstract: {
      final: 'Result',
      captions: [
        'Three repeated squares establish a pattern.',
        'One square splits and breaks the pattern.',
        'A new arrangement holds so the change can register.'
      ]
    }
  };
  let playback = null;

  const cuts = ['reference', 'practice'].map(name => {
    const strip = byId(name + '-edit-strip');
    const bars = Array.from({length: 3}, () => document.createElement('span'));
    strip.append(...bars);
    return {name, bars};
  });

  function shotRanges(hold) {
    const setupEnd = totalFrames - actionLength - hold;
    return [
      {first: 1, last: setupEnd},
      {first: setupEnd + 1, last: setupEnd + actionLength},
      {first: setupEnd + actionLength + 1, last: totalFrames}
    ];
  }

  function fill(ctx, x, y, w, h, color) {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w, h);
  }

  function box(ctx, x, y, w, h, color) {
    fill(ctx, x, y, w, h, color);
    ctx.strokeStyle = ink;
    ctx.lineWidth = 5;
    ctx.strokeRect(x, y, w, h);
  }

  function circle(ctx, x, y, radius, color) {
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, 2 * Math.PI);
    ctx.fillStyle = color;
    ctx.fill();
    ctx.strokeStyle = ink;
    ctx.lineWidth = 5;
    ctx.stroke();
  }

  function line(ctx, x1, y1, x2, y2, color, width) {
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.lineCap = 'round';
    ctx.stroke();
  }

  function drawCharacterShot(ctx, shot) {
    if (shot === 0) {
      fill(ctx, 0, 245, 640, 115, '#d9d6c5');
      box(ctx, 395, 224, 161, 17, '#637b8e');
      line(ctx, 419, 241, 419, 312, ink, 7);
      line(ctx, 534, 241, 534, 312, ink, 7);
      line(ctx, 484, 165, 484, 221, ink, 8);
      box(ctx, 454, 141, 58, 31, '#8fa4a3');
      box(ctx, 150, 177, 64, 78, '#aa98d4');
      circle(ctx, 188, 145, 34, '#edc7ad');
      line(ctx, 166, 255, 156, 298, ink, 10);
      line(ctx, 197, 255, 207, 298, ink, 10);
    } else if (shot === 1) {
      box(ctx, 352, 89, 152, 178, '#637b8e');
      box(ctx, 373, 132, 68, 87, '#d9f77a');
      line(ctx, 89, 230, 351, 177, ink, 36);
      line(ctx, 89, 230, 351, 177, '#edc7ad', 27);
      circle(ctx, 361, 175, 19, '#edc7ad');
      line(ctx, 402, 113, 402, 91, '#6537a8', 6);
      line(ctx, 461, 161, 485, 149, '#6537a8', 6);
    } else {
      circle(ctx, 313, 176, 113, '#edc7ad');
      for (const x of [276, 351]) {
        circle(ctx, x, 153, 23, 'white');
        circle(ctx, x + 6, 151, 8, ink);
      }
      circle(ctx, 318, 221, 19, '#fff4da');
      line(ctx, 455, 113, 476, 96, '#6537a8', 5);
      line(ctx, 467, 142, 493, 135, '#6537a8', 5);
    }
  }

  function drawAbstractShot(ctx, shot) {
    if (shot === 0) {
      for (const x of [103, 274, 445]) box(ctx, x, 121, 92, 92, '#aa98d4');
    } else if (shot === 1) {
      box(ctx, 107, 121, 92, 92, '#aa98d4');
      box(ctx, 274, 114, 47, 107, '#d9f77a');
      box(ctx, 331, 101, 47, 107, '#d9f77a');
      box(ctx, 445, 121, 92, 92, '#aa98d4');
      line(ctx, 325, 72, 325, 43, '#6537a8', 5);
      line(ctx, 325, 246, 325, 275, '#6537a8', 5);
    } else {
      for (const [x, y] of [[169, 187], [279, 110], [387, 68]]) box(ctx, x, y, 69, 91, '#d9f77a');
      line(ctx, 104, 290, 539, 290, '#8d8ba2', 3);
    }
  }

  function draw(canvas, shot) {
    const ctx = canvas.getContext('2d');
    fill(ctx, 0, 0, canvas.width, canvas.height, study.value === 'character' ? '#e4edf0' : '#eee7fc');
    if (study.value === 'character') drawCharacterShot(ctx, shot);
    else drawAbstractShot(ctx, shot);
  }

  function render() {
    const frame = Number(frameControl.value);
    const hold = Number(finalHold.value);
    const currentStudy = studies[study.value];
    const labels = ['Setup', 'Action', currentStudy.final];
    byId('edit-frame-label').textContent = frame;
    byId('final-hold-label').textContent = hold;
    byId('edit-previous').setAttribute('aria-disabled', String(frame === 1));
    byId('edit-next').setAttribute('aria-disabled', String(frame === totalFrames));

    for (const cut of cuts) {
      const ranges = shotRanges(cut.name === 'reference' ? 36 : hold);
      const shot = ranges.findIndex(range => frame <= range.last);
      draw(byId(cut.name + '-edit'), shot);
      const {first, last} = ranges[shot];
      byId(cut.name + '-edit-caption').textContent =
        labels[shot] + ' · Frames ' + first + '–' + last + '. ' + currentStudy.captions[shot];
      const lengths = ranges.map(range => range.last - range.first + 1);
      byId(cut.name + '-edit-lengths').textContent = labels.map((label, index) =>
        label + ' ' + lengths[index]).join(' · ') + ' frames';
      for (const [index, range] of ranges.entries()) {
        cut.bars[index].style.flexGrow = lengths[index];
        cut.bars[index].toggleAttribute('data-current', index === shot);
        if (cut.name === 'practice') {
          byId('edit-range-' + index).textContent = range.first + '–' + range.last;
          byId('edit-length-' + index).textContent = lengths[index] + ' frames';
        }
      }
    }

    const change = hold - 36;
    byId('edit-feedback').textContent = change === 0
      ? 'Both cuts hold each shot for the same number of frames.'
      : 'Your Try gives the final shot ' + Math.abs(change) + (Math.abs(change) === 1 ? ' frame ' : ' frames ') +
        (change > 0 ? 'more than the reference. The setup is shorter.' : 'fewer than the reference. The setup is longer.');
  }

  function stop() {
    if (playback !== null) cancelAnimationFrame(playback);
    playback = null;
    play.textContent = 'Play both cuts';
  }

  function jump(frame) {
    stop();
    frameControl.value = Math.max(1, Math.min(totalFrames, frame));
    render();
  }

  frameControl.addEventListener('input', () => jump(Number(frameControl.value)));
  finalHold.addEventListener('input', () => jump(Number(frameControl.value)));
  study.addEventListener('change', () => jump(1));
  byId('edit-previous').addEventListener('click', event => {
    if (event.currentTarget.getAttribute('aria-disabled') === 'true') return;
    jump(Number(frameControl.value) - 1);
  });
  byId('edit-next').addEventListener('click', event => {
    if (event.currentTarget.getAttribute('aria-disabled') === 'true') return;
    jump(Number(frameControl.value) + 1);
  });
  byId('edit-final').addEventListener('click', () => jump(shotRanges(Number(finalHold.value))[2].first));
  byId('reset-edit').addEventListener('click', () => {
    finalHold.value = finalHold.defaultValue;
    jump(1);
  });

  play.addEventListener('click', () => {
    if (playback !== null) {
      stop();
      return;
    }
    jump(1);
    play.textContent = 'Pause';
    const start = performance.now();
    function tick(now) {
      const elapsed = now - start;
      const frame = Math.min(totalFrames, Math.floor(elapsed * fps / 1000) + 1);
      if (frame !== Number(frameControl.value)) {
        frameControl.value = frame;
        render();
      }
      if (elapsed >= totalFrames / fps * 1000) stop();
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
      byId('edit-adjustments').hidden = button.dataset.tier !== 'explore';
    });
  }
  render();
})();
