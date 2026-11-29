const byId = id => document.getElementById(id);
const example = byId('board-case');
const variation = byId('variant');
const play = byId('play-board');
const announcement = byId('board-announcement');
const ink = '#182338';
const fps = 24;

const look = {
  art: 'face',
  framing: 'Close-up',
  caption: 'The character looks toward something offscreen.',
  focus: 'Follow the eyes toward screen right.',
  sound: 'Keep any room tone steady through the glance.',
  frames: 20
};
const lamp = {
  art: 'lamp',
  framing: 'Close-up insert',
  caption: 'A lamp sits inside an open bag.',
  focus: 'The bright lamp at the center of the bag.',
  sound: 'No new cue is marked. The image reveals the lamp.',
  frames: 24
};
const surprise = {
  art: 'reaction',
  framing: 'Close-up',
  caption: 'The character’s eyes widen.',
  focus: 'The widening eyes, then the mouth.',
  sound: 'An optional short breath can mark the reaction.',
  frames: 20
};
const approach = {
  art: 'walk',
  x: 126,
  direction: 1,
  framing: 'Wide shot',
  caption: 'The runner approaches a doorway, moving screen right.',
  focus: 'The runner on the left and the doorway ahead.',
  sound: 'Footsteps can establish a rhythm.',
  frames: 20
};
const pass = {
  ...approach,
  x: 315,
  caption: 'The runner passes the doorway, still moving screen right.',
  focus: 'The runner in front of the doorway and the right-pointing movement arrow.',
  sound: 'Carry the footsteps across the cut.',
  frames: 24
};
const continueRun = {
  ...approach,
  x: 472,
  caption: 'The runner continues screen right.',
  focus: 'The runner is now to the right of the doorway.',
  sound: 'Keep the same footstep rhythm as the runner moves away.'
};
const placeNote = {
  art: 'note',
  framing: 'Close-up insert',
  caption: 'A note has been slipped across a table.',
  focus: 'The paper near the center of the table.',
  sound: 'An optional paper slide can mark the note’s arrival.',
  frames: 20
};
const readNote = {
  ...look,
  gazeDown: true,
  caption: 'The character looks down and reads.',
  focus: 'The eyes lower toward the note.',
  sound: 'Keep any room tone steady while the character reads.',
  frames: 24
};

const hallway = {
  art: 'hallway',
  size: 'wide',
  framing: 'Wide shot',
  caption: 'The character stands near a lit doorway.',
  focus: 'The doorway is to the right of the character.',
  sound: 'Room tone can carry across the cut.',
  frames: 20
};
const framesForGlance = [
  {
    size: 'medium', name: 'Medium shot',
    caption: 'The face and lifted hand are both readable.',
    focus: 'The eyes and the lifted hand share attention.',
    feedback: 'The waist-up view shows the glance and the hand gesture together.'
  },
  {
    size: 'wide', name: 'Wide shot',
    caption: 'The doorway and the character’s full pose share the frame.',
    focus: 'The strip of light at the door stands out beside the full pose.',
    feedback: 'We can see where the light comes from and how far the character is from it. The change in expression is small in the frame.'
  },
  {
    size: 'close', name: 'Close-up',
    caption: 'The head fills the frame, with space in the direction of the glance.',
    focus: 'Follow the eyes into the space on the right.',
    feedback: 'The glance becomes the focal point. The wide shot before it helps us remember where to look.'
  },
  {
    size: 'extreme', name: 'Extreme close-up',
    caption: 'Only the eyes and brows are visible.',
    focus: 'Watch the pupils and the direction they point.',
    feedback: 'The smallest eye movement becomes important. The other shots give us the space, pose, and object that fall outside this crop.'
  }
];

const cases = {
  reveal: {
    question: 'If the audience sees the lamp first, what changes about the character’s glance?',
    label: 'When to show the lamp',
    decisionPanel: 0,
    options: [
      {
        name: 'After the glance', panels: [look, lamp, surprise],
        reveals: ['The opening glance raises a question about what the character sees.',
          'The insert answers the glance by showing the lamp.',
          'The cut back shows that the discovery surprises the character.'],
        feedback: 'The glance creates a question. The insert answers it.'
      },
      {
        name: 'Before the glance', panels: [lamp, look, surprise],
        reveals: ['The audience sees the lamp before it sees the character.',
          'Because the viewer already knows about the lamp, the glance reads as recognition.',
          'The reaction shows how the character responds to what we already saw.'],
        feedback: 'The viewer knows about the lamp first. The glance becomes recognition. Use that order when you want the audience ahead of the character.'
      }
    ]
  },
  'shot-size': {
    question: 'The character notices a light. Which framing helps the viewer read the part of that beat you want them to notice?',
    label: 'Framing on panel 2',
    decisionPanel: 1,
    options: framesForGlance.map(({size, name, caption, focus, feedback}) => ({
      name, feedback,
      panels: [hallway, {...hallway, size, framing: name, caption, focus}, lamp],
      reveals: ['The opening establishes where the character and the doorway are.',
        feedback,
        'The insert identifies the object drawing the character’s attention.']
    }))
  },
  continuity: {
    question: 'Across the cut, does the runner seem to keep going or turn around?',
    label: 'Direction in the middle panel',
    decisionPanel: 1,
    options: [
      {
        name: 'Keep screen right', panels: [approach, pass, continueRun],
        reveals: ['The opening establishes the route toward the doorway.',
          'The doorway links the two shots and the rightward direction continues.',
          'The runner clears the doorway and stays on the same route.'],
        feedback: 'The runner keeps going in the same screen direction. The doorway helps connect the shots.'
      },
      {
        name: 'Flip to screen left',
        panels: [approach, {...pass, direction: -1, caption: 'After the cut, the runner faces and moves screen left.',
          focus: 'The arrow points left even though the runner was moving right in the previous panel.'}, continueRun],
        reveals: ['The opening establishes the route toward the doorway.',
          'The reversal can look like a turn, even though the board has no turning action.',
          'The runner moves right again. A viewer may need to reorient a second time.'],
        feedback: 'The second panel can look like the runner reversed course. A visible turn or a shot that re-establishes the new angle can explain the change.'
      }
    ]
  },
  focus: {
    question: 'At thumbnail size, what do you notice first in the insert?',
    label: 'Detail in the reveal',
    decisionPanel: 1,
    options: [
      {
        name: 'Quiet background', panels: [look, lamp, surprise],
        reveals: ['The glance sends the viewer looking for an object.',
          'The bright lamp answers the glance and draws attention quickly.',
          'The cut returns to the reaction after the viewer has identified the lamp.'],
        feedback: 'The bright lamp against large, quiet shapes has a clear focal point.'
      },
      {
        name: 'Competing detail',
        panels: [look, {...lamp, busy: true, caption: 'The lamp competes with patterns around the bag.',
          focus: 'The lamp is centered. Bright shapes around it compete for attention.'}, surprise],
        reveals: ['The glance sends the viewer looking for an object.',
          'The cut shows the lamp, but similar bright shapes can delay recognition.',
          'The reaction arrives even if the viewer has not yet picked out the lamp.'],
        feedback: 'Bright repeated marks compete with the lamp. Remove a few or make them darker to give the reveal more emphasis.'
      }
    ]
  },
  reaction: {
    question: 'Compare the holds. How much time does the viewer have to register the reaction?',
    label: 'Hold on the reaction',
    decisionPanel: 2,
    options: [
      {
        name: '20 frames', panels: [placeNote, readNote, surprise],
        reveals: ['The opening introduces a note as the object to watch.',
          'The downward glance connects the character to the note.',
          'The close-up holds long enough for the viewer to notice the change in expression.'],
        feedback: 'The hold gives the viewer time to read the change in expression.'
      },
      {
        name: '4 frames', panels: [placeNote, readNote, {...surprise, frames: 4}],
        reveals: ['The opening introduces a note as the object to watch.',
          'The downward glance connects the character to the note.',
          'The cut shows the same reaction briefly. The viewer may register the surprise as a quick jolt or miss it.'],
        feedback: 'The quick cut can feel abrupt or funny. If the audience needs to understand the expression, try a longer hold.'
      }
    ]
  }
};

const ideas = [
  'An ordinary object lights up from the inside. Show the discovery and how it changes what the character does next.',
  'A character reaches for a key just as it slides out of reach. Make the cause and reaction clear with loose thumbnails.',
  'Someone finds a folded note in the wrong place. Decide when the audience learns what it says.',
  'A character follows a faint sound that stops the moment they turn. Show where they expected it to come from.',
  'A very small object blocks a much bigger character’s path. Show why it matters before the character acts.',
  'A character puts something down and sees it in a different spot a moment later. Help the viewer keep track of the space.',
  'A repeated shape moves in a steady rhythm, then one form breaks the pattern. Show when the audience notices the change.',
  'Two pieces of paper overlap to reveal a new shape. Use the cut or the motion to decide when the reveal happens.',
  'A group of letters crowds the frame, then clears space for one mark. Guide the viewer’s eye with timing and contrast.'
];
let idea = 0;
let panelIndex = 0;
let animation = null;

function shape(ctx, x, y, w, h, fill) {
  ctx.fillStyle = fill;
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = ink;
  ctx.lineWidth = 5;
  ctx.strokeRect(x, y, w, h);
}

function circle(ctx, x, y, radius, fill, outline = ink) {
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, 2 * Math.PI);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = outline;
  ctx.lineWidth = 4;
  ctx.stroke();
}

function stroke(ctx, points, color = ink, width = 7) {
  ctx.beginPath();
  ctx.moveTo(...points[0]);
  for (const point of points.slice(1)) ctx.lineTo(...point);
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.stroke();
}

function drawHallway(ctx, size) {
  const camera = {
    wide: [1, 0, 0],
    medium: [1.65, -60, -75],
    close: [3, -397, -270],
    extreme: [6, -1035, -575]
  };
  const [zoom, left, top] = camera[size];
  ctx.save();
  ctx.translate(left, top);
  ctx.scale(zoom, zoom);
  shape(ctx, 0, 296, 640, 64, '#a9a7bd');
  shape(ctx, 420, 38, 153, 260, '#3d404f');
  shape(ctx, 523, 49, 11, 246, '#d9f77a');
  stroke(ctx, [[218, 265], [215, 303], [201, 304]], ink, 13);
  stroke(ctx, [[239, 265], [243, 303], [255, 304]], ink, 13);
  shape(ctx, 195, 181, 62, 97, '#8f81b3');
  stroke(ctx, [[239, 203], [268, 218], [285, 192]], ink, 9);
  circle(ctx, 285, 192, 9, '#edc7ad');
  circle(ctx, 226, 141, 44, '#edc7ad');
  for (const x of [209, 243]) {
    circle(ctx, x, 130, 10, '#fff');
    circle(ctx, x + 4, 130, 3, ink);
    stroke(ctx, [[x - 8, 113], [x + 6, 110]], ink, 3);
  }
  stroke(ctx, [[220, 160], [236, 160]], ink, 3);
  ctx.restore();
}

function drawPanel(canvas, panel) {
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    canvas.hidden = true;
    return;
  }
  ctx.fillStyle = '#dbe4ec';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  if (!panel) {
    ctx.fillStyle = ink;
    ctx.font = '700 35px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('End of board', canvas.width / 2, 190);
    ctx.textAlign = 'start';
    return;
  }
  if (panel.art === 'hallway') {
    drawHallway(ctx, panel.size);
    return;
  }
  if (panel.art === 'lamp') {
    ctx.fillStyle = '#34374b';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    if (panel.busy) {
      for (let y = 36; y < 340; y += 58) {
        for (let x = 28; x < 630; x += 79) {
          shape(ctx, x, y, 42, 34, y % 3 === 0 ? '#d9f77a' : '#fff');
        }
      }
    }
    shape(ctx, 178, 189, 288, 136, '#6d6287');
    shape(ctx, 245, 126, 151, 91, '#d9f77a');
    circle(ctx, 320, 158, 23, '#fff');
    return;
  }
  if (panel.art === 'note') {
    shape(ctx, 0, 193, 640, 167, '#b1a9bc');
    shape(ctx, 237, 104, 162, 124, '#fff');
    for (const y of [135, 158, 181]) stroke(ctx, [[266, y], [369, y]], '#6537a8', 4);
    return;
  }
  if (panel.art === 'walk') {
    shape(ctx, 274, 55, 120, 241, '#8f81b3');
    stroke(ctx, [[0, 299], [640, 299]], '#586772', 5);
    const x = panel.x;
    const direction = panel.direction;
    circle(ctx, x, 135, 38, '#d9f77a');
    circle(ctx, x + direction * 20, 132, 4, ink);
    stroke(ctx, [[x, 174], [x, 239], [x + direction * 30, 284]], ink, 12);
    stroke(ctx, [[x, 239], [x - direction * 34, 282]], ink, 12);
    stroke(ctx, [[x, 182], [x + direction * 36, 208]], ink, 9);
    const tip = x + direction * 88;
    stroke(ctx, [[x + direction * 52, 176], [tip, 176]], '#6537a8', 5);
    stroke(ctx, [[tip - direction * 11, 167], [tip, 176], [tip - direction * 11, 185]], '#6537a8', 5);
    return;
  }
  const reactive = panel.art === 'reaction';
  circle(ctx, 268, 183, 106, '#edc7ad');
  for (const x of [245, 297]) {
    circle(ctx, x, 157, reactive ? 20 : 16, '#fff');
    circle(ctx, x + (panel.gazeDown ? 0 : 7), panel.gazeDown ? 165 : 157, 6, ink);
  }
  if (reactive) circle(ctx, 274, 222, 17, '#fff');
  else stroke(ctx, [[262, 220], [286, 220]], ink, 5);
}

function activeCase() {
  return cases[example.value];
}

function selectedComparison() {
  const current = activeCase();
  return [current.options[0], current.options[Number(variation.value)]];
}

function showPanel(name, board, index) {
  const panel = board.panels[index];
  byId(name + '-caption').textContent = panel
    ? `Panel ${index + 1} · ${panel.framing} · ${panel.frames} frames. ${panel.caption}`
    : 'End of board.';
  byId(name + '-notes-panel').textContent = panel
    ? `Panel ${index + 1} of ${board.panels.length} · ${panel.frames} frames at ${fps} fps`
    : 'End of board.';
  byId(name + '-notes').hidden = !panel;
  if (panel) {
    byId(name + '-framing').textContent = panel.framing;
    byId(name + '-action').textContent = panel.caption;
    byId(name + '-focus').textContent = panel.focus;
    byId(name + '-sound').textContent = panel.sound;
    byId(name + '-reveal').textContent = board.reveals[index];
  }
  drawPanel(byId(name + '-board'), panel);
}

function render() {
  const [reference, practice] = selectedComparison();
  showPanel('reference', reference, panelIndex);
  showPanel('practice', practice, panelIndex);
  byId('board-result').textContent = practice.feedback;
  byId('previous-panel').setAttribute('aria-disabled', String(panelIndex === 0));
  byId('next-panel').setAttribute('aria-disabled', String(panelIndex === practice.panels.length - 1));
  byId('panel-copy-status').textContent = '';
  const field = byId('panel-copy-text');
  if (!field.hidden) field.value = comparisonNotes();
}

function announcePanel(prefix = '') {
  const [reference, practice] = selectedComparison();
  const describe = board => {
    const panel = board.panels[panelIndex];
    return `${panel.framing}, ${panel.frames} frames. ${panel.caption}`;
  };
  const message = `${prefix} Panel ${panelIndex + 1} of ${practice.panels.length}. Reference. ${describe(reference)} Your Try. ${describe(practice)}`.trim();
  if (announcement.textContent !== message) announcement.textContent = message;
}

function announceDecision(prefix = '') {
  const [, practice] = selectedComparison();
  announcePanel(`${prefix} Your Try is set to ${practice.name}. ${practice.feedback}`.trim());
}

function stop() {
  if (animation !== null) cancelAnimationFrame(animation);
  animation = null;
  play.textContent = 'Play both';
}

function useCase(prefix) {
  stop();
  const current = activeCase();
  byId('board-question').textContent = current.question;
  byId('variant-label').textContent = current.label;
  variation.replaceChildren();
  for (const [index, choice] of current.options.entries()) {
    const option = document.createElement('option');
    option.value = index;
    option.textContent = choice.name;
    variation.append(option);
  }
  variation.value = '1';
  panelIndex = current.decisionPanel;
  render();
  if (prefix) announceDecision(prefix);
}

function step(amount) {
  const next = panelIndex + amount;
  if (animation !== null || next < 0 || next >= selectedComparison()[1].panels.length) return;
  panelIndex = next;
  render();
  announcePanel();
}

function panelAt(panels, frame) {
  let end = 0;
  const index = panels.findIndex(panel => {
    end += panel.frames;
    return frame < end;
  });
  return index;
}

example.addEventListener('change', () => useCase(`${example.selectedOptions[0].textContent} comparison.`));
variation.addEventListener('change', () => {
  stop();
  panelIndex = activeCase().decisionPanel;
  render();
  announceDecision();
});
byId('previous-panel').addEventListener('click', () => step(-1));
byId('next-panel').addEventListener('click', () => step(1));
byId('reset-board').addEventListener('click', () => useCase('Comparison reset.'));

play.addEventListener('click', () => {
  if (animation !== null) {
    stop();
    render();
    announcePanel('Playback paused.');
    return;
  }
  const boards = selectedComparison();
  const total = Math.max(...boards.map(board => board.panels.reduce((sum, panel) => sum + panel.frames, 0)));
  const start = performance.now();
  play.textContent = 'Stop';
  announcement.textContent = 'Playing both boards.';
  panelIndex = 0;
  const shown = [-1, -1];
  function tick(now) {
    const frame = Math.floor((now - start) * fps / 1000);
    if (frame >= total) {
      stop();
      panelIndex = boards[1].panels.length - 1;
      render();
      announcePanel('Playback finished.');
      return;
    }
    boards.forEach((board, boardIndex) => {
      const index = panelAt(board.panels, frame);
      if (shown[boardIndex] !== index) {
        shown[boardIndex] = index;
        showPanel(boardIndex === 0 ? 'reference' : 'practice', board, index);
      }
    });
    panelIndex = Math.max(0, shown[0], shown[1]);
    animation = requestAnimationFrame(tick);
  }
  showPanel('reference', boards[0], 0);
  showPanel('practice', boards[1], 0);
  byId('previous-panel').setAttribute('aria-disabled', 'true');
  byId('next-panel').setAttribute('aria-disabled', 'true');
  animation = requestAnimationFrame(tick);
});

const tiers = [...document.querySelectorAll('[data-tier]')];
for (const button of tiers) {
  button.addEventListener('click', () => {
    stop();
    render();
    for (const candidate of tiers) {
      candidate.setAttribute('aria-pressed', String(candidate === button));
      byId(candidate.dataset.tier).hidden = candidate !== button;
    }
    byId('variant-control').hidden = button.dataset.tier !== 'explore';
  });
}

async function copy(text, target, label, status, success) {
  try {
    await navigator.clipboard.writeText(text);
    byId(status).textContent = success;
  } catch {
    const field = byId(target);
    field.value = text;
    field.hidden = false;
    byId(label).hidden = false;
    field.focus();
    field.select();
    byId(status).textContent = 'Use your device’s copy command to copy the selected text.';
  }
}

function comparisonNotes() {
  const [reference, practice] = selectedComparison();
  return [
    ['reference', 'Reference', reference.name],
    ['practice', 'Your Try', practice.name]
  ].map(([name, label, decision]) => {
    const notes = [...byId(name + '-notes').querySelectorAll('dd')].map(description =>
      `${description.previousElementSibling.textContent} — ${description.textContent}`
    );
    return [`${label} · ${decision}`, byId(name + '-notes-panel').textContent, ...notes].join('\n');
  }).join('\n\n');
}

byId('copy-review').addEventListener('click', () => {
  const items = [...byId('review-list').querySelectorAll('li')];
  return copy(items.map(item => item.textContent.trim()).join('\n'), 'copy-text', 'copy-label', 'copy-status', 'Checklist copied.');
});
byId('copy-panel-notes').addEventListener('click', () => {
  if (animation !== null) {
    stop();
    render();
    announcePanel('Playback paused.');
  }
  return copy(comparisonNotes(), 'panel-copy-text', 'panel-copy-label', 'panel-copy-status', 'Panel comparison copied.');
});
byId('new-prompt').addEventListener('click', () => {
  idea = (idea + 1 + Math.floor(Math.random() * (ideas.length - 1))) % ideas.length;
  byId('story-prompt').textContent = ideas[idea];
  byId('prompt-status').textContent = '';
  if (!byId('prompt-text').hidden) byId('prompt-text').value = ideas[idea];
});
byId('copy-prompt').addEventListener('click', () =>
  copy(ideas[idea], 'prompt-text', 'prompt-label', 'prompt-status', 'Shot idea copied.'));

byId('story-prompt').textContent = ideas[idea];
useCase();
byId('board-text').hidden = false;
