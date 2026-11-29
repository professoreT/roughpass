(() => {
  const lab = document.getElementById('uv-checker-lab');
  const imageCanvas = document.getElementById('uv-image');
  const cylinderCanvas = document.getElementById('uv-cylinder');
  const image = imageCanvas.getContext('2d');
  const cylinder = cylinderCanvas.getContext('2d');
  if (!image || !cylinder) return;

  const buttons = [...lab.querySelectorAll('[data-uv-columns]')];
  const result = document.getElementById('uv-result');
  const checks = ['#d4ede9', '#22534f'];
  const ink = '#182338';
  const tileSize = 16;
  const islandTopRow = 7;
  const rows = 3;

  function drawImage(columns) {
    const size = 13;
    const {width, height} = imageCanvas;
    const left = (width - tileSize * size) / 2;
    const top = (height - tileSize * size) / 2;
    image.clearRect(0, 0, width, height);
    for (let row = 0; row < tileSize; row += 1) {
      for (let col = 0; col < tileSize; col += 1) {
        image.fillStyle = checks[(row + col) % 2];
        image.fillRect(left + col * size, top + row * size, size, size);
      }
    }

    const islandX = (width - columns * size) / 2;
    const islandY = top + islandTopRow * size;
    image.strokeStyle = ink;
    image.lineWidth = 5;
    image.strokeRect(islandX, islandY, columns * size, rows * size);
    image.strokeStyle = '#ffe36b';
    image.lineWidth = 2;
    image.strokeRect(islandX, islandY, columns * size, rows * size);
  }

  function drawCylinder(columns) {
    const {width, height} = cylinderCanvas;
    const center = width / 2;
    const radius = 88;
    const depth = 20;
    const top = 28;
    const rowHeight = Math.PI * radius / 4;
    const bottom = top + rows * rowHeight;
    const visibleColumns = columns / 2;
    cylinder.clearRect(0, 0, width, height);

    for (let row = 0; row < rows; row += 1) {
      for (let col = 0; col < visibleColumns; col += 1) {
        const start = Math.PI * (1 - col / visibleColumns);
        const end = Math.PI * (1 - (col + 1) / visibleColumns);
        const band = top + row * rowHeight;
        cylinder.beginPath();
        cylinder.ellipse(center, band, radius, depth, 0, start, end, true);
        cylinder.ellipse(center, band + rowHeight, radius, depth, 0, end, start);
        cylinder.closePath();
        cylinder.fillStyle = checks[(islandTopRow + row + col) % 2];
        cylinder.fill();
      }
    }

    cylinder.strokeStyle = ink;
    cylinder.lineWidth = 2;
    cylinder.beginPath();
    cylinder.ellipse(center, top, radius, depth, 0, Math.PI, 0, true);
    cylinder.ellipse(center, bottom, radius, depth, 0, 0, Math.PI);
    cylinder.closePath();
    cylinder.stroke();

    cylinder.beginPath();
    cylinder.ellipse(center, top, radius, depth, 0, 0, Math.PI * 2);
    cylinder.fillStyle = '#edf2f6';
    cylinder.fill();
    cylinder.stroke();
  }

  function setMapping(active) {
    const columns = Number(active.dataset.uvColumns);
    for (const button of buttons) {
      button.setAttribute('aria-pressed', String(button === active));
    }
    drawImage(columns);
    drawCylinder(columns);
    result.textContent = columns === 8
      ? 'Even UVs. The wall samples eight checks across. Near the center, they look roughly square.'
      : 'Stretched UVs. The wall samples sixteen checks across the same width. Near the center, they look tall and narrow.';
  }

  for (const button of buttons) button.addEventListener('click', () => setMapping(button));
  setMapping(buttons[0]);
  lab.hidden = false;
  document.getElementById('uv-checker-fallback').hidden = true;
})();
