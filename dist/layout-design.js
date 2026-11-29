(() => {
  const byId = id => document.getElementById(id);
  const mode = byId('layout-mode');
  const placement = byId('foreground-placement');
  const silhouette = byId('layout-silhouette');
  const play = byId('play-layout');
  const width = 640;
  const ink = '#182338';
  const foregroundHalf = 44;
  const poses = [
    {label: 'Start', x: 139},
    {label: 'Action', x: 320},
    {label: 'Finish', x: 502}
  ];
  const poseButtons = [...document.querySelectorAll('[data-pose]')];
  let poseIndex = 1;
  let timer = null;

  function box(ctx, x, y, w, h, fill) {
    ctx.fillStyle = fill;
    ctx.fillRect(x, y, w, h);
  }

  function stroke(ctx, points, color, weight) {
    ctx.beginPath();
    ctx.moveTo(...points[0]);
    for (const point of points.slice(1)) ctx.lineTo(...point);
    ctx.strokeStyle = color;
    ctx.lineWidth = weight;
    ctx.stroke();
  }

  function oval(ctx, x, y, rx, ry, fill) {
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.strokeStyle = ink;
    ctx.lineWidth = 4;
    ctx.stroke();
  }

  function drawRoom(ctx) {
    box(ctx, 0, 0, width, 360, '#dfebef');
    box(ctx, 0, 244, width, 116, '#d8d8ca');
    box(ctx, 415, 43, 133, 84, '#f4f6fa');
    stroke(ctx, [[416, 126], [546, 126]], '#8ca4ac', 4);
    stroke(ctx, [[0, 245], [width, 245]], '#8ca4ac', 3);
    for (const x of [60, 190, 470, 590]) stroke(ctx, [[x, 360], [320, 246]], '#b2b7a8', 2);
    box(ctx, 573, 166, 10, 86, '#4d5b70');
    oval(ctx, 568, 170, 19, 22, '#d9f77a');
  }

  function drawAbstractSpace(ctx) {
    box(ctx, 0, 0, width, 360, '#eae7f4');
    box(ctx, 0, 52, width, 31, '#c9c6df');
    box(ctx, 0, 250, width, 48, '#d9e8e4');
    for (const x of [90, 184, 278, 372, 466]) box(ctx, x, 174, 18, 70, '#c9c6df');
    oval(ctx, 567, 198, 30, 30, '#f4f6fa');
  }

  function drawCharacter(ctx, x, open) {
    stroke(ctx, [[x - 10, 241], [x - 30, 265]], ink, 12);
    stroke(ctx, [[x + 9, 241], [x + 25, 265]], ink, 12);
    oval(ctx, x, 210, open ? 21 : 30, 39, '#987ac0');
    oval(ctx, x + 5, 153, 27, 28, '#edc7ad');
    oval(ctx, x + 17, 151, 3, 3, ink);
    const hand = open ? [x + 56, 175] : [x + 26, 205];
    const arm = [[x + 9, 193], [x + 28, open ? 190 : 220], hand];
    stroke(ctx, arm, ink, 15);
    stroke(ctx, arm, '#edc7ad', 9);
    oval(ctx, hand[0], hand[1], 8, 8, '#d9f77a');
  }

  function drawShapes(ctx, x, open) {
    oval(ctx, x - 11, 200, open ? 24 : 34, 30, '#987ac0');
    oval(ctx, x + (open ? 50 : 15), open ? 177 : 198, 17, 17, '#d9f77a');
  }

  function drawLayout(canvas, pose, foreground, open) {
    const ctx = canvas.getContext('2d');
    const character = mode.value === 'character';
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    if (character) drawRoom(ctx);
    else drawAbstractSpace(ctx);

    ctx.setLineDash([8, 9]);
    stroke(ctx, poses.map(item => [item.x, 279]), '#6537a8', 3);
    ctx.setLineDash([]);
    for (const item of poses) oval(ctx, item.x, 279, 5, 5, '#f4f6fa');

    if (character) drawCharacter(ctx, pose.x, open);
    else drawShapes(ctx, pose.x, open);

    box(ctx, foreground - foregroundHalf, 94, foregroundHalf * 2, 226, '#34485b');
    box(ctx, foreground - foregroundHalf + 8, 103, 8, 207, '#637b8e');
    box(ctx, foreground - foregroundHalf, 317, foregroundHalf * 2, 3, ink);
  }

  function caption(pose, foreground, open) {
    const character = mode.value === 'character';
    const left = pose.x - (character ? 36 : open ? 37 : 47);
    const right = pose.x + (open ? 69 : 36);
    const foregroundLeft = foreground - foregroundHalf;
    const foregroundRight = foreground + foregroundHalf;
    const obscured = left >= foregroundLeft && right <= foregroundRight;
    const overlaps = left < foregroundRight && right > foregroundLeft;
    const visibility = obscured ? 'The foreground hides the silhouette.'
      : overlaps ? 'The foreground covers part of the silhouette.'
      : 'The silhouette clears the foreground.';
    const design = character
      ? (open ? 'The arm has space away from the torso.' : 'The arm overlaps the torso.')
      : (open ? 'The two forms have space between them.' : 'The two forms overlap.');
    return pose.label + ' · ' + visibility + ' ' + design;
  }

  function render() {
    const pose = poses[poseIndex];
    const foreground = width * Number(placement.value) / 100;
    byId('foreground-value').textContent = placement.value + '%';
    poseButtons.forEach((button, index) => button.setAttribute('aria-pressed', String(index === poseIndex)));
    for (const [name, position, open] of [
      ['reference', width * .08, true],
      ['practice', foreground, silhouette.value === 'open']
    ]) {
      drawLayout(byId(name + '-layout'), pose, position, open);
      byId(name + '-layout-caption').textContent = caption(pose, position, open);
    }
  }

  function stop() {
    clearInterval(timer);
    timer = null;
    play.textContent = 'Play three poses';
  }

  function selectPose(index) {
    stop();
    poseIndex = index;
    render();
  }

  for (const button of poseButtons) {
    button.addEventListener('click', () => selectPose(Number(button.dataset.pose)));
  }
  mode.addEventListener('change', () => selectPose(1));
  placement.addEventListener('input', () => { stop(); render(); });
  silhouette.addEventListener('change', () => { stop(); render(); });
  byId('reset-layout').addEventListener('click', () => {
    placement.value = placement.defaultValue;
    silhouette.value = 'open';
    selectPose(1);
  });
  play.addEventListener('click', () => {
    if (timer !== null) {
      stop();
      return;
    }
    selectPose(0);
    play.textContent = 'Pause';
    timer = setInterval(() => {
      poseIndex += 1;
      render();
      if (poseIndex === poses.length - 1) stop();
    }, 460);
  });

  const tiers = [...document.querySelectorAll('[data-tier]')];
  for (const button of tiers) {
    button.addEventListener('click', () => {
      stop();
      for (const candidate of tiers) {
        candidate.setAttribute('aria-pressed', String(candidate === button));
        byId(candidate.dataset.tier).hidden = candidate !== button;
      }
      byId('layout-adjustments').hidden = button.dataset.tier !== 'explore';
    });
  }
  render();

  const backgroundValue = byId('value-background');
  const grayscale = byId('value-grayscale');
  const valueWalls = {
    dark: {color: '#335562', description: 'The figure is lighter than the dark wall. The edge of the hand is easy to follow.'},
    middle: {color: '#529d9f', description: 'The figure and wall are close in lightness. Their edges are harder to separate.'},
    light: {color: '#d8e9e4', description: 'The figure is darker than the light wall, like the reference.'},
  };

  function drawValueScene(canvas, wall) {
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const figure = '#bd8451';
    box(ctx, 0, 0, canvas.width, canvas.height, wall);
    box(ctx, 0, 218, canvas.width, 52, '#263749');
    box(ctx, 0, 43, 70, 100, '#263749');
    box(ctx, 11, 56, 47, 73, '#f2edd9');
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    stroke(ctx, [[346, 0], [346, 112]], ink, 4);
    box(ctx, 339, 111, 14, 17, '#f2edd9');
    stroke(ctx, [[189, 164], [180, 201], [165, 219]], figure, 19);
    stroke(ctx, [[204, 164], [213, 203], [232, 219]], figure, 19);
    stroke(ctx, [[193, 119], [198, 166]], figure, 42);
    stroke(ctx, [[206, 128], [261, 142], [317, 118]], figure, 16);
    ctx.beginPath();
    ctx.arc(199, 83, 24, 0, Math.PI * 2);
    ctx.fillStyle = figure;
    ctx.fill();
  }

  function compareValues() {
    const wall = valueWalls[backgroundValue.value];
    drawValueScene(byId('value-practice'), wall.color);
    byId('value-comparison').toggleAttribute('data-grayscale', grayscale.checked);
    byId('value-result').textContent = `${grayscale.checked ? 'Grayscale' : 'Color'}. ${wall.description}`;
  }

  drawValueScene(byId('value-reference'), valueWalls.light.color);
  backgroundValue.addEventListener('change', compareValues);
  grayscale.addEventListener('change', compareValues);
  compareValues();
  byId('value-controls').hidden = false;
})();
