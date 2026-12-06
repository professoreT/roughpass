const lightingViewport = document.getElementById('lighting-view');
const lightingContext = lightingViewport.getContext('2d');
const lightAngle = document.getElementById('light-angle');
const lightAngleValue = document.getElementById('light-angle-value');
const lightingStatus = document.getElementById('lighting-status');
const lightPresets = [...document.querySelectorAll('[data-light-angle]')];
const litRobot = [...bodyParts, ...extendedArm];
const shotFaces = projectRobot(litRobot, -24);
const tealMaterial = [57, 178, 162];
const background = lightingContext?.createLinearGradient(0, 0, 0, lightingViewport.height);
background?.addColorStop(0, '#eef3f8');
background?.addColorStop(.84, '#dce6ef');
background?.addColorStop(1, '#d0dce7');

// Test the segment from a point on the surface to the light against another box.
function blocksLight(point, ray, bounds) {
  let enter = .001;
  let leave = 1;
  for (let axis = 0; axis < 3; axis++) {
    const min = bounds[axis * 2];
    const max = bounds[axis * 2 + 1];
    if (Math.abs(ray[axis]) < 1e-7) {
      if (point[axis] < min || point[axis] > max) return false;
      continue;
    }
    const near = (min - point[axis]) / ray[axis];
    const far = (max - point[axis]) / ray[axis];
    enter = Math.max(enter, Math.min(near, far));
    leave = Math.min(leave, Math.max(near, far));
    if (enter >= leave) return false;
  }
  return true;
}

function faceBrightness(face, light) {
  const ray = light.map((coordinate, axis) => coordinate - face.center[axis]);
  const distance = Math.hypot(...ray);
  const facingLight = Math.max(0, face.normal.reduce((sum, axis, i) => sum + axis * ray[i], 0) / distance);
  const occluded = litRobot.some(part => part !== face.part && blocksLight(face.center, ray, part.bounds));
  // Ambient fill stays fixed. Direct light fades with distance and angle.
  return .21 + (occluded ? 0 : Math.min(1.14, 10.4 * facingLight / distance ** 2));
}

function drawLitShot(brightness) {
  if (!lightingContext) return;
  const ctx = lightingContext;
  ctx.fillStyle = background;
  ctx.fillRect(0, 0, lightingViewport.width, lightingViewport.height);
  ctx.beginPath();
  ctx.ellipse(284, 242, 100, 13, 0, 0, Math.PI * 2);
  ctx.fillStyle = '#a6b7c9';
  ctx.fill();
  for (const [index, face] of shotFaces.entries()) {
    traceRobotFace(ctx, face.points);
    const channels = tealMaterial.map(channel => Math.min(255, Math.round(channel * brightness[index])));
    ctx.fillStyle = `rgb(${channels.join(',')})`;
    ctx.fill();
  }
}

function showLighting() {
  const degrees = Number(lightAngle.value);
  const radians = degrees * Math.PI / 180;
  const light = [Math.sin(radians) * 3.4, 2.65, Math.cos(radians) * 3.4];
  const brightness = shotFaces.map(face => faceBrightness(face, light));
  const side = degrees < 0 ? 'left' : 'right';
  lightAngleValue.textContent = degrees === 0 ? 'Centered' : `${Math.abs(degrees)}° ${side}`;
  lightAngle.setAttribute('aria-valuetext', degrees === 0 ? 'Centered' : `${Math.abs(degrees)} degrees ${side}`);
  for (const preset of lightPresets) {
    preset.setAttribute('aria-pressed', String(preset.dataset.lightAngle === lightAngle.value));
  }

  const tool = shotFaces.findIndex(face => face.part.name === 'tool' && face.normal[0] === 1);
  const body = shotFaces.findIndex(face => face.part.name === 'body' && face.normal[0] === 1);
  const difference = brightness[tool] - brightness[body];
  let observation = 'The arm and the side of the body have similar brightness. Try moving the light farther toward the arm.';
  if (difference > .14) observation = 'The outside face of the tool is brighter than the side of the body. The arm stands out.';
  else if (degrees < -20) observation = 'The light mainly reaches the front of the body. The tool and the side of the body sit in shadow.';
  if (lightingStatus.textContent !== observation) lightingStatus.textContent = observation;
  drawLitShot(brightness);
}

lightAngle.addEventListener('input', showLighting);
for (const preset of lightPresets) {
  preset.addEventListener('click', () => {
    lightAngle.value = preset.dataset.lightAngle;
    showLighting();
  });
}
document.querySelector('.animation-3d-lab').hidden = false;
showLighting();
