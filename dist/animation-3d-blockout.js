const viewport = document.getElementById('blockout-view');
const blockoutContext = viewport.getContext('2d');
const angle = document.getElementById('blockout-angle');
const angleDisplay = document.getElementById('blockout-angle-value');
const silhouette = document.getElementById('show-silhouette');
const blockoutStatus = document.getElementById('blockout-status');
const armOptions = [...document.querySelectorAll('input[name="arm-position"]')];
const viewButtons = [...document.querySelectorAll('[data-angle]')];

function drawBlockout(degrees, extended) {
  if (!blockoutContext) return;
  const parts = [...bodyParts, ...(extended ? extendedArm : tuckedArm)];
  const faces = projectRobot(parts, degrees);
  const ctx = blockoutContext;
  ctx.fillStyle = '#f4f6fa';
  ctx.fillRect(0, 0, viewport.width, viewport.height);
  ctx.fillStyle = '#e0e7ef';
  for (let row = 34; row < 244; row += 26) ctx.fillRect(30, row, 500, 1);
  ctx.fillStyle = '#9baabe';
  ctx.fillRect(30, 243, 500, 2);
  for (const face of faces) {
    traceRobotFace(ctx, face.points);
    ctx.fillStyle = silhouette.checked ? '#182338' : face.part.color;
    ctx.fill();
    if (!silhouette.checked) {
      ctx.strokeStyle = '#182338';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  }
}

function showBlockout() {
  const degrees = Number(angle.value);
  const extended = armOptions[1].checked;
  const mode = silhouette.checked ? 'Silhouette.' : 'Parts view.';
  angleDisplay.textContent = `${degrees}°`;
  angle.setAttribute('aria-valuetext', `${degrees} degrees`);
  for (const button of viewButtons) button.setAttribute('aria-pressed', String(button.dataset.angle === angle.value));
  let observation = 'The tucked arm sits within the body’s outline.';
  if (degrees === 90) observation = 'Both arm positions have the same outline from the side.';
  else if (degrees >= 80) observation = 'Near the side, both arm positions read close to the body.';
  else if (extended) observation = 'The extended arm sticks out past the body. Turn toward the side to see the extra width shrink.';
  const description = `${mode} ${observation}`;
  if (blockoutStatus.textContent !== description) blockoutStatus.textContent = description;
  drawBlockout(degrees, extended);
}

angle.addEventListener('input', showBlockout);
silhouette.addEventListener('change', showBlockout);
for (const option of armOptions) option.addEventListener('change', showBlockout);
for (const button of viewButtons) {
  button.addEventListener('click', () => {
    angle.value = button.dataset.angle;
    showBlockout();
  });
}
document.querySelector('.animation-3d-lab').hidden = false;
showBlockout();
