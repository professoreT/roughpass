(() => {
  const get = id => document.getElementById(id);
  const colors = {
    ink: '#182338',
    teal: '#00665f',
    mint: '#87cec4',
    lime: '#d9f77a',
    violet: '#6537a8',
  };

  function updateStatus(id, message) {
    const status = get(id);
    if (status.textContent !== message) status.textContent = message;
  }

  function setUpCurve() {
    const height = get('node-height');
    const handle = get('handle-length');
    const angle = get('handle-angle');
    const join = get('node-join');
    const canvas = get('curve-view');
    const ctx = canvas.getContext('2d');

    function render() {
      const offset = Number(height.value);
      const length = Number(handle.value);
      const degrees = Number(angle.value);
      const radians = degrees * Math.PI / 180;
      const smooth = join.value === 'smooth';
      const node = {x: 240, y: 116 - offset};
      const dx = length * Math.cos(radians);
      const dy = length * Math.sin(radians);
      const right = {x: node.x + dx, y: node.y - dy};
      const left = smooth ? {x: node.x - dx, y: node.y + dy} : {x: node.x - 21, y: node.y + 58};

      const heightText = offset ? `${Math.abs(offset)} ${offset < 0 ? 'down' : 'up'}` : 'Centered';
      const angleDirection = degrees < 0 ? 'down' : 'up';
      const angleText = degrees ? `${Math.abs(degrees)}° ${angleDirection}` : 'Horizontal';
      get('node-height-value').textContent = heightText;
      get('handle-length-value').textContent = String(length);
      get('handle-angle-value').textContent = angleText;
      height.setAttribute('aria-valuetext', offset ? `${Math.abs(offset)} units ${offset < 0 ? 'below' : 'above'} center` : 'Centered');
      angle.setAttribute('aria-valuetext', degrees ? `${Math.abs(degrees)} degrees ${angleDirection}` : 'Horizontal');
      updateStatus('curve-result', smooth
        ? 'Smooth join. Both handles lie on one line, so the curve keeps its direction as it crosses the square.'
        : 'Corner join. The left handle stays in place as you turn the right handle. The curve changes direction at the square.');

      if (!ctx) return;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const start = {x: 50, y: 163};
      const end = {x: 430, y: 70};
      ctx.beginPath();
      ctx.moveTo(start.x, start.y);
      ctx.bezierCurveTo(105, 177, left.x, left.y, node.x, node.y);
      ctx.bezierCurveTo(right.x, right.y, 369, 76, end.x, end.y);
      ctx.lineWidth = 5;
      ctx.lineCap = 'round';
      ctx.strokeStyle = colors.teal;
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(left.x, left.y);
      ctx.lineTo(node.x, node.y);
      ctx.lineTo(right.x, right.y);
      ctx.lineWidth = 2;
      ctx.strokeStyle = colors.violet;
      ctx.stroke();
      for (const point of [left, right]) {
        ctx.beginPath();
        ctx.arc(point.x, point.y, 5, 0, Math.PI * 2);
        ctx.fillStyle = colors.violet;
        ctx.fill();
      }
      ctx.fillStyle = colors.ink;
      for (const point of [start, end]) ctx.fillRect(point.x - 3, point.y - 3, 6, 6);
      ctx.fillRect(node.x - 6, node.y - 6, 12, 12);
    }

    for (const input of [height, handle, angle]) input.addEventListener('input', render);
    join.addEventListener('change', render);
    get('curve-panel').hidden = false;
    render();
  }

  function setUpDepth() {
    const order = get('smoke-order');
    const clip = get('clip-shadow');
    const showPath = get('show-open-fill');
    const tree = get('vector-layer-tree');
    const canvas = get('hierarchy-view');
    const ctx = canvas.getContext('2d');

    const facePath = new Path2D('M240 60 C288 60 322 85 321 131 C320 164 305 192 284 211 C269 224 252 239 240 243 C221 243 199 224 183 204 C163 180 151 150 156 119 C161 83 201 60 240 60 Z');
    const ribbonStart = [76, 188];
    const ribbonEnd = [70, 223];
    const ribbonPath = new Path2D(`M${ribbonStart.join(' ')} C116 188 141 207 181 218 C218 234 253 219 283 203 C324 181 358 186 391 160 C385 189 356 219 319 233 C265 253 223 267 168 257 C123 250 94 229 ${ribbonEnd.join(' ')}`);
    const backDrift = new Path2D('M46 152 C84 171 132 128 132 89 C131 68 110 52 85 53 C140 12 200 17 245 41 C290 32 356 52 381 92 C399 124 396 144 422 159 C394 158 370 142 352 117 C309 121 265 108 228 107 C180 106 160 124 133 155 C103 180 72 178 46 152');
    const backWisp = new Path2D('M394 83 C425 90 451 76 449 56 C467 78 447 101 423 113 C403 123 416 150 447 150 C406 165 368 134 379 108');
    const shadowPath = new Path2D('M257 69 C288 95 283 126 266 151 C250 177 255 205 244 232 C277 241 326 232 349 192 C370 152 366 113 337 84 C313 63 279 54 257 69');
    const frontWisp = new Path2D('M155 248 C206 274 268 270 311 250 C342 236 370 234 399 244 C370 247 348 269 320 275 C254 295 197 289 155 248');
    const eyeSockets = new Path2D('M175 126 C198 112 217 118 228 131 C214 148 193 153 184 144 C179 139 176 133 175 126 Z M251 131 C262 118 284 111 303 126 C301 139 292 151 277 151 C266 150 256 142 251 131 Z');
    const eyeGlints = new Path2D('M184 134 C197 127 209 128 217 135 C204 140 194 143 184 134 Z M262 135 C272 127 286 126 295 133 C285 141 274 141 262 135 Z');
    const nose = new Path2D('M243 130 C239 150 226 164 230 172 C233 177 243 176 249 172 C243 180 231 181 225 172 C224 161 236 151 243 130');
    const mouth = new Path2D('M217 193 C228 185 243 185 257 195 C242 192 228 195 217 193');

    function fill(path, color) {
      ctx.fillStyle = color;
      ctx.fill(path);
    }

    const front = {name: 'Smoke — Front', kind: 'Group', children: [
      {name: 'Front ribbon', kind: 'Open filled path', draw: () => fill(ribbonPath, '#91c5bf')},
      {name: 'Low wisp', kind: 'Open filled path', draw: () => fill(frontWisp, '#559e98')},
    ]};
    const back = {name: 'Smoke — Back', kind: 'Group', children: [
      {name: 'High wisp', kind: 'Open filled path', draw: () => fill(backWisp, '#67709d')},
      {name: 'Distant drift', kind: 'Open filled path', draw: () => fill(backDrift, '#404d70')},
    ]};
    const eyes = {name: 'Face — Eyes and details', kind: 'Group', children: [
      {name: 'Eye glints', kind: 'Filled curves', draw: () => fill(eyeGlints, '#dbf8c8')},
      {name: 'Eye sockets', kind: 'Filled curves', draw: () => fill(eyeSockets, '#20263d')},
      {name: 'Nose and mouth', kind: 'Filled curves', draw: () => {
        fill(nose, '#596c86');
        fill(mouth, '#435470');
      }},
    ]};
    const shadow = {name: 'Face — Shadow', kind: 'Filled curve', draw: () => fill(shadowPath, '#697c9d')};

    // The panel lists front to back. Canvas paints that same tree in reverse.
    function drawStack(layers) {
      for (const layer of [...layers].reverse()) {
        layer.draw?.();
        if (!layer.children) continue;
        if (layer.clipTo) {
          ctx.save();
          ctx.clip(layer.clipTo);
        }
        drawStack(layer.children);
        if (layer.clipTo) ctx.restore();
      }
    }

    function layerList(layers) {
      const list = document.createElement('ol');
      list.className = 'vector-layer-tree';
      list.setAttribute('role', 'list');
      for (const layer of layers) {
        const item = document.createElement('li');
        const row = document.createElement('div');
        row.className = 'vector-layer-row';
        const name = document.createElement('span');
        name.textContent = layer.name;
        const kind = document.createElement('span');
        kind.className = 'vector-layer-kind';
        kind.textContent = layer.kind;
        row.append(name, kind);
        item.append(row);
        if (layer.children) item.append(layerList(layer.children));
        list.append(item);
      }
      return list;
    }

    function drawOpenPath() {
      ctx.save();
      ctx.lineWidth = 2;
      ctx.strokeStyle = '#f7ffe9';
      ctx.stroke(ribbonPath);
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.moveTo(...ribbonStart);
      ctx.lineTo(...ribbonEnd);
      ctx.stroke();
      ctx.fillStyle = '#f7ffe9';
      for (const [x, y] of [ribbonStart, ribbonEnd]) {
        ctx.beginPath();
        ctx.arc(x, y, 4, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    function render() {
      const base = {name: 'Face — Base', kind: clip.checked ? 'Clipping shape' : 'Filled shape', draw: () => fill(facePath, '#adc7d0')};
      if (clip.checked) {
        base.children = [{...shadow, kind: 'Clipped child'}];
        base.clipTo = facePath;
      }
      const baseLayers = clip.checked ? [base] : [shadow, base];
      const face = {name: 'Face', kind: 'Group', children: order.value === 'covered'
        ? [...baseLayers, eyes]
        : [eyes, ...baseLayers]};
      const layers = order.value === 'behind' ? [face, front, back] : [front, face, back];
      const stack = [{name: 'Smoky Face', kind: 'Group', children: layers}];
      tree.replaceChildren(layerList(stack));
      get('open-fill-legend').hidden = !showPath.checked;

      const stackText = {
        layered: 'The front ribbon covers part of the chin. The back smoke stays behind the head.',
        behind: 'The face now covers the front ribbon. More of the chin is visible.',
        covered: 'The face base covers the eyes and details, even though their group is still in the file.',
      }[order.value];
      const clipText = clip.checked ? 'The shadow stops at the face edge.' : 'The shadow extends past the face edge.';
      const pathText = showPath.checked ? ' The ribbon’s endpoints are separate. The fill spans the gap.' : '';
      updateStatus('hierarchy-result', `${stackText} ${clipText}${pathText}`);

      if (!ctx) return;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = '#141d30';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      drawStack(stack);
      if (showPath.checked) drawOpenPath();
    }

    for (const control of [order, clip, showPath]) control.addEventListener('change', render);
    get('hierarchy-panel').hidden = false;
    render();
  }

  function setUpBooleans() {
    const operation = get('boolean-operation');
    const frontShape = get('front-shape');
    const inputs = get('boolean-input');
    const output = get('boolean-output');
    const inputsCtx = inputs.getContext('2d');
    const resultCtx = output.getContext('2d');
    const shapes = {
      A: {name: 'rectangle', color: colors.mint, textColor: colors.ink, label: [113, 104]},
      B: {name: 'circle', color: colors.violet, textColor: '#ffffff', label: [260, 104]},
    };

    function trace(ctx, shape) {
      ctx.beginPath();
      if (shape === 'A') ctx.rect(64, 51, 168, 106);
      else ctx.arc(225, 104, 62, 0, Math.PI * 2);
    }

    function fillShape(ctx, shape, color) {
      trace(ctx, shape);
      ctx.fillStyle = color;
      ctx.fill();
    }

    function render() {
      const front = frontShape.value;
      const back = front === 'B' ? 'A' : 'B';
      updateStatus('boolean-result', `${front} (${shapes[front].name}) is in front. ` + {
        add: 'Add joins both filled areas into one shape. Swapping their order keeps the same outline.',
        subtract: `Subtract cuts ${front} out of ${back}. Swap their order to cut ${back} out of ${front} instead.`,
        intersect: 'Intersect keeps only the overlap. Swapping their order keeps the same outline.',
      }[operation.value]);

      if (inputsCtx) {
        inputsCtx.clearRect(0, 0, inputs.width, inputs.height);
        for (const letter of [back, front]) {
          const shape = shapes[letter];
          fillShape(inputsCtx, letter, shape.color);
          inputsCtx.strokeStyle = colors.ink;
          inputsCtx.lineWidth = 2;
          inputsCtx.stroke();
        }
        inputsCtx.font = '700 20px system-ui, sans-serif';
        inputsCtx.textAlign = 'center';
        inputsCtx.textBaseline = 'middle';
        for (const letter of [back, front]) {
          inputsCtx.fillStyle = shapes[letter].textColor;
          inputsCtx.fillText(letter, ...shapes[letter].label);
        }
      }

      if (!resultCtx) return;
      resultCtx.clearRect(0, 0, output.width, output.height);
      resultCtx.save();
      if (operation.value === 'intersect') {
        trace(resultCtx, back);
        resultCtx.clip();
        fillShape(resultCtx, front, colors.teal);
      } else {
        fillShape(resultCtx, back, colors.teal);
        if (operation.value === 'subtract') resultCtx.globalCompositeOperation = 'destination-out';
        fillShape(resultCtx, front, colors.teal);
      }
      resultCtx.restore();
    }

    for (const select of [operation, frontShape]) select.addEventListener('change', render);
    get('boolean-panel').hidden = false;
    render();
  }

  get('vector-tiers').hidden = false;
  setUpCurve();
  setUpDepth();
  setUpBooleans();
})();
