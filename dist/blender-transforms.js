(() => {
  const get = id => document.getElementById(id);
  const lab = get('transform-lab');
  const view = get('transform-view');
  const useKeys = get('transform-enter');
  const exitKeys = get('transform-exit');
  const canvas = get('transform-canvas');
  const ctx = canvas.getContext('2d');
  const amount = get('transform-amount');
  const applyButton = get('transform-apply');
  const cancelButton = get('transform-cancel');
  const undoButton = get('transform-undo');
  const commands = [...lab.querySelectorAll('[data-transform]')];
  const axes = [...lab.querySelectorAll('[data-transform-axis]')];
  const axesIndex = {x: 0, y: 1, z: 2};
  const command = {
    g: {name: 'Move', label: 'Distance in units', unit: ' units'},
    r: {name: 'Rotate', label: 'Angle in degrees', unit: '°'},
    s: {name: 'Scale', label: 'Scale factor', unit: '×'},
  };
  const start = {
    location: [0, 0, 0],
    points: [[-.9, -.65, -.55], [.9, -.65, -.55], [.9, .65, -.55], [-.9, .65, -.55],
      [-.9, -.65, .55], [.9, -.65, .55], [.9, .65, .55], [-.9, .65, .55]],
  };
  const faces = [
    {indices: [0, 1, 2, 3], color: '#c2d2dd'}, {indices: [4, 5, 6, 7], color: '#e3f3ea'},
    {indices: [0, 1, 5, 4], color: '#92beba'}, {indices: [1, 2, 6, 5], color: '#c6b6e5'},
    {indices: [2, 3, 7, 6], color: '#92beba'}, {indices: [3, 0, 4, 7], color: '#c6b6e5'},
  ];
  const axisColors = ['#a31e40', '#066644', '#254fa9'];
  const history = [];
  let saved = start;
  let pending = null;

  function transform(value) {
    const {key, axis} = pending;
    const index = axesIndex[axis];
    if (key === 'g') {
      return {location: saved.location.map((coordinate, i) => coordinate + (i === index ? value : 0)), points: saved.points};
    }
    if (key === 's') {
      const points = saved.points.map(point => point.map((coordinate, i) => axis === 'all' || i === index ? coordinate * value : coordinate));
      return {location: saved.location, points};
    }

    const radians = value * Math.PI / 180;
    const cosine = Math.cos(radians);
    const sine = Math.sin(radians);
    const a = (index + 1) % 3;
    const b = (index + 2) % 3;
    const points = saved.points.map(point => {
      const rotated = [...point];
      rotated[a] = point[a] * cosine - point[b] * sine;
      rotated[b] = point[a] * sine + point[b] * cosine;
      return rotated;
    });
    return {location: saved.location, points};
  }

  function draw({location, points}) {
    if (!ctx) return;
    const {width, height} = canvas;
    const world = points.map(point => point.map((coordinate, i) => coordinate + location[i]));
    const flatten = ([x, y, z]) => [.866 * x + .5 * y, .22 * x - .381 * y - .898 * z];
    const flat = world.map(flatten);
    const xExtent = Math.max(1, ...flat.map(([x]) => Math.abs(x)));
    const yExtent = Math.max(1, ...flat.map(([, y]) => Math.abs(y)));
    const scale = Math.min(48, (width / 2 - 24) / xExtent, (height / 2 - 24) / yExtent);
    const project = point => {
      const [x, y] = flatten(point);
      return [width / 2 + x * scale, height / 2 + y * scale];
    };

    ctx.fillStyle = '#f4f6fa';
    ctx.fillRect(0, 0, width, height);
    ctx.lineJoin = 'round';
    ctx.font = 'bold 15px system-ui, sans-serif';
    for (const [axis, index] of Object.entries(axesIndex)) {
      const endpoint = amount => [0, 1, 2].map(i => i === index ? amount : 0);
      const from = project(endpoint(-2.4));
      const to = project(endpoint(2.4));
      ctx.beginPath();
      ctx.moveTo(...from);
      ctx.lineTo(...to);
      ctx.strokeStyle = axisColors[index];
      ctx.lineWidth = pending?.axis === axis ? 3 : 1.5;
      ctx.stroke();
      ctx.fillStyle = axisColors[index];
      ctx.fillText(axis.toUpperCase(), to[0] + 6, to[1] - 5);
    }

    const depth = ([x, y, z]) => .449 * x - .778 * y + .44 * z;
    const ordered = faces.map(face => {
      const vertices = face.indices.map(index => world[index]);
      return {...face, vertices, depth: vertices.reduce((sum, point) => sum + depth(point), 0)};
    }).sort((a, b) => a.depth - b.depth);
    for (const face of ordered) {
      const [first, ...rest] = face.vertices.map(project);
      ctx.beginPath();
      ctx.moveTo(...first);
      for (const point of rest) ctx.lineTo(...point);
      ctx.closePath();
      ctx.fillStyle = face.color;
      ctx.fill();
      ctx.strokeStyle = '#182338';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  }

  function preview() {
    if (!pending?.axis || !/^-?(?:\d+[.,]?\d*|[.,]\d+)$/.test(amount.value.trim())) return null;
    const value = Number(amount.value.replace(',', '.'));
    const next = transform(value);
    if (!next.location.every(Number.isFinite) || !next.points.every(point => point.every(Number.isFinite))) return null;
    return {shape: next, value};
  }

  function describe(edit, value) {
    const axis = edit.axis === 'all' ? 'all axes' : edit.axis.toUpperCase();
    return `${command[edit.key].name} on ${axis} by ${value}${command[edit.key].unit}`;
  }

  function render(message) {
    const change = preview();
    const shape = change?.shape ?? saved;
    for (const button of commands) button.setAttribute('aria-pressed', String(button.dataset.transform === pending?.key));
    for (const button of axes) {
      const axis = button.dataset.transformAxis;
      button.disabled = !pending || (axis === 'all' && pending.key !== 's');
      button.setAttribute('aria-pressed', String(axis === pending?.axis));
    }
    amount.disabled = !pending;
    applyButton.disabled = !change;
    cancelButton.disabled = !pending;
    undoButton.disabled = Boolean(pending) || !history.length;
    get('transform-amount-label').textContent = pending ? command[pending.key].label : 'Amount';
    const location = shape.location.map((value, i) => 'XYZ'[i] + ' ' + Number(value.toFixed(2))).join(' · ');
    get('transform-location').textContent = 'Location · ' + location;

    let hint = 'Ready. Choose Move, Rotate, or Scale.';
    if (change) hint = `Preview. ${describe(pending, change.value)}. Apply or cancel.`;
    else if (pending) hint = pending.axis ? `Enter ${command[pending.key].label.toLowerCase()} as a number.` : 'Choose X, Y, or Z.';
    const status = get('transform-status');
    const text = message ?? hint;
    if (status.textContent !== text) status.textContent = text;
    draw(shape);
  }

  function begin(key) {
    pending = {key, axis: key === 's' ? 'all' : null};
    amount.value = '';
    render();
  }

  function constrain(axis) {
    if (!pending || (axis === 'all' && pending.key !== 's')) return;
    pending.axis = axis;
    render();
  }

  function finish(message) {
    if ([amount, applyButton, cancelButton].includes(document.activeElement)) {
      const commandButton = commands.find(button => button.dataset.transform === pending?.key);
      (commandButton ?? useKeys).focus({preventScroll: true});
    }
    pending = null;
    amount.value = '';
    render(message);
  }

  function apply() {
    const change = preview();
    if (!change) return;
    history.push(saved);
    saved = change.shape;
    finish(`Applied. ${describe(pending, change.value)}.`);
  }

  function undo() {
    if (pending || !history.length) return;
    saved = history.pop();
    if (!history.length && document.activeElement === undoButton) useKeys.focus({preventScroll: true});
    render('Undid the last transform.');
  }

  for (const button of commands) button.addEventListener('click', () => begin(button.dataset.transform));
  for (const button of axes) button.addEventListener('click', () => constrain(button.dataset.transformAxis));
  amount.addEventListener('input', () => render());
  applyButton.addEventListener('click', apply);
  cancelButton.addEventListener('click', () => finish('Canceled. The last confirmed shape is restored.'));
  undoButton.addEventListener('click', undo);
  get('transform-reset').addEventListener('click', () => {
    saved = start;
    history.length = 0;
    finish('Reset. The block is back at the origin.');
  });

  function handleCompletion(event) {
    if (!pending) return;
    if (event.key === 'Enter') apply();
    else if (event.key === 'Escape') finish('Canceled. The last confirmed shape is restored.');
    else return;
    event.preventDefault();
  }

  amount.addEventListener('keydown', handleCompletion);
  useKeys.addEventListener('click', () => view.focus({preventScroll: true}));
  view.addEventListener('click', event => {
    if (event.target !== exitKeys) view.focus({preventScroll: true});
  });
  view.addEventListener('focusin', () => {
    useKeys.setAttribute('aria-pressed', 'true');
    exitKeys.hidden = false;
  });
  view.addEventListener('focusout', event => {
    if (view.contains(event.relatedTarget)) return;
    useKeys.setAttribute('aria-pressed', 'false');
    exitKeys.hidden = true;
  });
  function leaveKeys() {
    if (pending) finish('Canceled. The last confirmed shape is restored.');
    useKeys.focus({preventScroll: true});
  }
  exitKeys.addEventListener('click', leaveKeys);
  view.addEventListener('keydown', event => {
    if (event.isComposing || event.altKey || event.repeat) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      leaveKeys();
      return;
    }
    if (event.target !== view) return;
    const key = event.key.toLowerCase();
    if (event.ctrlKey || event.metaKey) {
      if (key === 'z' && !event.shiftKey && !pending && history.length) {
        event.preventDefault();
        undo();
      }
      return;
    }
    if (Object.hasOwn(command, key)) begin(key);
    else if (pending && Object.hasOwn(axesIndex, key)) constrain(key);
    else if (pending && (/^[0-9.,-]$/.test(key) || key === 'backspace')) {
      amount.value = key === 'backspace' ? amount.value.slice(0, -1) : (amount.value + key).slice(0, amount.maxLength);
      render();
    } else {
      handleCompletion(event);
      return;
    }
    event.preventDefault();
  });

  canvas.hidden = !ctx;
  render();
  lab.hidden = false;
})();
