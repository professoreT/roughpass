const bounceFrame = document.querySelector('#bounce-frame');
const bouncePlay = document.querySelector('#bounce-play');
const bounceSpacing = document.querySelector('#bounce-spacing');
const bounceTiming = document.querySelector('#bounce-timing');
const bounceSquash = document.querySelector('#bounce-squash');
const bounceAnnouncement = document.querySelector('#bounce-announcement');
const bounceEnd = Number(bounceFrame.max);
const referenceBounce = {contact: 13, squash: 25, gravity: true};
let bounceTimer = null;

function bouncePose(frameNumber, {contact, squash, gravity}) {
  const drop = (frameNumber - 1) / (contact - 1);
  let height;
  let phase;
  if (frameNumber < contact) {
    height = 100 * (1 - (gravity ? drop ** 2 : drop));
    phase = frameNumber === 1 ? 'Release' : 'Falling';
  } else if (frameNumber === contact) {
    return {height: 0, scale: 1 - squash / 100, phase: 'Floor contact'};
  } else {
    const progress = (frameNumber - contact) / (bounceEnd - contact);
    // Same gravity as the fall: rising for half the rebound frames reaches (half / fall frames)^2 of the
    // release height. The reference (contact 13, 29 frames) peaks at 44% on frame 21. Capped so short falls stay on screen.
    const half = (bounceEnd - contact) / 2;
    const peak = Math.min(70, 100 * (half / (contact - 1)) ** 2);
    height = peak * (gravity ? 4 * progress * (1 - progress) : 1 - Math.abs(2 * progress - 1));
    phase = progress < .5 ? 'Rising' : progress === .5 ? 'Top of rebound' : progress === 1 ? 'Landed' : 'Falling after rebound';
  }
  return {height, scale: 1, phase};
}

function readSetting(input, fallback) {
  return input.value === '' ? fallback : Math.max(Number(input.min), Math.min(Number(input.max), Math.round(Number(input.value))));
}

function practiceBounce() {
  return {contact: readSetting(bounceTiming, 13), squash: readSetting(bounceSquash, 0), gravity: bounceSpacing.value === 'gravity'};
}

const bouncePanels = ['reference', 'practice'].map(name => ({
  ball: document.querySelector('#bounce-' + name),
  readout: document.querySelector('#bounce-' + name + '-value')
}));

function renderBounce(announce = false) {
  const frameNumber = Number(bounceFrame.value);
  document.querySelector('#bounce-frame-value').textContent = frameNumber;
  bounceFrame.setAttribute('aria-valuetext', `Frame ${frameNumber} of ${bounceEnd}`);
  const settings = [referenceBounce, practiceBounce()];
  bouncePanels.forEach(({ball, readout}, index) => {
    const current = bouncePose(frameNumber, settings[index]);
    const previous = bouncePose(Math.max(1, frameNumber - 1), settings[index]);
    ball.style.setProperty('--height', current.height * .75 + '%');
    ball.style.setProperty('--scale', current.scale);
    ball.style.setProperty('--width', 1 / current.scale);
    readout.textContent = current.phase + ' · Height ' + Math.round(current.height) + '% of release height' +
      ' · Gap ' + Math.round(Math.abs(current.height - previous.height)) + '%' +
      (frameNumber === settings[index].contact ? ` · Squash ${settings[index].squash}%` : '');
  });
  if (announce) {
    const [reference, practice] = bouncePanels.map(panel => panel.readout.textContent.replaceAll(' · ', '. '));
    const text = `Frame ${frameNumber}. Reference. ${reference}. Your Try. ${practice}.`;
    if (bounceAnnouncement.textContent !== text) bounceAnnouncement.textContent = text;
  }
}

function stopBounce() {
  clearInterval(bounceTimer);
  bounceTimer = null;
  bouncePlay.textContent = 'Play both';
}

bounceFrame.addEventListener('input', () => {
  stopBounce();
  renderBounce(true);
});
for (const button of document.querySelectorAll('[data-bounce-step]')) {
  button.addEventListener('click', () => {
    stopBounce();
    bounceFrame.value = Math.min(bounceEnd, Math.max(1, Number(bounceFrame.value) + Number(button.dataset.bounceStep)));
    renderBounce(true);
  });
}
bouncePlay.addEventListener('click', () => {
  if (bounceTimer !== null) {
    stopBounce();
    renderBounce(true);
    return;
  }
  bounceFrame.value = 1;
  renderBounce();
  bouncePlay.textContent = 'Pause';
  bounceTimer = setInterval(() => {
    bounceFrame.value = Number(bounceFrame.value) + 1;
    const finished = Number(bounceFrame.value) >= bounceEnd;
    renderBounce(finished);
    if (finished) stopBounce();
  }, 1000 / 12);
});
document.querySelector('#bounce-contact').addEventListener('click', () => {
  stopBounce();
  bounceFrame.value = practiceBounce().contact;
  renderBounce(true);
});
document.querySelector('#reset-bounce').addEventListener('click', () => {
  stopBounce();
  bounceSpacing.selectedIndex = 0;
  for (const control of [bounceFrame, bounceTiming, bounceSquash]) control.value = control.defaultValue;
  renderBounce(true);
});
bounceSpacing.addEventListener('change', () => {
  stopBounce();
  renderBounce(true);
});
for (const [input, fallback] of [[bounceTiming, 13], [bounceSquash, 0]]) {
  input.addEventListener('input', () => {
    stopBounce();
    renderBounce();
  });
  input.addEventListener('change', () => {
    input.value = readSetting(input, fallback);
    renderBounce(true);
  });
}
renderBounce();
