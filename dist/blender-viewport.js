(() => {
  const get = id => document.getElementById(id);
  const canvas = get('viewport-study');
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const shading = get('viewport-shading');
  const xray = get('viewport-xray');
  const select = get('viewport-select');
  const result = get('viewport-result');
  const front = [[124, 61], [356, 61], [356, 193], [124, 193]];
  const back = [[160, 82], [320, 82], [320, 172], [160, 172]];
  const descriptions = {
    solid: 'Solid shading shows the form without its material.',
    wireframe: 'Wireframe reveals the front and back edges of the mesh.',
    material: 'Material Preview shows the surface color and pattern under preview lighting.',
    rendered: 'This Rendered illustration adds the scene’s directional light and cast shadow.',
  };
  let selected = false;

  function trace(points, closed = false) {
    ctx.beginPath();
    ctx.moveTo(...points[0]);
    for (const point of points.slice(1)) ctx.lineTo(...point);
    if (closed) ctx.closePath();
  }

  function points(vertices, chosen) {
    for (const [x, y] of vertices) {
      ctx.beginPath();
      ctx.arc(x, y, chosen ? 6 : 4, 0, 2 * Math.PI);
      ctx.fillStyle = chosen ? '#ffe36b' : '#f4f6fa';
      ctx.fill();
      ctx.strokeStyle = '#182338';
      ctx.stroke();
    }
  }

  function render() {
    const mode = shading.value;
    const solid = mode === 'solid';
    const through = solid && xray.checked;
    const showBack = through || mode === 'wireframe';
    const showMaterial = mode === 'material' || mode === 'rendered';
    xray.disabled = !solid;
    select.disabled = !solid;
    ctx.fillStyle = mode === 'rendered' ? '#ced9e7' : '#f4f6fa';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.lineWidth = 2;

    if (mode === 'rendered') {
      trace([[124, 193], [356, 193], [437, 219], [199, 219]], true);
      ctx.fillStyle = '#75889f';
      ctx.fill();
    }

    trace(front, true);
    if (mode !== 'wireframe') {
      ctx.fillStyle = showMaterial ? '#4d9687' : through ? '#dce8ed' : '#b8c9d6';
      ctx.fill();
    }
    ctx.strokeStyle = '#182338';
    ctx.stroke();
    if (showMaterial) {
      ctx.fillStyle = mode === 'rendered' ? '#28685f' : '#357365';
      ctx.fillRect(145, 108, 190, 13);
      ctx.fillRect(145, 133, 190, 13);
    }
    if (showBack) {
      ctx.strokeStyle = '#4d5b70';
      ctx.setLineDash([5, 4]);
      trace(back, true);
      ctx.stroke();
      for (const [index, vertex] of front.entries()) {
        trace([vertex, back[index]]);
        ctx.stroke();
      }
      ctx.setLineDash([]);
    }
    if (selected) {
      ctx.strokeStyle = '#6537a8';
      ctx.setLineDash([6, 4]);
      ctx.strokeRect(106, 45, 268, 165);
      ctx.setLineDash([]);
    }
    if (solid || mode === 'wireframe') points(front, selected);
    if (showBack) points(back, selected);

    if (selected) {
      result.textContent = through ? 'X-Ray on. The box selected four front and four hidden vertices.'
        : 'X-Ray off. The box selected four front vertices.';
    } else {
      const solidHint = through ? ' X-Ray reveals the hidden vertices.' : ' Try box selection to see which vertices the front face hides.';
      result.textContent = descriptions[mode] + (solid ? solidHint : ' Switch to Solid for the selection test.');
    }
  }

  for (const control of [shading, xray]) {
    control.addEventListener('change', () => {
      selected = false;
      render();
    });
  }
  select.addEventListener('click', () => {
    selected = true;
    render();
  });
  render();
  get('viewport-demo').hidden = false;
  get('viewport-fallback').hidden = true;
})();
