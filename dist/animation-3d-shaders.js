const preview = document.getElementById('shader-view');
const shaderContext = preview.getContext('2d');
const baseColor = document.getElementById('base-color');
const roughness = document.getElementById('roughness');
const noiseWire = document.getElementById('noise-wire');
const surfaceWire = document.getElementById('surface-wire');
const shaderStatus = document.getElementById('shader-status');
const roughnessReadout = document.getElementById('roughness-value');
const roughnessSource = document.getElementById('roughness-source');
const roughnessPresets = [...document.querySelectorAll('[data-roughness]')];
const connections = [
  {wire: surfaceWire, diagram: document.getElementById('surface-connection'), status: document.getElementById('surface-connection-state')},
  {wire: noiseWire, diagram: document.getElementById('noise-connection'), status: document.getElementById('noise-connection-state')},
];

const colors = {
  teal: [57, 178, 162],
  clay: [207, 123, 93],
  slate: [121, 143, 183],
};

const width = preview.width;
const height = preview.height;
const radius = 104;
const studioBackground = shaderContext?.createLinearGradient(0, 0, 0, height);
studioBackground?.addColorStop(0, '#e8eff7');
studioBackground?.addColorStop(1, '#cdd9e9');

// Cache each visible surface normal and its response under the fixed light.
const surfaceSamples = [];
for (let y = 0; y < 2 * radius; y++) {
  for (let x = 0; x < 2 * radius; x++) {
    const nx = (x + .5) / radius - 1;
    const ny = 1 - (y + .5) / radius;
    const distance = nx * nx + ny * ny;
    if (distance >= 1) continue;
    const nz = Math.sqrt(1 - distance);
    const diffuse = Math.max(0, -.48 * nx + .54 * ny + .69 * nz);
    const highlight = Math.max(0, -.26 * nx + .29 * ny + .92 * nz);
    const pattern = .5 + .22 * Math.sin(18 * nx + 5 * Math.sin(8 * ny))
      + .17 * Math.sin(16 * ny - 7 * nz);
    surfaceSamples.push({index: 4 * (y * 2 * radius + x), diffuse, highlight, pattern});
  }
}
const sphere = shaderContext?.createImageData(radius * 2, radius * 2);

function drawMaterial(value, usingNoise, connected) {
  if (!shaderContext) return;
  const ctx = shaderContext;
  ctx.fillStyle = studioBackground;
  ctx.fillRect(0, 0, width, height);
  ctx.beginPath();
  ctx.ellipse(width / 2, 254, 104, 14, 0, 0, Math.PI * 2);
  ctx.fillStyle = '#aebed2';
  ctx.fill();

  if (!connected) {
    ctx.beginPath();
    ctx.arc(width / 2, 137, radius, 0, Math.PI * 2);
    ctx.fillStyle = '#35445a';
    ctx.fill();
    return;
  }

  const color = colors[baseColor.value];
  const pixels = sphere.data;
  for (const sample of surfaceSamples) {
    const r = usingNoise ? sample.pattern : value;
    const diffuse = .27 + .61 * sample.diffuse;
    const highlight = Math.pow(sample.highlight, 7 + 152 * (1 - r) ** 3) * (238 - 176 * r);
    pixels[sample.index] = color[0] * diffuse + highlight;
    pixels[sample.index + 1] = color[1] * diffuse + highlight;
    pixels[sample.index + 2] = color[2] * diffuse + highlight;
    pixels[sample.index + 3] = 255;
  }
  // Transparent corners are composited over the studio background.
  sphereContext.putImageData(sphere, 0, 0);
  ctx.drawImage(sphereCanvas, width / 2 - radius, 137 - radius);
}

const sphereCanvas = document.createElement('canvas');
sphereCanvas.width = radius * 2;
sphereCanvas.height = radius * 2;
const sphereContext = sphereCanvas.getContext('2d');

function showMaterial() {
  const value = Number(roughness.value);
  const usingNoise = noiseWire.checked;
  const connected = surfaceWire.checked;
  roughness.disabled = usingNoise;
  for (const button of roughnessPresets) {
    button.disabled = usingNoise;
    button.setAttribute('aria-pressed', String(!usingNoise && value === Number(button.dataset.roughness)));
  }
  for (const {wire, diagram, status} of connections) {
    diagram.dataset.connected = String(wire.checked);
    status.textContent = wire.checked ? 'Connected' : 'Disconnected';
  }
  roughnessReadout.textContent = usingNoise ? 'Driven by Noise' : value.toFixed(2);
  roughnessSource.textContent = usingNoise
    ? 'Noise Texture supplies the value. Disconnect Fac under Add a texture to use the slider.'
    : 'Lower values give sharper reflections.';
  let observation = 'Surface is disconnected. Reconnect it to see the material.';
  if (connected) {
    let reflection = 'The highlight has a medium spread.';
    if (usingNoise) reflection = 'The Noise Texture varies roughness across the sphere. Some areas reflect more sharply than others.';
    else if (value <= .3) reflection = 'Low roughness makes a tight, bright highlight.';
    else if (value >= .65) reflection = 'High roughness spreads and softens the highlight.';
    observation = `${baseColor.selectedOptions[0].textContent} material. ${reflection}`;
  }
  if (shaderStatus.textContent !== observation) shaderStatus.textContent = observation;
  drawMaterial(value, usingNoise, connected);
}

roughness.addEventListener('input', showMaterial);
for (const button of roughnessPresets) {
  button.addEventListener('click', () => {
    roughness.value = button.dataset.roughness;
    showMaterial();
  });
}
for (const control of [baseColor, noiseWire, surfaceWire]) control.addEventListener('change', showMaterial);
document.getElementById('shader-reset').addEventListener('click', () => {
  baseColor.value = 'teal';
  roughness.value = '0.25';
  noiseWire.checked = false;
  surfaceWire.checked = true;
  showMaterial();
});
document.querySelector('.animation-3d-lab').hidden = false;
showMaterial();

const roughnessCode = document.getElementById('roughness-code');
const copyRoughnessCode = document.getElementById('copy-roughness-code');
const copyRoughnessStatus = document.getElementById('copy-roughness-status');
copyRoughnessCode.addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(roughnessCode.value);
    copyRoughnessStatus.textContent = 'Python code copied.';
  } catch {
    roughnessCode.focus();
    roughnessCode.select();
    copyRoughnessStatus.textContent = 'Use your device’s Copy command to copy the selected code.';
  }
});
copyRoughnessCode.hidden = false;
