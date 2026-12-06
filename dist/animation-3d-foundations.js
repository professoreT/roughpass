(() => {
  const get = id => document.getElementById(id);
  const ink = '#182338';
  const guide = '#65788d';
  const accent = '#6537a8';
  const grid = '#d6deea';
  const axisNames = ['X', 'Y', 'Z'];

  function diagram(id, origin, unit) {
    const canvas = get(id);
    const ctx = canvas.getContext('2d');
    canvas.hidden = !ctx;
    const project = ([x, y, z]) => [
      origin[0] + (.866 * x + .5 * y) * unit,
      origin[1] - (-.22 * x + .381 * y + .898 * z) * unit,
    ];
    return {canvas, ctx, project};
  }

  function trace(ctx, points) {
    ctx.beginPath();
    ctx.moveTo(...points[0]);
    for (const point of points.slice(1)) ctx.lineTo(...point);
  }

  function line(ctx, points, color, width = 1.5, dashed = false) {
    trace(ctx, points);
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.setLineDash(dashed ? [6, 5] : []);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  function fillFace(ctx, points, fill) {
    trace(ctx, points);
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
  }

  function dot(ctx, point, radius, fill) {
    ctx.beginPath();
    ctx.arc(...point, radius, 0, Math.PI * 2);
    ctx.fillStyle = fill;
    ctx.fill();
  }

  function clear({canvas, ctx}) {
    ctx.fillStyle = '#f4f6fa';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
  }

  function choices(selector, onChange) {
    const buttons = [...document.querySelectorAll(selector)];
    for (const button of buttons) {
      button.addEventListener('click', () => {
        for (const candidate of buttons) candidate.setAttribute('aria-pressed', String(candidate === button));
        onChange(button);
      });
    }
  }

  const cuff = diagram('mesh-diagram', [266, 128], 75);
  const cuffRings = [-2.5, -1.5, -.4, .72, 2.15].map((x, index) => {
    const radius = [1.1, 1.1, .91, .91, 1.08][index];
    return Array.from({length: 8}, (_, i) => {
      const angle = i * Math.PI / 4;
      return [x, Math.cos(angle) * radius, Math.sin(angle) * radius];
    });
  });
  const next = i => (i + 1) % 8;
  const facesCamera = angle => -.778 * Math.cos(angle) + .44 * Math.sin(angle) > 0;
  const cuffFaces = cuffRings.slice(0, -1).flatMap((ring, band) => ring.map((_, side) => {
    const points = [ring[side], cuffRings[band + 1][side], cuffRings[band + 1][next(side)], ring[next(side)]];
    const depth = points.reduce((sum, [x, y, z]) => sum + .449 * x - .778 * y + .44 * z, 0);
    return {screen: points.map(cuff.project), depth, band, side, front: facesCamera((side + .5) * Math.PI / 4)};
  })).sort((a, b) => a.depth - b.depth);
  const meshNotes = {
    vertex: 'Vertex. One corner point on the cuff. Its XYZ position determines where the connected edges meet.',
    edge: 'Edge. Two corners joined by a line. This edge is shared by the faces on either side of it.',
    face: 'Face. This quad is one four-sided surface patch. Neighboring faces share its edges.',
    loop: 'Edge loop. Eight connected edges go around one cross-section. Moving this loop can change the cuff’s profile.',
    ring: 'Edge ring. Eight separate edges bridge the same two loops. A loop cut places a new cross-section across these edges.',
  };

  function drawCuff(feature) {
    get('mesh-readout').textContent = meshNotes[feature];
    if (!cuff.ctx) return;
    clear(cuff);
    const {ctx, project} = cuff;
    const loopPoint = side => project(cuffRings[2][side]);
    const outerPoint = side => project(cuffRings[3][side]);
    for (const face of cuffFaces) {
      const {screen, band, side, front} = face;
      const selectedFace = feature === 'face' && band === 2 && side === 3;
      const fill = selectedFace ? '#d6c3f3' : (front ? (band % 2 ? '#dfeee9' : '#e8f4ef') : '#b8cadd');
      fillFace(ctx, screen, fill);
      line(ctx, [...screen, screen[0]], selectedFace ? accent : guide, selectedFace ? 3.5 : 1.4);
    }
    if (feature === 'vertex') dot(ctx, loopPoint(3), 7, accent);
    if (feature === 'edge') line(ctx, [loopPoint(3), loopPoint(4)], accent, 5);
    if (feature === 'loop' || feature === 'ring') {
      for (let side = 0; side < 8; side++) {
        const end = feature === 'loop' ? loopPoint(next(side)) : outerPoint(side);
        const angle = (side + (feature === 'loop' ? .5 : 0)) * Math.PI / 4;
        line(ctx, [loopPoint(side), end], accent, 4, !facesCamera(angle));
      }
    }
  }
  choices('[data-mesh]', button => drawCuff(button.dataset.mesh));
  drawCuff('vertex');
  get('mesh-controls').hidden = false;

  const plate = diagram('polygon-diagram', [263, 139], 88);
  const plateCorners = [
    [-2, -.7], [-1.5, -1.2], [1.5, -1.2], [2, -.7],
    [2, .7], [1.5, 1.2], [-1.5, 1.2], [-2, .7],
  ];
  const quadFaces = [[0, 1, 6, 7], [1, 2, 5, 6], [2, 3, 4, 5]];
  function triangulate(face) {
    return face.slice(1, -1).map((vertex, i) => [face[0], vertex, face[i + 2]]);
  }
  const plateFaces = {
    tris: triangulate([0, 1, 2, 3, 4, 5, 6, 7]),
    quads: quadFaces,
    ngon: [[0, 1, 2, 3, 4, 5, 6, 7]],
  };
  const faceNames = {tris: 'tris', quads: 'quads', ngon: 'eight-sided n-gon'};
  const showTriangles = get('polygon-triangulate');
  const lift = get('polygon-lift');
  let topology = 'ngon';

  function drawPlate() {
    const faces = plateFaces[topology];
    const lifted = lift.checked;
    const reveal = showTriangles.checked;
    const triangleCount = faces.reduce((count, face) => count + face.length - 2, 0);
    const diagonalNote = topology === 'tris'
      ? ' All triangle edges are already visible.'
      : ' Dashed lines show one possible triangulation.';
    get('polygon-readout').textContent = faces.length + ' ' + faceNames[topology] + '. Renders as ' + triangleCount + ' triangles.'
      + (lifted ? ' The triangles touching the raised corner tilt.' : ' Flat plate.')
      + (reveal ? diagonalNote : '');
    if (!plate.ctx) return;
    clear(plate);
    const {ctx, project} = plate;
    const points = plateCorners.map(([x, y], i) => project([x, y, i === 4 && lifted ? .82 : 0]));
    const pointAt = i => points[i];
    const colors = ['#daf0e8', '#e9e0f6', '#e7eefa'];
    for (const [index, face] of faces.entries()) {
      for (const triangle of triangulate(face)) {
        fillFace(ctx, triangle.map(pointAt), lifted && triangle.includes(4) ? '#b7a0d7' : colors[index % colors.length]);
      }
    }
    for (const face of faces) {
      const screen = face.map(pointAt);
      line(ctx, [...screen, screen[0]], ink, 2.5);
      if (reveal) {
        for (const i of face.slice(2, -1)) line(ctx, [pointAt(face[0]), pointAt(i)], accent, 2.5, true);
      }
    }
    if (lifted) {
      line(ctx, [project([...plateCorners[4], 0]), points[4]], accent, 2.5, true);
      dot(ctx, points[4], 7, accent);
    }
  }
  choices('[data-poly]', button => {
    topology = button.dataset.poly;
    drawPlate();
  });
  for (const control of [showTriangles, lift]) control.addEventListener('change', drawPlate);
  drawPlate();
  get('polygon-controls').hidden = false;

  const budgetCanvas = get('budget-diagram');
  const budget = {canvas: budgetCanvas, ctx: budgetCanvas.getContext('2d')};

  function drawBudget(sides) {
    const wall = 2 * sides;
    const caps = 2 * (sides - 2);
    get('budget-readout').textContent = `${sides} sides. ${wall + caps} triangles total (${wall} on the wall and ${caps} across both caps).`;
    if (!budget.ctx) return;
    clear(budget);
    const {ctx, canvas} = budget;
    const outlines = [[canvas.width / 4, 55], [canvas.width * 3 / 4, 16]];
    for (const [centerX, radius] of outlines) {
      const points = Array.from({length: sides}, (_, index) => {
        const angle = index * 2 * Math.PI / sides - Math.PI / 2;
        return [centerX + radius * Math.cos(angle), canvas.height / 2 + radius * Math.sin(angle)];
      });
      fillFace(ctx, points, '#d6c3f3');
      line(ctx, [...points, points[0]], ink, 2.5);
    }
  }
  if (budget.ctx) {
    choices('[data-budget-sides]', button => drawBudget(Number(button.dataset.budgetSides)));
    drawBudget(8);
    get('budget-controls').hidden = false;
    get('budget-text').hidden = true;
  }

  const axisChart = diagram('axes-diagram', [210, 145], 29);
  const app = get('axes-app');
  const sliders = axisNames.map(axis => get('axes-' + axis.toLowerCase()));
  const axisColors = ['#a31e40', '#066644', '#254fa9'];
  const xyz = {
    blender: {name: 'Blender', up: 'Z', basis: [[1, 0, 0], [0, 1, 0], [0, 0, 1]]},
    unity: {name: 'Unity', up: 'Y', basis: [[1, 0, 0], [0, 0, 1], [0, 1, 0]]},
    unreal: {name: 'Unreal Engine', up: 'Z', basis: [[0, 1, 0], [1, 0, 0], [0, 0, 1]]},
    godot: {name: 'Godot', up: 'Y', basis: [[1, 0, 0], [0, 0, 1], [0, -1, 0]]},
  };

  function arrow(ctx, from, to, color) {
    line(ctx, [from, to], color, 2.5);
    const angle = Math.atan2(to[1] - from[1], to[0] - from[0]);
    const end = offset => [to[0] - 11 * Math.cos(angle + offset), to[1] - 11 * Math.sin(angle + offset)];
    fillFace(ctx, [to, end(-.4), end(.4)], color);
  }

  function drawAxes() {
    const system = xyz[app.value];
    const position = sliders.map((control, i) => {
      const value = Number(control.value);
      control.setAttribute('aria-valuetext', String(value));
      get('axes-' + axisNames[i].toLowerCase() + '-value').textContent = value;
      return value;
    });
    const world = [0, 0, 0];
    const path = [world.slice()];
    for (const [axis, amount] of position.entries()) {
      system.basis[axis].forEach((direction, i) => { world[i] += direction * amount; });
      path.push(world.slice());
    }
    const directions = [['right', 'left'], ['deeper into the view', 'toward the viewer'], ['up', 'down']];
    const moves = world.flatMap((amount, i) => amount ? [Math.abs(amount) + ' ' + directions[i][amount < 0 ? 1 : 0]] : []);
    const label = system.name + ' (' + position.join(', ') + '). ';
    get('axes-readout').textContent = label + system.up + ' is up. '
      + (moves.length ? moves.join(', ') + ' from the origin.' : 'The marker is at the origin.');
    if (!axisChart.ctx) return;
    clear(axisChart);
    const {ctx, project} = axisChart;
    for (let n = -3; n <= 3; n++) {
      line(ctx, [[-3, n, 0], [3, n, 0]].map(project), grid);
      line(ctx, [[n, -3, 0], [n, 3, 0]].map(project), grid);
    }
    const origin = project([0, 0, 0]);
    ctx.font = 'bold 22px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const [i, vector] of system.basis.entries()) {
      const color = axisColors[i];
      const toward = distance => project(vector.map(value => value * distance));
      line(ctx, [toward(-3.2), origin], color, 1.8, true);
      arrow(ctx, origin, toward(3.1), color);
      ctx.fillStyle = color;
      ctx.fillText('+' + axisNames[i], ...toward(3.6));
    }
    dot(ctx, origin, 4, ink);
    line(ctx, path.map(project), ink, 2.5, true);
    const point = project(world);
    dot(ctx, point, 10, '#ffffff');
    dot(ctx, point, 6.5, accent);
  }

  app.addEventListener('change', drawAxes);
  for (const slider of sliders) slider.addEventListener('input', drawAxes);
  function setPosition(axis, distance = 0) {
    for (const [i, slider] of sliders.entries()) {
      slider.value = axisNames[i] === axis ? distance : 0;
    }
    drawAxes();
  }

  get('axes-try-z').addEventListener('click', () => setPosition('Z', 2));
  get('axes-move-up').addEventListener('click', () => setPosition(xyz[app.value].up, 2));
  get('axes-reset').addEventListener('click', () => setPosition());
  drawAxes();
  get('axes-controls').hidden = false;
})();
