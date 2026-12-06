const byId = id => document.getElementById(id);
const tierButtons = Array.from(document.querySelectorAll('[data-tier]'));

function selectTier(tier) {
  for (const button of tierButtons) {
    const selected = button.dataset.tier === tier;
    button.setAttribute('aria-pressed', String(selected));
    byId(button.dataset.tier).hidden = !selected;
  }
}

for (const button of tierButtons) {
  button.addEventListener('click', () => selectTier(button.dataset.tier));
}

function openLinkedTier() {
  const tier = window.location.hash.slice(1);
  const target = byId(tier);
  if (tierButtons.some(button => button.dataset.tier === tier)) {
    selectTier(tier);
    target.scrollIntoView();
  } else if (target?.tagName === 'DETAILS') {
    target.open = true;
  }
}
window.addEventListener('hashchange', openLinkedTier);
openLinkedTier();

function setUpCapture() {
  const choice = byId('capture-option');
  const image = byId('capture-image');
  const result = byId('capture-result');
  const captures = {
    photo: {
      alt: 'Four thumbnail boxes at an angle with a shadow on the left.',
      note: 'The plan tilts and a shadow darkens the left side.',
    },
    straightened: {
      alt: 'Four straight thumbnail boxes with a shadow still on the left.',
      note: 'The corners line up, but the shadow still darkens the thumbnails on the left.',
    },
    readable: {
      alt: 'Four straight, evenly lit thumbnail boxes with their labels visible.',
      note: 'The straightened boxes and even lighting make the labels easier to read.',
    },
  };
  function showCapture() {
    const capture = captures[choice.value];
    image.src = `assets/graphics/sketch-${choice.value}.png`;
    image.alt = capture.alt;
    result.textContent = capture.note;
  }
  choice.addEventListener('change', showCapture);
  showCapture();
}

function setUpInk() {
  const stage = byId('ink-stage');
  const image = byId('ink-image');
  const result = byId('ink-result');
  const examples = {
    capture: ['webp', 'A tilted photo of a fish drawing with a shadow.', 'The paper tilts and a shadow darkens one edge of the capture.'],
    straightened: ['webp', 'The same drawing is square but the shadow remains.', 'The corners line up and the paper fills the crop. The shadow still affects the contrast.'],
    levels: ['png', 'The paper is lighter and the ink is stronger. There is a gap on the lower outline.', 'Black & White removes the color cast. Levels separates the ink from the paper. A gap remains near the tail.'],
    spill: ['png', 'Teal color covers the fish and the paper outside it.', 'The fill escapes through the gap in the belly and covers the paper around the fish.'],
    repaired: ['png', 'A dark brush stroke joins the two ends of the belly outline.', 'A Paint Brush stroke joins the two ends of the outline. The repaired line is now a continuous boundary.'],
    flats: ['png', 'Teal flat color stays inside the repaired fish outline.', 'The test fill stays inside the fish. The clean dark ink and the flat color are on separate layers.'],
    finished: ['png', 'A darker teal shadow sits over the flat color along the belly.', 'The shadow sits above the flats and below the ink. The fine lines stay visible over both color layers.'],
  };
  function showStage() {
    const [format, description, note] = examples[stage.value];
    image.src = `assets/graphics/ink-${stage.value}.${format}`;
    image.alt = description;
    result.textContent = note;
  }
  stage.addEventListener('change', showStage);
  showStage();
  byId('ink-controls').hidden = false;
}

function setUpMediaComparison(panel) {
  const zoom = byId('media-zoom');
  const raster = byId('media-raster');
  const vector = byId('media-vector');
  const rasterContext = raster.getContext('2d');
  const vectorContext = vector.getContext('2d');
  if (!rasterContext || !vectorContext) return;

  const bitmap = document.createElement('canvas');
  bitmap.width = raster.width;
  bitmap.height = raster.height;

  function drawCurve(context, scale) {
    const {width, height} = context.canvas;
    context.clearRect(0, 0, width, height);
    context.save();
    context.translate(width / 2, height / 2);
    context.scale(scale, scale);
    context.strokeStyle = '#164b58';
    context.lineWidth = 9;
    context.lineCap = 'round';
    context.beginPath();
    context.moveTo(-90, 37);
    context.bezierCurveTo(-55, 46, -28, -59, 83, -17);
    context.stroke();
    context.restore();
  }

  drawCurve(bitmap.getContext('2d'), 1);
  rasterContext.imageSmoothingEnabled = false;

  function showZoom() {
    const scale = Number(zoom.value);
    const {width, height} = raster;
    const sampleWidth = width / scale;
    const sampleHeight = height / scale;
    rasterContext.clearRect(0, 0, width, height);
    rasterContext.drawImage(bitmap, (width - sampleWidth) / 2, (height - sampleHeight) / 2,
      sampleWidth, sampleHeight, 0, 0, width, height);
    drawCurve(vectorContext, scale);
    byId('media-result').textContent = scale === 1
      ? 'Both curves look similar at the original size.'
      : 'The pixel preview enlarges the existing samples, so its edge steps. The vector preview draws the path again and keeps a smooth edge.';
  }
  zoom.addEventListener('change', showZoom);
  showZoom();
  panel.hidden = false;
}

function setUpLayout(example) {
  const pages = [
    {title: 'Tide Pool Club', text: 'A small field guide for a shoreline walk.', alt: 'An illustrated tide pool surrounded by pebbles.'},
    {title: 'Look closer', text: 'Pause at the edge and look for one tiny detail.', alt: 'A magnifying glass beside an illustrated pebble.'},
    {title: 'Leave it here', text: 'Observe from a safe spot. Leave what you find in place.', alt: 'Three pebbles sitting in shallow water.'},
    {title: 'See you at low tide', text: 'Words and illustrations by Rough Pass. A practice zine for Computer Graphics.', alt: 'A lime badge with two waves and three dots.'},
  ];
  const pageChoice = byId('zine-page');
  const change = byId('zine-change');
  const previews = Array.from(example.querySelectorAll('[data-zine-preview]'));
  const pageStrip = example.querySelector('.zine-page-strip');
  const pageButtons = [...example.querySelectorAll('[data-zine-page]')];
  const result = byId('zine-layout-result');

  function showLayout() {
    const pageIndex = Number(pageChoice.value);
    const page = pages[pageIndex];
    const overlap = change.value === 'overlap';
    for (const button of pageButtons) button.setAttribute('aria-pressed', String(button.dataset.zinePage === pageChoice.value));
    for (const preview of previews) {
      preview.querySelector('.zine-headline').textContent = page.title;
      preview.querySelector('.zine-copy').textContent = page.text;
      const image = preview.querySelector('img');
      image.src = `assets/graphics/tide-page-${pageIndex + 1}.png`;
      image.alt = page.alt;
    }
    previews[1].classList.toggle('headline-over-art', overlap);
    result.textContent = overlap
      ? `Page ${pageIndex + 1}. The title overlaps the illustration in Your Try. The reference gives it a separate line.`
      : `Page ${pageIndex + 1}. Both titles now sit above the art. Compare where your eye goes first.`;
  }
  pageChoice.addEventListener('change', showLayout);
  change.addEventListener('change', showLayout);
  for (const button of pageButtons) button.addEventListener('click', () => {
    pageChoice.value = button.dataset.zinePage;
    showLayout();
  });
  if (pageStrip) pageStrip.hidden = false;
  showLayout();
}

function setUpExport() {
  const count = byId('export-pages');
  const order = byId('export-order');
  const assets = byId('export-assets');
  const preview = byId('export-preview');
  const result = byId('export-result');

  function checkExport() {
    const readingOrder = order.value === 'reading';
    const pages = readingOrder ? ['Cover', 'Inside left', 'Inside right', 'Back'] : ['Back', 'Cover', 'Inside left', 'Inside right'];
    preview.replaceChildren(...pages.slice(0, Number(count.value)).map(page => {
      const item = document.createElement('li');
      item.textContent = page;
      return item;
    }));

    const fixes = [];
    if (count.value !== '4') fixes.push('Re-export with all four pages selected.');
    if (!readingOrder) fixes.push('Put the cover first and the back last.');
    if (assets.value === 'missing') fixes.push('Relink, embed, or package the missing image, then reopen the source.');
    result.textContent = fixes.length
      ? fixes.join(' ')
      : 'Ready to hand off. Four pages are in reading order and the editable file opens with its assets.';
  }
  for (const control of [count, order, assets]) control.addEventListener('change', checkExport);
  checkExport();
}

function setUpGreasePencil(example) {
  const frame = byId('grease-frame');
  const frameLabel = byId('grease-frame-label');
  const background = byId('grease-bg-toggle');
  const accent = byId('grease-accent-toggle');
  const stage = example.querySelector('.grease-stage');
  const result = byId('grease-result');

  function showFrame() {
    const current = Number(frame.value);
    const keyframe = [9, 5, 1].find(key => current >= key);
    const location = {1: 'at the left', 5: 'in the middle', 9: 'at the right'}[keyframe];
    const accentVisible = accent.checked && keyframe === 9;
    frameLabel.textContent = current;
    stage.dataset.pose = keyframe;
    byId('grease-bg').hidden = !background.checked;
    byId('grease-accent').hidden = !accentVisible;
    const accentStatus = !accent.checked ? ' Accent is hidden.'
      : accentVisible ? ' The accent appears beside the drawing.' : ' The accent appears with the third pose, frames 9 to 12.';
    const loopNote = current === 12 ? ' Next frame loops back to frame 1.' : '';
    result.textContent = `Frame ${current}. Main shows the drawing from frame ${keyframe}, ${location}.${loopNote} BG is ${background.checked ? 'visible' : 'hidden'}.${accentStatus}`;
  }
  frame.addEventListener('input', showFrame);
  background.addEventListener('change', showFrame);
  accent.addEventListener('change', showFrame);
  showFrame();
}

for (const example of document.querySelectorAll('[data-graphics-example]')) {
  switch (example.dataset.graphicsExample) {
    case 'capture': setUpCapture(); break;
    case 'ink': setUpInk(); break;
    case 'layout': setUpLayout(example); break;
    case 'export': setUpExport(); break;
    case 'grease': setUpGreasePencil(example); break;
  }
}
const mediaPanel = byId('media-panel');
if (mediaPanel) setUpMediaComparison(mediaPanel);
