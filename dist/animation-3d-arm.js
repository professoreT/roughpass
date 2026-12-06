const armFrameInput = document.getElementById('arm-frame');
const armFrameValue = document.getElementById('arm-frame-value');
const armPlayButton = document.getElementById('arm-play');
const armReadout = document.getElementById('arm-readout');
const armAnnouncement = document.getElementById('arm-announcement');
const arm3DFrame = document.getElementById('arm-3d-frame');
const armShots = ['arm-linear', 'arm-eased'].map(id => document.getElementById(id).getContext('2d'));
const armBodyFaces = projectRobot(bodyParts, 0);
const armToolFaces = projectRobot(extendedArm, 0);
const armFirstFrame = Number(armFrameInput.min);
const armLastFrame = Number(armFrameInput.max);
const armFps = 24;
let armFrame = armFirstFrame;
let armPlayback = null;
let armViewer;
let inspectMotion = 'eased';

function armRotation(frame, interpolation) {
  const t = (frame - armFirstFrame) / (armLastFrame - armFirstFrame);
  return 70 * (interpolation === 'linear' ? t : t * t * (3 - 2 * t));
}

function drawArmPose(ctx, degrees) {
  if (!ctx) return;
  function paint(faces) {
    for (const face of faces) {
      traceRobotFace(ctx, face.points);
      ctx.fillStyle = face.part.color;
      ctx.fill();
    }
  }
  const {width, height} = ctx.canvas;
  ctx.fillStyle = '#eaf0f7';
  ctx.fillRect(0, 0, width, height);
  ctx.fillStyle = '#aab8ca';
  ctx.fillRect(24, 243, width - 48, 2);
  ctx.save();
  ctx.translate(width / 2 - 305, 0);
  paint(armBodyFaces);
  ctx.translate(280 + toolArmPivot[0] * 85, 242 - toolArmPivot[1] * 85);
  ctx.rotate(-degrees * Math.PI / 180);
  ctx.translate(-(280 + toolArmPivot[0] * 85), -(242 - toolArmPivot[1] * 85));
  paint(armToolFaces);
  ctx.restore();
}

function showArmFrame(frame, announce = false) {
  armFrame = Math.max(armFirstFrame, Math.min(armLastFrame, frame));
  armFrameInput.value = String(armFrame);
  armFrameValue.textContent = `${armFrame} of ${armLastFrame}`;
  const linear = armRotation(armFrame, 'linear');
  const eased = armRotation(armFrame, 'eased');
  drawArmPose(armShots[0], linear);
  drawArmPose(armShots[1], eased);
  if (!arm3DPanel.hidden) armViewer?.setPose(inspectMotion === 'linear' ? linear : eased);
  const description = `Frame ${armFrame} of ${armLastFrame}. Linear ${Math.round(linear)}°, ease in/out ${Math.round(eased)}°.`;
  armReadout.textContent = description;
  arm3DFrame.textContent = `Frame ${armFrame} of ${armLastFrame}`;
  if (announce && armAnnouncement.textContent !== description) armAnnouncement.textContent = description;
}

function pauseArm() {
  if (armPlayback !== null) cancelAnimationFrame(armPlayback);
  armPlayback = null;
  armPlayButton.textContent = armFrame === armLastFrame ? 'Replay both' : 'Play both';
}

armPlayButton.addEventListener('click', () => {
  if (armPlayback !== null) {
    pauseArm();
    showArmFrame(armFrame, true);
    return;
  }
  if (armFrame === armLastFrame) showArmFrame(armFirstFrame);
  const startFrame = armFrame;
  let start;
  armPlayButton.textContent = 'Pause';
  function tick(now) {
    start ??= now;
    const frame = startFrame + Math.floor((now - start) * armFps / 1000);
    if (frame !== armFrame) showArmFrame(frame, frame >= armLastFrame);
    if (armFrame === armLastFrame) pauseArm();
    else armPlayback = requestAnimationFrame(tick);
  }
  armPlayback = requestAnimationFrame(tick);
});

armFrameInput.addEventListener('input', () => {
  showArmFrame(Number(armFrameInput.value), true);
  pauseArm();
});
for (const button of document.querySelectorAll('[data-arm-step]')) {
  button.addEventListener('click', () => {
    showArmFrame(armFrame + Number(button.dataset.armStep), true);
    pauseArm();
  });
}

const openArm3D = document.getElementById('arm-open-3d');
const arm3DStatus = document.getElementById('arm-3d-status');
const arm3DPanel = document.getElementById('arm-3d-panel');
const arm3DViewport = document.getElementById('arm-3d-viewport');
function showArm3D(open) {
  if (!open) {
    armViewer?.leaveInput();
    if (arm3DPanel.contains(document.activeElement)) openArm3D.focus();
  }
  arm3DPanel.hidden = !open;
  openArm3D.setAttribute('aria-expanded', String(open));
  openArm3D.textContent = open ? 'Close 3D view' : 'Open 3D view';
}
openArm3D.addEventListener('click', async () => {
  if (openArm3D.getAttribute('aria-disabled') === 'true') return;
  pauseArm();
  if (armViewer) {
    showArm3D(arm3DPanel.hidden);
    if (!arm3DPanel.hidden) showArmFrame(armFrame, true);
    arm3DStatus.textContent = '';
    return;
  }
  openArm3D.setAttribute('aria-disabled', 'true');
  arm3DStatus.textContent = 'Loading 3D view…';
  try {
    const {createArmViewer} = await import('./animation-3d-arm-3d.js');
    armViewer = await createArmViewer(arm3DViewport, restoreFocus => {
      armViewer = undefined;
      showArm3D(false);
      arm3DStatus.textContent = 'The 3D view lost its connection to graphics. The timing comparison is available above.';
      openArm3D.textContent = 'Try 3D view again';
      if (restoreFocus) openArm3D.focus({preventScroll: true});
    }, pauseArm);
    showArm3D(true);
    showArmFrame(armFrame, true);
    arm3DStatus.textContent = `3D view ready. Shot camera, frame ${armFrame}.`;
  } catch {
    showArm3D(false);
    arm3DStatus.textContent = 'The 3D view is unavailable on this device. Use the fixed-camera comparison above.';
    openArm3D.textContent = 'Try 3D view again';
  } finally {
    openArm3D.removeAttribute('aria-disabled');
  }
});

for (const radio of document.querySelectorAll('[name="inspect-motion"]')) {
  radio.addEventListener('change', () => {
    if (!radio.checked) return;
    inspectMotion = radio.value;
    showArmFrame(armFrame, true);
  });
}

for (const button of document.querySelectorAll('[data-arm-view]')) {
  button.addEventListener('click', () => {
    pauseArm();
    const armCamera = button.dataset.armView;
    armViewer?.setView(armCamera);
    const labels = {shot: 'Shot camera', side: 'Side view', closer: 'Zoomed in', farther: 'Zoomed out'};
    const label = labels[armCamera] ?? `Orbited ${armCamera}`;
    arm3DStatus.textContent = `${label}. Frame ${armFrame}.`;
  });
}

document.getElementById('arm-lab').hidden = false;
document.getElementById('inspect-arm').hidden = false;
showArmFrame(armFirstFrame);
