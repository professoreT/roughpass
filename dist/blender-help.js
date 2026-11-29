const byId = id => document.getElementById(id);
const canvas = byId('orbit-viewport');
const context = canvas.getContext('2d');
canvas.hidden = !context;
const angleInput = byId('orbit-angle');

const faces = [
  { points: [[-1,-1,1],[1,-1,1],[1,1,1],[-1,1,1]], color: '#e2e8f0' },
  { points: [[-1,-1,-1],[-1,-1,1],[-1,1,1],[-1,1,-1]], color: '#a5c5c1' },
  { points: [[-1,-1,-1],[1,-1,-1],[1,1,-1],[-1,1,-1]], color: '#d9f77a', drawing: true },
];
const strokes = [
  [[-.53,.26],[-.30,.26]], [[.30,.26],[.53,.26]],
  [[-.35,-.28],[-.18,-.4],[0,-.44],[.18,-.4],[.35,-.28]],
];

function drawView(angle) {
  if (!context) return;
  const radians = angle * Math.PI / 180;
  const cos = Math.cos(radians);
  const sin = Math.sin(radians);
  function project([x,y,z]) {
    return [320 + (x*cos - z*sin)*83, 159 - y*83, x*sin + z*cos];
  }
  function trace(points) {
    context.beginPath();
    points.forEach(([x,y], i) => i ? context.lineTo(x,y) : context.moveTo(x,y));
  }
  context.fillStyle = '#f4f6fa';
  context.fillRect(0, 0, 640, 330);
  context.fillStyle = '#e4ebee';
  context.beginPath();
  context.ellipse(320, 258, 154, 20, 0, 0, Math.PI*2);
  context.fill();
  const ordered = faces.map(face => {
    const points = face.points.map(project);
    return { ...face, points, depth: points.reduce((sum, point) => sum + point[2], 0) / points.length };
  }).sort((a,b) => b.depth - a.depth);
  for (const face of ordered) {
    trace(face.points);
    context.closePath();
    context.fillStyle = face.color;
    context.fill();
    context.lineWidth = 3;
    context.strokeStyle = '#182338';
    context.stroke();
    if (face.drawing && angle < 90) {
      context.lineWidth = 5;
      context.lineCap = 'round';
      for (const stroke of strokes) {
        trace(stroke.map(([x,y]) => project([x,y,-1])));
        context.stroke();
      }
    }
  }
}

function render() {
  const angle = Number(angleInput.value);
  byId('orbit-value').textContent = `${angle}°`;
  const description = byId('orbit-description');
  const viewDescription = angle === 90
    ? 'The drawing plane is edge-on. The face nearly disappears from this view.'
    : angle >= 60
      ? 'The drawing gets narrower as the view turns toward the side.'
      : 'The face is visible on the front plane of the box.';
  if (description.textContent !== viewDescription) description.textContent = viewDescription;
  drawView(angle);
}

angleInput.addEventListener('input', render);
for (const button of document.querySelectorAll('[data-view]')) {
  button.addEventListener('click', () => {
    angleInput.value = button.dataset.view;
    render();
  });
}
const tiers = [...document.querySelectorAll('[data-tier]')];
for (const button of tiers) {
  button.addEventListener('click', () => {
    for (const candidate of tiers) {
      const active = candidate === button;
      candidate.setAttribute('aria-pressed', String(active));
      byId(candidate.dataset.tier).hidden = !active;
    }
  });
}
function openLinkedHelp() {
  const section = byId(window.location.hash.slice(1));
  if (section?.tagName === 'DETAILS') section.open = true;
}
window.addEventListener('hashchange', openLinkedHelp);
openLinkedHelp();
render();
