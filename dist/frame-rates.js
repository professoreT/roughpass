(() => {
  const byId = id => document.getElementById(id);
  const rate = byId('try-rate');
  const lock = byId('rate-lock');
  const time = byId('rate-time');
  const play = byId('rate-play');
  const contexts = {
    12: 'Try this cadence for deliberately stepped motion. If the assignment calls for 24 fps delivery, you can get the same drawing cadence by holding each drawing for two frames.',
    24: '24 fps is a common cinema delivery rate and the starting point for the 2D Animation exercises. Twos and threes can give a 24 fps project different rhythms.',
    25: '25 fps is common in broadcast and production workflows based on 50 Hz television systems. Use it when the project specifies that delivery rate.',
    30: '30 fps is one common choice for web and video delivery. Check the project spec for whether it calls for 30 or 29.97 fps.',
    50: '50 fps can show finer motion steps in 50 Hz delivery workflows. It helps when fast action benefits from more samples.',
    60: '60 fps can show smaller steps through fast action. If you draw on ones, a one-second shot takes 60 drawings. Holds give you more control over that workload.'
  };
  const reference = {fps: 24, drawings: 24, duration: 1};
  let practice;
  let animation = null;

  function compareAt(milliseconds) {
    const seconds = milliseconds / 1000;
    time.value = milliseconds;
    time.setAttribute('aria-valuetext', seconds.toFixed(2) + ' seconds');
    byId('rate-time-label').textContent = seconds.toFixed(2) + ' seconds';
    for (const [name, clip] of [['reference', reference], ['practice', practice]]) {
      const drawing = Math.min(clip.drawings, Math.floor(seconds * clip.fps) + 1);
      const progress = (drawing - 1) / (clip.drawings - 1);
      byId('rate-' + name).style.setProperty('--x', (10 + 80 * progress) + '%');
      byId('rate-' + name + '-stats').textContent = clip.drawings + ' drawings · ' +
        clip.duration.toFixed(2) + ' s · Drawing ' + drawing + ' of ' + clip.drawings +
        (seconds >= clip.duration ? ' · Finished' : '');
    }
  }

  function stop() {
    if (animation !== null) cancelAnimationFrame(animation);
    animation = null;
    play.textContent = 'Play both rates';
  }

  function setup() {
    stop();
    const fps = Number(rate.value);
    const drawings = lock.value === 'duration' ? fps : reference.drawings;
    practice = {fps, drawings, duration: drawings / fps};
    time.max = Math.max(reference.duration, practice.duration) * 1000;
    byId('rate-value').textContent = fps;
    byId('rate-context').textContent = contexts[fps];
    if (fps === reference.fps) {
      byId('rate-result').textContent = 'Both versions use 24 drawings and last one second.';
    } else if (lock.value === 'duration') {
      byId('rate-result').textContent = 'Both last one second. Your Try uses ' + drawings + ' drawings.';
    } else {
      byId('rate-result').textContent = 'Both use 24 drawings. Your Try lasts ' + practice.duration.toFixed(2) + ' seconds.';
    }
    compareAt(0);
  }

  for (const setting of [rate, lock]) setting.addEventListener('change', setup);
  byId('rate-reset').addEventListener('click', () => {
    rate.value = '12';
    lock.value = 'duration';
    setup();
  });
  time.addEventListener('input', () => {
    stop();
    compareAt(Number(time.value));
  });
  play.addEventListener('click', () => {
    if (animation !== null) {
      stop();
      return;
    }
    compareAt(0);
    play.textContent = 'Pause';
    const start = performance.now();
    const end = Number(time.max);
    function tick(now) {
      const elapsed = Math.min(end, Math.round(now - start));
      compareAt(elapsed);
      if (elapsed >= end) stop();
      else animation = requestAnimationFrame(tick);
    }
    animation = requestAnimationFrame(tick);
  });
  byId('rate-comparison').addEventListener('toggle', event => {
    if (!event.currentTarget.open) stop();
  });
  setup();
})();
