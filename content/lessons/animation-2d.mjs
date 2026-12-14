// 2D Animation lessons in the simple pattern. Built by scripts/build-lessons.mjs.
// Text may hold simple inline HTML (strong, code, kbd, links). Keep each part short.
const EVEN_7 = [0, 16.7, 33.3, 50, 66.7, 83.3, 100];
const SLOW_STOP_7 = [0, 30, 55, 75, 88, 96, 100];
const r1 = (n) => Math.round(n * 10) / 10;
const flat = (xs) => xs.map((x) => [x, 0, 1, 1]);

// Ease out over 12 steps, then the same move held on twos and on threes.
const EASE_OUT_13 = Array.from({length: 13}, (_, i) => r1(100 * (1 - (1 - i / 12) ** 2)));
const onTwos = EASE_OUT_13.map((_, i) => EASE_OUT_13[i === 12 ? 12 : i - (i % 2)]);
const onThrees = EASE_OUT_13.map((_, i) => EASE_OUT_13[i === 12 ? 12 : i - (i % 3)]);

// A reach from the rest pose to the mug over 13 frames: slow out, slow in.
const easeInOut = (t) => (t < 0.5 ? 2 * t * t : 1 - 2 * (1 - t) ** 2);
const REACH = Array.from({length: 13}, (_, i) => easeInOut(i / 12));
const reachStraight = REACH.map((s) => [r1(5 + 85 * s), 0, 1, 1]);
const reachArc = REACH.map((s) => [r1(5 + 85 * s), r1(70 * Math.sin(Math.PI * s)), 1, 1]);

// The same three steps for every "draw over the guide" exercise, in each app.
function guideSteps(png, frames, layer, extra = {}) {
  return {
    animate: [
      `Choose <strong>File › Import › Import to Stage</strong> and pick <code>${png}</code>. Name the layer <strong>guide</strong> and click its lock icon.`,
      `On the guide layer, click frame ${frames} and press <kbd>F5</kbd> so the guide shows on every frame.`,
      `Add a layer named <strong>${layer}</strong>. On frame 1, draw on circle 1.`,
      extra.animate || 'Turn on <strong>Onion Skin</strong> under the Timeline. Press <kbd>F7</kbd> for a blank keyframe and draw on the next circle. Repeat for every circle.',
      'Press <kbd>Enter</kbd> to play. Hide the guide layer (eye icon) before you export.',
    ],
    tahoma: [
      `Drag <code>${png}</code> into the first column of the Xsheet.`,
      `Select the guide’s cells from frame 1 to frame ${frames} and choose <strong>Cells › Fill In Empty Cells</strong>, so the guide shows on every frame.`,
      'Click column 2, frame 1, pick the <strong>Brush</strong> tool and draw on circle 1.',
      extra.tahoma || 'Turn on onion skin, then draw on the next frame and the next circle until every circle has a drawing.',
      'Press Play under the viewer. Turn off the guide column’s preview toggle before you render.',
    ],
    dreams: [
      `Save <code>${png}</code> to Photos or Files, then insert it into a 1920 × 1080 movie on its own track.`,
      'Add a new track for your drawings and switch to <strong>Flipbook</strong>.',
      'Turn on onion skin in the Flipbook settings so you can see the last drawing.',
      extra.dreams || 'Draw on circle 1, then one drawing per circle in order.',
      'Tap Play. Hide the guide track before you export.',
    ],
  };
}

export default {
  id: 'animation-2d',
  name: '2D Animation',
  hub: ['animation-2d-course.html#animation-2d-paths', '2D Animation course guide'],
  apps: [['animate', 'Adobe Animate'], ['tahoma', 'Tahoma2D'], ['dreams', 'Procreate Dreams']],
  appsShort: 'Animate, Tahoma2D, Dreams',
  canvas: {builder: 'curriculum-cc', course: 'dma20'},
  fileGroups: [
    {id: 'draw-over', name: 'Draw over', intro: 'PNG guides to put on a locked layer in your app. Hide the layer before you export.'},
    {id: 'print', name: 'Print', intro: 'PDFs for paper and pencil. Thumbnail first, then move to the screen.'},
    {id: 'sound', name: 'Sound to animate to', intro: 'Import the sound first, then line your key drawings up with it.'},
    {id: 'starters', name: 'Starters and examples', intro: 'Open these to see a finished version, or start from one.'},
  ],
  lessons: [
    {
      slug: 'timing',
      title: 'Timing and Spacing',
      lede: 'Same number of frames, different feel. Drawings close together look slow. Drawings far apart look fast.',
      ids: {try: 'motion-comparison', apps: 'guides'},
      try: [
        {
          text: 'Both balls take <strong>7 frames</strong> to cross. Watch where each one stops. The dashed circles show every drawing.',
          demo: {
            id: 'explore', fps: 6,
            alt: 'Two balls cross in 7 frames. The top one moves the same distance every frame and stops dead. The bottom one takes smaller steps near the end and eases to a stop.',
            tracks: [
              {label: 'Even spacing', note: 'same gap every frame', frames: EVEN_7},
              {label: 'Slow stop', note: 'gaps shrink near the end', frames: SLOW_STOP_7},
            ],
          },
          takeawayId: 'quick-read-spacing',
          takeaway: '<a class="glossary-term" href="studio-reference.html?q=Timing">Timing</a> is how many frames. <a class="glossary-term" href="studio-reference.html?q=Spacing">Spacing</a> is how far apart the drawings are. To slow down, bunch the last drawings together.',
        },
        {
          heading: 'Now a bouncing ball', id: 'bounce',
          text: 'Same idea, falling. The gaps grow as the ball speeds up, then shrink as it rises. It squashes only when it hits the floor.',
          demo: {
            bounce: true, fps: 10,
            alt: 'Two bouncing balls over 12 frames. The even one floats down at a steady speed. The gravity one speeds up as it falls, squashes on the floor, then slows near the top.',
            tracks: [
              {label: 'Even spacing', note: 'floats, no weight', frames: [[4, 100, 1, 1], [11, 83.3, 1, 1], [18, 66.7, 1, 1], [25, 50, 1, 1], [32, 33.3, 1, 1], [39, 16.7, 1, 1], [46, 0, 1, 1], [55, 13, 1, 1], [64, 26, 1, 1], [73, 39, 1, 1], [82, 52, 1, 1], [91, 65, 1, 1]]},
              {label: 'Gravity spacing', note: 'heavy and real', frames: [[4, 100, 1, 1], [11, 97.2, 1, 1], [18, 88.9, 1, 1], [25, 75, 1, 1], [32, 55.6, 1, 1], [39, 30.6, 0.92, 1.1], [46, 0, 1.3, 0.7], [55, 23.4, 0.95, 1.06], [64, 41.6, 1, 1], [73, 54.6, 1, 1], [82, 62.4, 1, 1], [91, 65, 1, 1]]},
            ],
          },
        },
      ],
      apps: {
        intro: 'Use the <a href="#downloads">spacing guide</a> as a reference layer and draw one ball on each mark.',
        steps: {
          animate: [
            'Choose <strong>File › Import › Import to Stage</strong> and pick <code>spacing-guide-1920x1080.png</code>. Name the layer <strong>guide</strong> and click its lock icon.',
            'On the guide layer, click frame 7 and press <kbd>F5</kbd> so the guide shows on every frame.',
            'Add a new layer named <strong>ball</strong>. On frame 1, draw the ball on mark 1 of the <strong>Slow stop</strong> row.',
            'Turn on <strong>Onion Skin</strong> under the Timeline. Press <kbd>F7</kbd> for a blank keyframe on frame 2 and draw on mark 2. Repeat to frame 7.',
            'Press <kbd>Enter</kbd> to play. Hide the guide layer (eye icon) before you export.',
          ],
          tahoma: [
            'Drag <code>spacing-guide-1920x1080.png</code> into the first column of the Xsheet.',
            'Select the guide’s cells from frame 1 to frame 7 and choose <strong>Cells › Fill In Empty Cells</strong>, so the guide shows on every frame.',
            'Click column 2, frame 1, pick the <strong>Brush</strong> tool and draw the ball on mark 1 of the <strong>Slow stop</strong> row.',
            'Turn on onion skin, then draw on frames 2 to 7, one mark per frame.',
            'Press Play under the viewer. Turn off the guide column’s preview toggle before you render.',
          ],
          dreams: [
            'Save <code>spacing-guide-1920x1080.png</code> to Photos or Files, then insert it into a 1920 × 1080 movie on its own track.',
            'Add a new track for the ball and switch to <strong>Flipbook</strong>.',
            'Turn on onion skin in the Flipbook settings so you can see the last drawing.',
            'Draw the ball on mark 1 of the <strong>Slow stop</strong> row, then one drawing per frame up to mark 7.',
            'Tap Play. Hide the guide track before you export.',
          ],
        },
        after: 'Then do it again with the <strong>Even</strong> row and play both. Next, try the <a href="#downloads">bounce guide</a> the same way.',
      },
      downloads: ['spacing-guide', 'bounce-guide', 'timing-print'],
      downloadsIntro: 'Drop a PNG into your app as a reference layer, or print the PDF to draw on paper.',
      check: [
        'Both versions take the same number of frames and end in the same spot.',
        'In the slow stop, each of the last gaps is smaller than the one before.',
        'In the bounce, the ball squashes only on the contact frame.',
        'The guide layer is hidden in your export.',
      ],
      moreSummary: 'paper version, frame chart, history, other apps',
      moreLead: 'Draw a start and a finish. Put seven dots between them twice: once evenly, once crowded at the end. <a href="animation-2d-course.html#animation-2d-thumbnails">Thumbnail templates</a>',
      more: [
        {id: 'timing-text', summary: 'Compare the two stops in words', html: '<p>Both travel the same distance in seven frames. Even spacing moves about 17% of the path every frame, so it stops dead. The slow stop moves 30%, 25%, 20%, 13%, 8%, then 4%. Each gap is smaller than the one before, so it eases in.</p>'},
        {id: 'frame-chart', summary: 'Frame chart', html: `<table><caption>Position along the path, in percent</caption>
<thead><tr><th scope="col">Frame</th><th scope="col">Even</th><th scope="col">Slow stop</th></tr></thead>
<tbody>${EVEN_7.map((e, i) => `<tr><td>${i + 1}</td><td>${Math.round(e)}</td><td>${SLOW_STOP_7[i]}</td></tr>`).join('')}</tbody>
</table>`},
        {id: 'bounce-text', summary: 'Why the bounce works', html: '<p>Gravity makes a falling ball cover more distance every frame, so the gaps grow toward the floor. On the way up, the gaps shrink toward the top. At <a class="glossary-term" href="studio-reference.html?q=Contact%20pose">contact</a>, <a class="glossary-term" href="studio-reference.html?q=Squash%20and%20stretch">squash</a> the ball shorter and wider with its bottom on the floor, then let it spring back.</p>'},
        {id: 'history', summary: 'History · Galileo and falling objects', html: '<p>Galileo rolled balls down ramps in the 1600s and found that a falling object keeps speeding up. Doubling the time quadruples the distance. That is why the gaps in the bounce guide grow. <a href="https://catalogue.museogalileo.it/indepth/GalileosLawFallingBodies.html">Museo Galileo · The law of falling bodies</a></p>'},
        {summary: 'Other apps', html: '<p>The same steps work in any app with layers and frames: import the guide, lock it, draw one ball per mark, hide the guide. On iPad or a Chromebook, <a href="https://2dope.xyz/">2Dope</a> works in the browser. <a href="tool-visuals.html#timelines">Find the timeline in each app</a></p>'},
      ],
      related: 'More motion practice: <a href="animation-2d-easing.html">easing on ones, twos and threes</a> · <a href="breakdowns.html">breakdowns</a> · <a href="anticipation.html">anticipation</a>',
      next: ['animatic.html#comparison-title', 'Apply timing to an animatic'],
    },

    {
      slug: 'animation-2d-easing',
      title: 'Easing on Ones, Twos and Threes',
      lede: 'Same move, fewer drawings. Holding each drawing for two or three frames saves work and changes the feel.',
      ids: {try: 'drawing-easing-lab'},
      try: [{
        text: 'All three balls make the same slow-stop move in <strong>13 frames</strong>. The top one gets a new drawing every frame. The others hold each drawing for 2 or 3 frames. Count the dashed circles: that is how many drawings each one needs.',
        demo: {
          fps: 8,
          alt: 'Three balls make the same easing move. On ones the ball moves every frame with 13 drawings. On twos it steps every second frame with 7 drawings. On threes it jumps every third frame with 5 drawings.',
          tracks: [
            {label: 'On ones', note: 'a new drawing every frame', frames: flat(EASE_OUT_13)},
            {label: 'On twos', note: 'each drawing held 2 frames', frames: flat(onTwos)},
            {label: 'On threes', note: 'each drawing held 3 frames', frames: flat(onThrees)},
          ],
          guide: {key: 'easing-holds-guide', title: 'Ones, twos and threes guide', text: 'The same slow stop drawn on ones, twos and threes, with every drawing numbered.'},
        },
        takeaway: '<a class="glossary-term" href="studio-reference.html?q=Easing">Easing</a> decides where each drawing goes. Ones, twos or threes decide how long each drawing stays. Slow, quiet moves read fine on twos. Fast moves often need ones.',
      }],
      apps: {
        intro: 'Draw the <strong>On twos</strong> row from the <a href="#downloads">guide</a>, holding each drawing for two frames.',
        steps: guideSteps('easing-holds-guide-1920x1080.png', 13, 'ball', {
          animate: 'Turn on <strong>Onion Skin</strong>. Press <kbd>F7</kbd> two frames later for each new drawing, so every drawing holds for two frames. Draw on the next circle each time.',
          tahoma: 'Turn on onion skin. Draw on frames 1, 3, 5, 7, 9, 11 and 13, then select the column and use <strong>Cells › Fill In Empty Cells</strong> so each drawing holds for two frames.',
          dreams: 'Draw one drawing per circle, then drag each drawing’s frame handle so it lasts two frames.',
        }),
        after: 'Play it next to the same move on ones. Which one would you keep for a slow, calm move?',
      },
      downloads: ['easing-holds-guide'],
      check: [
        'Your ball starts and stops on the same frames as the guide.',
        'On twos, every drawing stays on screen for exactly two frames.',
        'The drawings still bunch together near the stop.',
      ],
      moreLead: 'Draw the first and last pose of a move. Between them, draw three poses evenly, then a second version with the poses crowded near the end.',
      more: [
        {id: 'drawing-easing-text', summary: 'Compare the moves in numbers', html: `<p>At 24 fps the move lasts about half a second. On ones it needs 13 drawings, on twos 7, and on threes 5. Each version stops in the same place on the same frame.</p>
<table><caption>Position along the path, in percent</caption>
<thead><tr><th scope="col">Frame</th><th scope="col">Ones</th><th scope="col">Twos</th><th scope="col">Threes</th></tr></thead>
<tbody>${EASE_OUT_13.map((e, i) => `<tr><td>${i + 1}</td><td>${e}</td><td>${onTwos[i]}</td><td>${onThrees[i]}</td></tr>`).join('')}</tbody>
</table>`},
        {summary: 'Ease in, ease out, ease in-out', html: '<p><strong>Ease out</strong> starts fast and settles. <strong>Ease in</strong> starts slow and speeds up. <strong>Ease in-out</strong> is slow at both ends. Pick the one that matches what the object is doing: a thrown ball eases out of the throw, a car eases in as it starts.</p>'},
        {summary: 'History · from exposure sheets to timeline blocks', html: '<p>An exposure sheet told the camera operator how many frames to shoot each drawing. A digital timeline shows the same choice as a block with a length. Animating quiet moments on twos saves drawings for the fast moments that need them.</p>'},
      ],
      related: 'Start with <a href="timing.html">Timing and Spacing</a> if spacing is new.',
      next: ['animatic.html#comparison-title', 'Check the timing of a full shot in the animatic'],
    },

    {
      slug: 'anticipation',
      title: 'Anticipation and Follow-Through',
      lede: 'Before a big move, go the other way first. After it, let it overshoot a little and settle.',
      ids: {try: 'hit-practice'},
      try: [{
        text: 'Both balls launch on <strong>frame 7</strong>. The bottom one squashes back first, stretches as it moves, overshoots the finish and settles.',
        demo: {
          fps: 8,
          alt: 'Two balls launch on frame 7. The top one just slides and stops dead. The bottom one squashes back first, stretches as it moves, overshoots the finish and settles back.',
          tracks: [
            {label: 'No anticipation', note: 'starts and stops suddenly', frames: flat([10, 10, 10, 10, 10, 10, 35, 60, 85, 90, 90, 90, 90, 90, 90, 90])},
            {label: 'Wind-up and settle', note: 'back first, overshoot after', frames: [[10, 0, 1, 1], [10, 0, 1, 1], [8, 0, 1.08, 0.92], [6, 0, 1.15, 0.85], [5, 0, 1.2, 0.8], [5, 0, 1.2, 0.8], [30, 0, 0.85, 1.15], [55, 0, 0.85, 1.15], [80, 0, 0.9, 1.1], [95, 0, 1, 1], [97, 0, 1, 1], [94, 0, 1, 1], [91, 0, 1, 1], [90, 0, 1, 1], [90, 0, 1, 1], [90, 0, 1, 1]]},
          ],
          guide: {key: 'anticipation-guide', title: 'Anticipation guide', text: 'A wind-up, a launch on frame 7 and a settle, next to the same move without them.'},
        },
        takeaway: '<a class="glossary-term" href="studio-reference.html?q=Anticipation">Anticipation</a> tells the audience something is about to happen. <a class="glossary-term" href="studio-reference.html?q=Follow-through">Follow-through</a> shows the move had force. Keep the main hit on the same frame and add the wind-up before it.',
      }],
      apps: {
        intro: 'Draw the <strong>Wind-up and settle</strong> row from the <a href="#downloads">guide</a>. Squash on the wind-up, stretch on the fast frames.',
        steps: guideSteps('anticipation-guide-1920x1080.png', 16, 'ball'),
        after: 'Want a sound cue? Import the <a href="#downloads">hit track</a> and put the launch drawing on a hit.',
      },
      downloads: ['anticipation-guide', 'hit-track'],
      check: [
        'The ball moves back a little before it launches.',
        'The launch happens on the same frame in both versions.',
        'The ball goes past the finish, then settles back.',
      ],
      moreLead: 'Thumbnail three poses for any action: the wind-up, the hit and the settle. Stick figures are fine.',
      more: [
        {summary: 'Where you see it', html: '<p>A jump starts with a crouch. A throw starts with the arm going back. A door slam ends with a small bounce. Anything heavy or fast needs more wind-up; anything light needs less.</p>'},
        {summary: 'History · Neighbours (1952)', html: '<p>In <cite>Neighbours</cite>, Norman McLaren animated live actors one frame at a time, a technique called pixilation. Every big move gets a clear pose before it. <a href="https://www.nfb.ca/film/neighbours_voisins/">National Film Board of Canada · Neighbours</a></p>'},
      ],
      related: 'Time your hits to sound in <a href="sound-ruler.html">Sound ruler</a>.',
      next: ['animatic.html#comparison-title', 'Time a cue in an animatic'],
    },

    {
      slug: 'breakdowns',
      title: 'Keys and Breakdowns',
      lede: 'Same start, same finish. The drawing in the middle decides the path.',
      ids: {try: 'compare-reaches'},
      try: [{
        text: 'A hand reaches past a counter in <strong>13 frames</strong>. Both versions have the same first and last drawing. Only the middle drawing, the <strong>breakdown</strong>, is different.',
        demo: {
          bounce: true, fps: 8,
          alt: 'Two hands travel from left to right past a counter. The top one moves in a straight line and passes through the counter. The bottom one lifts into an arc over the counter because its middle drawing is higher.',
          tracks: [
            {label: 'Low breakdown', note: 'slides through the counter', frames: reachStraight, block: [55, 72, 35]},
            {label: 'Lifted breakdown', note: 'arcs over it', frames: reachArc, block: [55, 72, 35]},
          ],
          guide: {key: 'breakdown-arc-guide', title: 'Breakdown arc guide', text: 'Start, finish and two breakdowns for a reach over a counter, with every drawing numbered.'},
        },
        takeaway: 'Draw the <a class="glossary-term" href="studio-reference.html?q=Key%20pose">keys</a> first, then the <a class="glossary-term" href="studio-reference.html?q=Breakdown">breakdown</a>, then the in-betweens. A lifted breakdown turns a slide into an <a class="glossary-term" href="studio-reference.html?q=Arcs">arc</a>.',
      }],
      apps: {
        intro: 'Draw the <strong>Lifted breakdown</strong> row from the <a href="#downloads">guide</a>: drawing 1, drawing 13, then drawing 7, then the rest.',
        steps: guideSteps('breakdown-arc-guide-1920x1080.png', 13, 'hand', {
          animate: 'Turn on <strong>Onion Skin</strong>. Draw circle 13 on frame 13, then circle 7 on frame 7. Fill in the other circles with <kbd>F7</kbd> keyframes.',
          tahoma: 'Turn on onion skin. Draw frame 13, then frame 7, then fill in the frames between them.',
          dreams: 'Draw circle 1, circle 7 and circle 13 first, then fill in the drawings between them.',
        }),
        after: 'Then put a dot on the hand in every drawing on a new layer. Any dot that leaves the curve is a drawing to fix.',
      },
      downloads: ['breakdown-arc-guide'],
      check: [
        'The first and last drawings match the guide.',
        'The middle drawing lifts the hand over the counter.',
        'Dots on every drawing make one smooth curve.',
      ],
      moreLead: 'Thumbnail the start, middle and end pose of a reach. Draw one arrow through all three to show the path.',
      more: [
        {summary: 'Keys, breakdowns and in-betweens', html: '<p><strong>Keys</strong> are the story poses: start and finish. The <strong>breakdown</strong> is the drawing in between that decides the path and the feel. <strong>In-betweens</strong> fill the gaps, closer together near the keys and wider in the middle.</p>'},
        {summary: 'History · Gertie the Dinosaur (1914)', html: '<p>Winsor McCay planned the important positions first and filled in the action between them. <a href="https://www.loc.gov/static/programs/national-film-preservation-board/documents/gertie2.pdf">Library of Congress · Gertie the Dinosaur essay (PDF)</a></p>'},
        {summary: 'Reading', html: '<p>Richard Williams, <cite>The Animator’s Survival Kit</cite>, “Extremes and Breakdowns” (p. 48) and “Keys” (p. 57).</p>'},
      ],
      related: 'Check a finished shot with <a href="shot-check.html">Check your shot</a>.',
      next: ['weight.html', 'Check weight and foot contact'],
    },

    {
      slug: 'weight',
      title: 'Weight and Foot Contact',
      lede: 'A step feels heavy when the foot stays put while the body moves over it.',
      ids: {try: 'step-title'},
      try: [{
        text: 'The ball is a heel taking one step. Watch the <strong>purple mark</strong> on the floor. Does the heel stay on it, or slide?',
        demo: {
          fps: 8,
          alt: 'Two heels take a step. The top one lands on a purple floor mark and stays there for eight frames before lifting. The bottom one lands on the mark and keeps sliding forward, as if on ice.',
          tracks: [
            {label: 'Planted', note: 'stays on the mark', mark: 40, frames: [[10, 0, 1, 1], [22, 6, 1, 1], [34, 4, 1, 1], ...Array(8).fill([40, 0, 1, 1]), [44, 8, 1, 1], [56, 16, 1, 1], [70, 10, 1, 1], [82, 0, 1, 1], [82, 0, 1, 1]]},
            {label: 'Sliding', note: 'skates across the mark', mark: 40, frames: [[10, 0, 1, 1], [22, 6, 1, 1], [34, 4, 1, 1], ...[40, 43, 46, 49, 52, 55, 58, 61].map((x) => [x, 0, 1, 1]), [64, 8, 1, 1], [72, 16, 1, 1], [80, 10, 1, 1], [82, 0, 1, 1], [82, 0, 1, 1]]},
          ],
          guide: {key: 'foot-plant-guide', title: 'Foot plant guide', text: 'One step with the heel planted on a floor mark for eight frames.'},
        },
        takeaway: 'While a foot holds the body’s <a class="glossary-term" href="studio-reference.html?q=Weight">weight</a>, it does not move. Put a mark where it lands and check every drawing against it.',
      }],
      apps: {
        intro: 'Draw the <strong>Planted</strong> row from the <a href="#downloads">guide</a>. Drawing 4 lands on the purple mark and holds there for 8 frames.',
        steps: guideSteps('foot-plant-guide-1920x1080.png', 16, 'foot', {
          animate: 'Turn on <strong>Onion Skin</strong>. Draw circles 1 to 4 on frames 1 to 4 with <kbd>F7</kbd>. Click frame 11 and press <kbd>F5</kbd> so drawing 4 holds still, then draw circles 5 to 8 on frames 12 to 15.',
          tahoma: 'Turn on onion skin. Draw circles 1 to 4 on frames 1 to 4. Leave frames 5 to 11 empty and fill them with <strong>Cells › Fill In Empty Cells</strong> so drawing 4 holds, then draw circles 5 to 8 on frames 12 to 15.',
          dreams: 'Draw circles 1 to 4, drag drawing 4’s frame handle so it lasts 8 frames, then draw circles 5 to 8.',
        }),
        after: 'In your own walk, draw a small mark on a separate layer where each foot lands, and step through to check for slides.',
      },
      downloads: ['foot-plant-guide'],
      check: [
        'The heel lands on the mark.',
        'It stays exactly on the mark until it lifts.',
        'Nothing slides when you step through frame by frame.',
      ],
      moreLead: 'Draw a ground line and two moments: where the foot lands and where the weight settles.',
      more: [
        {id: 'walk-cycle', summary: 'The four poses of a walk', html: '<ol><li><strong>Contact.</strong> The front heel touches the ground. Mark it.</li><li><strong>Down.</strong> Weight loads onto that leg and the hips drop.</li><li><strong>Passing.</strong> The other leg swings past while the planted foot stays put.</li><li><strong>Up.</strong> The body rises and the heel peels off before the next contact.</li></ol>'},
        {summary: 'History · Muybridge’s walking photographs', html: '<p>In the 1880s, Eadweard Muybridge photographed people walking, one picture at a time. Find the frame where the shoe lands and the frames where it stays still. <a href="https://www.loc.gov/pictures/item/2002719474/">Library of Congress · Muybridge locomotion plate</a></p>'},
        {summary: 'Reading', html: '<p>Richard Williams, <cite>The Animator’s Survival Kit</cite>, “Walks” (pp. 102–108).</p>'},
      ],
      related: 'Plan the path first in <a href="breakdowns.html">Keys and Breakdowns</a>.',
      next: ['game-animation.html', 'Apply foot contact to a game action'],
    },

    {
      slug: 'storyboarding',
      title: 'Storyboarding Fundamentals',
      lede: 'Each panel has one job: show the viewer the next thing they need to know.',
      ids: {try: 'board-text', apps: 'practice-title'},
      try: [{
        text: 'Three panels tell one small story: a character <strong>notices</strong> a cup, <strong>reaches</strong>, and <strong>touches</strong> it.',
        compare: [
          {img: 'assets/simple/panel-01-notice.png', alt: 'Panel 1: the character sits and looks at a cup on a table.', label: '1 · Notice'},
          {img: 'assets/simple/panel-02-reach.png', alt: 'Panel 2: the character stretches an arm toward the cup.', label: '2 · Reach'},
          {img: 'assets/simple/panel-03-arrive.png', alt: 'Panel 3: the character’s hand touches the cup.', label: '3 · Contact'},
        ],
        choice: {
          question: 'Cut panel 1. What does the viewer lose?',
          options: [
            {label: 'Why the hand moves', correct: true, feedback: 'Without the look first, the reach has no reason. Show the cause before the effect.'},
            {label: 'Where the table is', feedback: 'Panels 2 and 3 still show the table. What they don’t show is the character noticing the cup.'},
            {label: 'Nothing', feedback: 'Panel 1 is the reason for the reach. Without it, the hand just moves.'},
          ],
        },
        takeaway: 'Show the cause, then the effect. Under each panel, write the action, the camera and any sound.',
      }],
      apps: {
        intro: 'Board three panels of your own idea, one drawing per panel, each held long enough to read.',
        steps: {
          animate: [
            'Make a new 1920 × 1080 document at 24 fps.',
            'On frame 1, draw panel 1. Click frame 24 and press <kbd>F5</kbd> to hold it for one second.',
            'Click frame 25, press <kbd>F7</kbd> and draw panel 2. Hold it to frame 48. Do the same for panel 3.',
            'Press <kbd>Enter</kbd> to play. Does each panel stay up long enough to read?',
          ],
          tahoma: [
            'Make a new 1920 × 1080 scene at 24 fps.',
            'Click column 1, frame 1 and draw panel 1.',
            'Draw panel 2 on frame 25 and panel 3 on frame 49. Select frames 1 to 72 and choose <strong>Cells › Fill In Empty Cells</strong> so each panel holds.',
            'Press Play. Does each panel stay up long enough to read?',
          ],
          dreams: [
            'Make a new 1920 × 1080 movie and switch to <strong>Flipbook</strong>.',
            'Draw panel 1, then panel 2, then panel 3, one drawing each.',
            'Drag each drawing’s frame handle so it lasts about one second.',
            'Tap Play. Does each panel stay up long enough to read?',
          ],
        },
        after: 'Prefer paper? Print the <a href="#downloads">storyboard worksheet</a> and photograph it.',
      },
      downloads: ['storyboard-worksheet', 'thumbnail-notes'],
      check: [
        'A classmate can tell what happens from the panels alone.',
        'The cause comes before the effect.',
        'Each panel has a note: action, camera, sound.',
      ],
      moreLead: 'Thumbnail a setup, a reveal and a reaction. Under each, jot the action and any camera or sound cue.',
      more: [
        {id: 'board-production-notes', summary: 'What to write under each panel', html: '<ul><li><strong>Label:</strong> SEQ 01 · SC 01 · SH 01 · P 02.</li><li><strong>Action:</strong> what the viewer sees. “Right hand reaches screen right toward the cup.”</li><li><strong>Camera:</strong> the framing, and whether it holds or moves. “Medium-wide, hold.”</li><li><strong>Sound:</strong> dialogue, sound effects and music, each on its own line.</li><li><strong>Time:</strong> how long the panel stays up, in seconds or frames.</li></ul>'},
        {summary: 'Shot sizes and keeping direction', html: '<p>Start wide to show where things are, then move closer when a detail matters. Keep the cup on the same side of the screen across a cut, so the viewer doesn’t get turned around.</p>'},
        {summary: 'History · Miyazaki’s shot plans', html: '<p>The Academy Museum’s Hayao Miyazaki exhibition paired storyboards with finished cels. A board lets a team change the order with a few sketches. <a href="https://www.academymuseum.org/exhibitions/hayao-miyazaki">Academy Museum · Hayao Miyazaki exhibition</a></p>'},
        {summary: 'Reading', html: '<p>Marcos Mateu-Mestre, <a href="https://titanbooks.com/5227-framed-ink/"><cite>Framed Ink</cite></a>. Pixar in a Box: <a href="https://www.khanacademy.org/computing/pixar/storytelling/film-grammar/v/storyboarding-scene">Storyboarding</a> and <a href="https://www.khanacademy.org/partner-content/hass-storytelling/storytelling-pixar-in-a-box/ah-piab-film-grammar/v/basic-shot-type">Basic shot types</a>.</p>'},
      ],
      related: 'Frame each panel in <a href="staging.html">Storyboard to Layout</a>.',
      next: ['animatic.html', 'Time your panels in an animatic'],
    },

    {
      slug: 'staging',
      title: 'Storyboard to Layout',
      lede: 'Frame the shot so the viewer can see what the character is reaching for.',
      ids: {try: 'compare-shots'},
      try: [{
        text: 'The same reach, framed two ways.',
        compare: [
          {img: 'assets/simple/staging-wide.png', alt: 'Wide shot: the character, the arm and the cup on the table are all in frame.', label: 'Wide'},
          {img: 'assets/simple/staging-tight.png', alt: 'Tight shot: the character’s head and arm fill the frame. The cup is cut off at the right edge.', label: 'Tight'},
        ],
        choice: {
          question: 'Which shot shows what the hand is reaching for?',
          options: [
            {label: 'Wide', correct: true, feedback: 'The cup is in frame, so the reach reads. Leave room for the longest part of the action.'},
            {label: 'Tight', feedback: 'The cup is cut off at the edge, so the viewer can’t see the goal.'},
          ],
        },
        takeaway: 'Keep the character, the target and the path between them in frame. Leave room for the longest reach.',
      }],
      apps: {
        intro: 'Lay out one shot from your board on three layers so you can move things around.',
        steps: {
          animate: [
            'Make a new 1920 × 1080 document. Add three layers: <strong>background</strong>, <strong>prop</strong> and <strong>character</strong>.',
            'Draw a rough room on background and a cup on prop.',
            'On character, draw the pose at its <strong>furthest reach</strong>.',
            'Is the hand, the cup and the space between them inside the stage? If not, move the layers or make the shot wider.',
          ],
          tahoma: [
            'Make a new 1920 × 1080 scene. Use three columns: background, prop and character.',
            'Draw a rough room in column 1 and a cup in column 2.',
            'In column 3, draw the pose at its <strong>furthest reach</strong>.',
            'Turn on the camera box. Is the hand, the cup and the space between them inside it? If not, move a column or widen the camera.',
          ],
          dreams: [
            'Make a new 1920 × 1080 movie with three tracks: background, prop and character.',
            'Draw a rough room on background and a cup on prop.',
            'On character, draw the pose at its <strong>furthest reach</strong>.',
            'Is the hand, the cup and the space between them on screen? If not, move a track or make the shot wider.',
          ],
        },
      },
      downloads: ['thumbnail-notes'],
      check: [
        'The target is in frame.',
        'The furthest reach fits without touching the edge.',
        'Background, prop and character are on separate layers.',
      ],
      moreLead: 'Draw a camera rectangle on paper. Place the character and the target, then draw an arrow for the longest movement.',
      more: [
        {summary: 'Board, layout, background', html: '<ul><li><strong>Storyboard:</strong> which moments the viewer sees.</li><li><strong>Layout:</strong> where the camera, character and prop sit in the frame.</li><li><strong>Background:</strong> the space behind the action, with enough contrast around the hand and cup to read.</li></ul>'},
        {summary: 'History · Lotte Reiniger’s cut-paper staging', html: '<p>Lotte Reiniger animated jointed silhouettes for <cite>The Adventures of Prince Achmed</cite> (1926), on a lit glass table under a camera. Try it: keep the background still, move the figure, and find where the reach has the clearest outline. <a href="https://www.bfi.org.uk/sight-and-sound/features/scissors-make-films-lotte-reiniger-creating-her-magical-animations/">BFI · Reiniger explains her process</a></p>'},
      ],
      related: 'Plan the panels first in <a href="storyboarding.html">Storyboarding Fundamentals</a>.',
      next: ['animatic.html', 'Put the shot in an animatic'],
    },

    {
      slug: 'animatic',
      title: 'Storyboard to Animatic',
      lede: 'Put your panels on a timeline with rough sound, and check that they tell the same story.',
      ids: {try: 'comparison-title'},
      try: [{
        text: 'A five-second animatic at 24 fps. Each panel holds for a set number of frames. A cup <strong>tap</strong> is the only sound.',
        compare: [
          {img: 'assets/simple/panel-01-notice.png', alt: 'Panel 1: the character looks at a cup on the table.', label: 'Frames 1–36 · Notice'},
          {img: 'assets/simple/panel-02-reach.png', alt: 'Panel 2: the character reaches toward the cup.', label: 'Frames 37–84 · Reach'},
          {img: 'assets/simple/panel-03-arrive.png', alt: 'Panel 3: the hand touches the cup.', label: 'Frames 85–120 · Contact'},
        ],
        choice: {
          question: 'On which frame should the tap play?',
          options: [
            {label: 'Frame 73', feedback: 'That’s 12 frames before the hand arrives. The viewer hears a tap with nothing touching.'},
            {label: 'Frame 85', correct: true, feedback: 'Frame 85 is the first frame of Contact, so sound and picture agree.'},
            {label: 'Frame 97', feedback: 'That’s half a second after contact. The tap feels late and disconnected.'},
          ],
        },
        takeaway: 'Line the sound up with the panel where the change happens. If you change a hold, move the sound with it.',
      }],
      apps: {
        intro: 'Rebuild this animatic from the <a href="#downloads">starter</a>, then swap in your own panels.',
        steps: {
          animate: [
            'Unzip the starter. Make a new 1920 × 1080 document at 24 fps.',
            'Choose <strong>File › Import › Import to Stage</strong> for each panel: <code>01</code> on frame 1, <code>02</code> on frame 37, <code>03</code> on frame 85. Use <kbd>F7</kbd> for a blank keyframe before each one.',
            'Click frame 120 and press <kbd>F5</kbd> so the last panel holds.',
            'Add a layer named <strong>sound</strong>. Import the WAV to the Library, then click frame 85 on that layer, press <kbd>F7</kbd> and drag the WAV onto the stage. Set its <strong>Sync</strong> to <strong>Stream</strong>.',
            'Press <kbd>Enter</kbd> to play. Does the tap land when the hand touches?',
          ],
          tahoma: [
            'Unzip the starter. Make a new 1920 × 1080 scene at 24 fps.',
            'Drag the three panel PNGs into column 1 at frames 1, 37 and 85.',
            'Select frames 1 to 120 in that column and choose <strong>Cells › Fill In Empty Cells</strong>.',
            'Drag the WAV into column 2 and move it so it starts on frame 85.',
            'Press Play. Does the tap land when the hand touches?',
          ],
          dreams: [
            'Unzip the starter in Files. Make a new 1920 × 1080 movie at 24 fps.',
            'Insert the three panels on one track. Make them last 36, 48 and 36 frames.',
            'Insert the WAV on its own track and drag it to start where panel 3 starts.',
            'Tap Play. Does the tap land when the hand touches?',
          ],
        },
        after: 'Now change how long Notice holds. Move the tap so it still lands on the first frame of Contact.',
      },
      downloads: ['animatic-starter', 'storyboard-worksheet', 'lamp-rough'],
      check: [
        'Each panel stays up long enough to read.',
        'The sound lands on the panel where the change happens.',
        'The whole shot plays at 24 fps from frame 1.',
      ],
      moreLead: 'Mark a beat under your paper thumbnails: a tick under the panel where the viewer should see or hear the change.',
      more: [
        {id: 'starter', summary: 'What’s in the starter', html: '<p>Three PNG panels, a timing chart (CSV) and a short WAV of the cup tap. Read <code>START-HERE.txt</code> first. If your app counts from frame 0, place the panels at 0, 36 and 84.</p>'},
        {id: 'rough-shot-handoff', summary: 'From animatic to rough shot', html: '<ol><li><strong>Make.</strong> Pick one shot. Block its start, change and result with simple shapes at the planned frames.</li><li><strong>Share.</strong> Send a playable clip with the shot ID, length and the frame of the key change.</li><li><strong>Check.</strong> A teammate drops it into the cut and checks that the length and the change match the animatic.</li></ol><p>Sample note: SH02 v02 · 1920 × 1080 · 24 fps · 3 seconds · switch clicks on frame 49.</p>'},
        {id: 'lamp-transcript', summary: 'The lamp rough shot, frame by frame', html: '<ul><li>Frames 1–24: the lamp is off.</li><li>Frames 25–48: a hand reaches toward the switch.</li><li>Frame 49: the switch clicks and the light comes on.</li><li>Frames 50–72: the lit lamp holds.</li></ul>'},
        {id: 'vowel-map', summary: 'Mouth shapes for a line of dialogue', html: '<p>Say the line out loud first and find the stressed vowel. A few clear mouth shapes carry the phrase. M, B and P all close the lips. <a href="assets/devkit-vowel-shape-map.png">Save the vowel shape map (PNG)</a>. More in <a href="vocal-timing.html">Vocal timing</a>.</p>'},
        {id: '2dope-story', summary: 'Using 2Dope instead', html: '<p>In 2Dope, set up the three panels in Story, then use Timing to check the holds against the chart. <a href="app-manuals.html">Find the 2Dope manual</a>.</p>'},
        {id: 'history', summary: 'History · Begone Dull Care (1949)', html: '<p>The Oscar Peterson Trio recorded the music first. Evelyn Lambart and Norman McLaren then painted and scratched straight onto film to follow the rhythm. <a href="https://www.nfb.ca/film/begone_dull_care/">National Film Board of Canada · Begone Dull Care</a></p>'},
      ],
      related: 'Find hits by frame in <a href="sound-ruler.html">Sound as a Ruler</a>.',
      next: ['rough-shot.html', 'Turn one shot into a rough shot'],
    },

    {
      slug: 'sound-ruler',
      title: 'Sound as a Ruler',
      lede: 'Every sound happens on a frame. Find the frame, and you know where the contact goes.',
      ids: {try: 'seconds-to-frames'},
      try: [
        {
          text: 'At 24 fps, one second is 24 frames. Frames start at 1, so: <strong>frame = seconds × 24 + 1</strong>.',
          choice: {
            question: 'A clap happens at 1.25 seconds. Which frame?',
            options: [
              {label: 'Frame 25', feedback: 'Frame 25 is 1 second. 1.25 × 24 = 30, plus 1 is 31.'},
              {label: 'Frame 30', feedback: 'Close. 1.25 × 24 = 30, but frames start at 1, so add 1.'},
              {label: 'Frame 31', correct: true, feedback: '1.25 × 24 = 30, plus 1 because frames start at 1.'},
            ],
          },
        },
        {
          text: 'A bouncing ball touches the floor <strong>3 frames after</strong> the drum hit.',
          choice: {
            question: 'How will it feel?',
            options: [
              {label: 'In sync', feedback: 'Three frames late is enough to notice. On the hit, or one or two frames before, feels in sync.'},
              {label: 'Late and sluggish', correct: true, feedback: 'Landing after the sound feels slow. Move the contact onto the hit, or one frame before it.'},
            ],
          },
          takeaway: 'Put each contact on the hit frame, or one frame before. Close hits mean short, low bounces; far-apart hits mean tall ones.',
        },
      ],
      apps: {
        intro: 'Animate a 4-second bounce to the <a href="#downloads">hit track</a>. Put the ball on the floor on every hit.',
        steps: {
          animate: [
            'Make a new 1920 × 1080 document at 24 fps.',
            'Choose <strong>File › Import › Import to Library</strong> and pick the WAV. Add a layer named <strong>sound</strong>, select frame 1, and pick the WAV under <strong>Sound</strong> in the Properties panel. Set <strong>Sync</strong> to <strong>Stream</strong>.',
            'Drag the playhead slowly. Where the waveform jumps up is a hit. Write down each hit’s frame.',
            'On a <strong>ball</strong> layer, draw the ball on the floor on each hit frame, then the top of each bounce halfway between.',
            'Fill in the in-betweens and press <kbd>Enter</kbd> to play with sound.',
          ],
          tahoma: [
            'Make a new 1920 × 1080 scene at 24 fps.',
            'Drag the WAV into the Xsheet. It gets its own sound column.',
            'Step down the frames and watch the waveform in the sound column. Where it jumps is a hit. Write down each hit’s frame.',
            'In another column, draw the ball on the floor on each hit frame, then the top of each bounce halfway between.',
            'Fill in the in-betweens and press Play with sound on.',
          ],
          dreams: [
            'Make a new 1920 × 1080 movie at 24 fps.',
            'Insert the WAV from Files onto its own track.',
            'Scrub the playhead slowly. Where the waveform jumps is a hit. Write down each hit’s frame.',
            'On a Flipbook track, draw the ball on the floor at each hit, then the top of each bounce halfway between.',
            'Fill in the in-betweens and tap Play.',
          ],
        },
        after: 'Start a <strong>sound map</strong> for your film: one line per sound, like “door slam · 2.25 s · frame 55”.',
      },
      downloads: ['hit-track', 'bounce-guide'],
      check: [
        'The ball touches the floor on every hit, or one frame before.',
        'Short gaps between hits give low bounces, long gaps tall ones.',
        'You wrote down the frame of every hit.',
      ],
      moreLead: 'Play the track with your eyes closed and tap the table on every hit. Draw a line with a tick for each hit, then thumbnail the ball on each tick.',
      more: [
        {summary: 'Bring to class', html: '<ul><li>Your 4-second bounce as an MP4 with the track.</li><li>Your sound map: the frame of each hit and each contact.</li><li>One question: which contact still feels early or late, and by how many frames?</li></ul>'},
      ],
      related: 'Check your drawings with <a href="shot-check.html">Check your shot</a>.',
      next: ['vocal-timing.html', 'Time a line of dialogue'],
    },

    {
      slug: 'vocal-timing',
      title: 'Vocal Timing and Mouth Shapes',
      lede: 'Lip sync is a few clear shapes, on time, held long enough to read.',
      ids: {try: 'mouth-shapes'},
      try: [
        {
          text: 'You don’t need one drawing per letter. Four vowel shapes and a closed mouth cover most lines.',
          image: ['assets/devkit-vowel-shape-map.png', 'Vowel shape map. Open: map, ah. Spread: see, keep. Rounded: food, moon. Relaxed: the first vowel in about. M, B and P close the lips.', 840, 1200],
        },
        {
          text: 'The word “map” starts on frame 30.',
          choice: {
            question: 'Where should the mouth start to move?',
            options: [
              {label: 'Frame 27 to 30', correct: true, feedback: 'On the sound or up to 3 frames before reads in sync. Early looks right; late looks dubbed.'},
              {label: 'Frame 33', feedback: 'Three frames after the sound looks dubbed. Move the mouth earlier, never later.'},
            ],
          },
        },
        {
          text: 'You drew a mouth shape that lasts only 1 frame.',
          choice: {
            question: 'Will the viewer see it?',
            options: [
              {label: 'Yes', feedback: 'At 24 fps, a 1-frame shape mostly flickers by. Hold each shape at least 2 frames.'},
              {label: 'Barely', correct: true, feedback: 'Hold every shape at least 2 frames, and close the mouth in the pauses.'},
            ],
          },
          takeaway: 'Open on the loudest vowel, close for M, B, P and the pauses, and hold every shape at least 2 frames.',
        },
      ],
      apps: {
        intro: 'Lip sync the <a href="#downloads">vocal line</a>, or record your own 5-second line on your phone.',
        steps: {
          animate: [
            'Make a new 1920 × 1080 document at 24 fps. Import the line to the Library and put it on a <strong>sound</strong> layer with <strong>Sync</strong> set to <strong>Stream</strong>.',
            'Drag the playhead slowly. Write down the frame where each word starts.',
            'Draw the head on a <strong>head</strong> layer. Add a <strong>mouth</strong> layer above it.',
            'On the mouth layer, put a keyframe (<kbd>F7</kbd>) on each word’s start frame, or 1 to 3 frames before, and draw its shape from the map.',
            'Press <kbd>Enter</kbd> to play with sound. Nudge any word that feels late.',
          ],
          tahoma: [
            'Make a new 1920 × 1080 scene at 24 fps. Drag the line into the Xsheet so it gets a sound column.',
            'Step down the frames and write down where each word starts.',
            'Draw the head in one column. Use the next column for the mouth.',
            'In the mouth column, draw each word’s shape on its start frame, or 1 to 3 frames before. Fill the gaps with <strong>Cells › Fill In Empty Cells</strong>.',
            'Press Play with sound on. Nudge any word that feels late.',
          ],
          dreams: [
            'Make a new 1920 × 1080 movie at 24 fps. Insert the line on its own track.',
            'Scrub slowly and write down where each word starts.',
            'Draw the head on one track and the mouth on a Flipbook track above it.',
            'Draw one mouth per word and drag each so it starts on its word, or 1 to 3 frames before.',
            'Tap Play. Nudge any word that feels late.',
          ],
        },
        after: 'Then add one head tilt or brow lift on the strongest word.',
      },
      downloads: ['vocal-line', 'vowel-map'],
      check: [
        'Each mouth starts on its word, or up to 3 frames before.',
        'The mouth closes for M, B, P and in the pauses.',
        'No shape lasts only 1 frame.',
      ],
      moreLead: 'Listen to the line three times. Mark where each word starts, the loudest vowel, and the pauses. Draw one mouth per word with its frame number under it.',
      more: [
        {summary: 'History · Drawing to a recorded voice', html: '<p>Once sound film arrived in the late 1920s, studios recorded voices first. Animators read the track frame by frame and wrote the sounds onto exposure sheets, so every mouth landed on the right frame.</p>'},
        {summary: 'Bring to class', html: '<ul><li>Your line as an MP4 with sound.</li><li>A sound map: each word, its frame, and the shape you chose.</li><li>One question: which word still feels late, and by how many frames?</li></ul>'},
        {summary: 'Reading', html: '<p>Richard Williams, <cite>The Animator’s Survival Kit</cite>, pp. 304–308 and 314, on mouth shapes, phrasing and attitude.</p>'},
      ],
      related: 'Find hits by frame in <a href="sound-ruler.html">Sound as a Ruler</a>.',
      next: ['animatic.html', 'Put the line in an animatic'],
    },

    {
      slug: 'game-animation',
      title: 'Game Animation and Economy of Motion',
      lede: 'Spend your drawings where the player needs to see that the action worked.',
      ids: {try: 'game-practice'},
      try: [{
        text: 'A hand presses a switch (the <strong>purple mark</strong>). Both versions hit it on the same frame. One spends its drawings on the press. The other holds three poses.',
        demo: {
          fps: 12,
          alt: 'Two hands press a switch at a purple mark. The top one pulls back, shoots forward, squashes on contact and eases back. The bottom one jumps between three held poses: ready, contact and back.',
          tracks: [
            {label: 'Drawings on the press', note: 'wind-up, squash, recover', mark: 60, frames: [[20, 0, 1, 1], [12, 0, 1, 1], [36, 0, 1, 1], [60, 0, 1, 1], [62, 0, 0.75, 1.2], [62, 0, 0.75, 1.2], [62, 0, 0.75, 1.2], [62, 0, 0.75, 1.2], [62, 0, 0.75, 1.2], [50, 0, 1, 1], [50, 0, 1, 1], [36, 0, 1, 1], [36, 0, 1, 1], [20, 0, 1, 1], [20, 0, 1, 1]]},
            {label: 'Sparse', note: 'three held poses', mark: 60, frames: [[20, 0, 1, 1], [20, 0, 1, 1], [20, 0, 1, 1], [60, 0, 1, 1], [60, 0, 1, 1], [60, 0, 1, 1], [60, 0, 1, 1], [60, 0, 1, 1], [60, 0, 1, 1], [20, 0, 1, 1], [20, 0, 1, 1], [20, 0, 1, 1], [20, 0, 1, 1], [20, 0, 1, 1], [20, 0, 1, 1]]},
          ],
        },
        takeaway: 'Keep the contact on the same frame as the game event. Then add drawings only where they make the press easier to read: the wind-up and the squash.',
      }],
      apps: {
        intro: 'Animate a 15-frame button press at 12 fps. The hand touches the switch on frame 4.',
        steps: {
          animate: [
            'Make a new document at 12 fps. Draw a switch on a locked <strong>switch</strong> layer.',
            'On a <strong>hand</strong> layer, draw three poses: ready on frame 1, contact on frame 4, back to ready on frame 10. Hold each with <kbd>F5</kbd> to frame 15.',
            'Play it. This is the sparse version.',
            'Now add a pull-back on frame 2 and a squash on frame 5 with <kbd>F7</kbd>. Contact stays on frame 4.',
            'Play both. Which press reads better?',
          ],
          tahoma: [
            'Make a new scene at 12 fps. Draw a switch in column 1 and fill it to frame 15.',
            'In column 2, draw ready on frame 1, contact on frame 4, ready on frame 10. Fill the gaps with <strong>Cells › Fill In Empty Cells</strong>.',
            'Play it. This is the sparse version.',
            'Now draw a pull-back on frame 2 and a squash on frame 5. Contact stays on frame 4.',
            'Play both. Which press reads better?',
          ],
          dreams: [
            'Make a new movie at 12 fps. Draw a switch on its own track.',
            'On a Flipbook track, draw ready, contact and ready. Make them last 3, 6 and 6 frames.',
            'Play it. This is the sparse version.',
            'Now add a pull-back before contact and a squash after it, keeping contact on frame 4.',
            'Play both. Which press reads better?',
          ],
        },
        after: 'Export each pose or the strip as PNGs for your game engine.',
      },
      downloads: [],
      check: [
        'Contact happens on frame 4 in both versions.',
        'The extra drawings are on the wind-up and the squash.',
        'The player can tell when they can press again.',
      ],
      moreLead: 'Thumbnail three beats: input, contact and ready again. Star the cue the player needs to notice.',
      more: [
        {summary: 'Ticks, drawings and the screen', html: '<p>A game updates on a clock of <strong>ticks</strong>, often 60 a second. A drawing can hold for many ticks, like an X-sheet. Your drawing plan changes what the player sees between events; the game keeps those events on the same ticks.</p><p>In Godot, <code>AnimatedSprite2D</code> uses <code>SpriteFrames</code> to store drawings and their durations. <a href="https://docs.godotengine.org/en/stable/classes/class_spriteframes.html">Godot SpriteFrames documentation</a></p>'},
        {summary: 'History · Pac-Man, Prince of Persia, Another World', html: '<ul><li><strong>Pac-Man (1980):</strong> one opening-and-closing mouth tells you the action. <a href="https://www.gamedeveloper.com/audio/postmortem-i-pac-man-i-iwatani-s-rhapsody-in-yellow">Iwatani’s postmortem</a></li><li><strong>Prince of Persia (1989):</strong> Jordan Mechner traced video of his brother for the moves. <a href="https://www.jordanmechner.com/en/library/">Mechner’s reference footage</a></li><li><strong>Another World (1991):</strong> Éric Chahi used bold shapes and timing for tension. <a href="https://www.gdcvault.com/play/1014630/classic-game-postmortem-out-of">Chahi’s GDC postmortem</a></li></ul>'},
      ],
      related: 'Plan holds in <a href="animation-2d-easing.html">Easing on Ones, Twos and Threes</a>.',
      next: ['animation-2d-course.html', 'Back to the course guide'],
    },

    {
      slug: 'cinematography',
      title: 'Show the Viewer Where to Look',
      lede: 'A glance, a cut and a cup. Each shot answers the question the last one raised.',
      ids: {try: 'stage-cut'},
      try: [{
        text: 'Wide shows where we are. Medium shows the glance. The insert shows what the character sees.',
        compare: [
          {img: 'assets/simple/cine-wide.png', alt: 'Wide shot: the character sits in a room with a cup on a table to the right.', label: '1 · Wide'},
          {img: 'assets/simple/cine-medium.png', alt: 'Medium shot: the character’s head and shoulders. The eye looks to the right.', label: '2 · Medium · the glance'},
          {img: 'assets/simple/cine-insert.png', alt: 'Insert: a close-up of the cup on the table.', label: '3 · Insert'},
        ],
        choice: {
          question: 'The character looks screen right. For the insert to make sense, where should the cup be in the wide shot?',
          options: [
            {label: 'Screen right', correct: true, feedback: 'The eyeline points to it, so the cut connects. Keep it on that side across the cuts.'},
            {label: 'Screen left', feedback: 'Then the glance points away from the cup, and the insert feels like a different place.'},
          ],
        },
        takeaway: 'Each cut follows a look or an action. Keep things on the same side of the screen across a cut.',
      }],
      apps: {
        intro: 'Board three shots of your own: wide, the glance, and the insert. Put the <a href="#downloads">framing guide</a> on a locked layer.',
        steps: {
          animate: [
            'Make a new 1920 × 1080 document. Import the framing guide to the stage on a locked <strong>guide</strong> layer.',
            'On a <strong>board</strong> layer, draw the wide shot on frame 1. Keep the action inside the action-safe box.',
            'Press <kbd>F7</kbd> on frame 25 and draw the medium glance. Press <kbd>F7</kbd> on frame 49 and draw the insert.',
            'Hide the guide and press <kbd>Enter</kbd>. Does the look lead you to the object?',
          ],
          tahoma: [
            'Make a new 1920 × 1080 scene. Drag the framing guide into column 1 and fill it to frame 72.',
            'In column 2, draw the wide shot on frame 1, inside the action-safe box.',
            'Draw the glance on frame 25 and the insert on frame 49. Fill the gaps with <strong>Cells › Fill In Empty Cells</strong>.',
            'Turn off the guide column and press Play. Does the look lead you to the object?',
          ],
          dreams: [
            'Make a new 1920 × 1080 movie. Insert the framing guide on its own track.',
            'On a Flipbook track, draw the wide shot inside the action-safe box.',
            'Draw the glance, then the insert. Make each last about a second.',
            'Hide the guide track and tap Play. Does the look lead you to the object?',
          ],
        },
      },
      downloads: ['frame-guides', 'animatic-starter'],
      check: [
        'The glance points toward the object.',
        'The object stays on the same side across the cuts.',
        'Nothing important sits outside the action-safe box.',
      ],
      moreLead: 'Thumbnail two shots on paper. Draw arrows for where the character looks or moves in each.',
      more: [
        {id: 'frame-guides', summary: 'Frame size and safe areas', html: '<p>Work at 1920 × 1080 (16:9). Action safe keeps key gestures and props 5% in from each edge; title safe keeps text 10% in. The thirds grid helps place the subject with room in the direction it looks.</p>'},
        {summary: 'Crossing the line', html: '<p>Draw a line through the character and the cup. Keep the camera on one side of it. To cross, show the camera moving across, or cut to a shot straight down the line first.</p>'},
        {summary: 'History · Ozu and the eyeline', html: '<p>Yasujirō Ozu often cut between speakers without matching eyelines the usual Hollywood way, and let placement and framing organize the scene. <a href="https://www.bfi.org.uk/sight-and-sound/features/ozu-yasujiro-tofu-maker">BFI · Ozu’s framing and eyelines</a></p>'},
      ],
      related: 'Plan the panels in <a href="storyboarding.html">Storyboarding Fundamentals</a>.',
      next: ['layout-design.html', 'Make the action stand out'],
    },

    {
      slug: 'layout-design',
      title: 'Layout, Staging, and Design',
      lede: 'Make the important pose easy to see: clear space, a clear outline, and contrast behind it.',
      ids: {try: 'layout-value', apps: 'layout-practice'},
      try: [{
        text: 'The same reach in gray. Only the wall behind it changes.',
        compare: [
          {img: 'assets/simple/value-light.png', alt: 'The reach in gray on a light wall. The dark figure and arm stand out clearly.', label: 'Light wall'},
          {img: 'assets/simple/value-low.png', alt: 'The same reach on a middle-gray wall. The figure almost disappears into it.', label: 'Wall close to the figure’s value'},
        ],
        choice: {
          question: 'In which one do you see the arm first?',
          options: [
            {label: 'Light wall', correct: true, feedback: 'Strong light–dark contrast behind the action pulls the eye to it.'},
            {label: 'Middle-gray wall', feedback: 'The figure and wall are almost the same value, so the outline gets lost.'},
          ],
        },
        takeaway: 'Put the action where the contrast is strongest and the space around it is clear.',
      }],
      apps: {
        intro: 'Lay out one shot on three layers, then test its values in gray.',
        steps: {
          animate: [
            'Make three layers: <strong>background</strong>, <strong>character</strong> and <strong>foreground</strong>.',
            'Block each in with flat shapes. Draw the character at its most important pose.',
            'Choose <strong>File › Export › Export Image</strong> and view the frame in grayscale (any image viewer or your phone’s mono filter).',
            'Can you find the pose in a second? If not, lighten or darken the background behind it, or move the foreground aside.',
          ],
          tahoma: [
            'Use three columns: background, character and foreground.',
            'Block each in with flat shapes. Draw the character at its most important pose.',
            'Export one frame and open it in grayscale (any image viewer or your phone’s mono filter).',
            'Can you find the pose in a second? If not, change the background value behind it, or move the foreground aside.',
          ],
          dreams: [
            'Make three tracks: background, character and foreground.',
            'Block each in with flat shapes. Draw the character at its most important pose.',
            'Export a frame and view it in grayscale, for example with a mono photo filter.',
            'Can you find the pose in a second? If not, change the background value behind it, or move the foreground aside.',
          ],
        },
      },
      downloads: ['thumbnail-notes'],
      check: [
        'The pose reads in gray.',
        'Nothing in the foreground covers the action.',
        'Background, character and foreground are on separate layers.',
      ],
      moreLead: 'Block in a paper thumbnail with three values: light, middle, dark. Circle where you want the eye to go first.',
      more: [
        {id: 'parallax-study', summary: 'Parallax: near layers move more', html: '<p>When the camera slides sideways, near things cross more of the frame than the subject, and far things barely move. Put foreground, subject and background on separate layers and move them at different speeds.</p>'},
        {summary: 'Open and compact silhouettes', html: '<p>Leave a gap between an arm and the body so the pose reads as a shape. Sketch an open and a compact version at thumbnail size and pick the one you can read in motion.</p>'},
        {id: 'history', summary: 'History · Ink painting and UPA', html: '<p><cite>Little Tadpoles Look for Mama</cite> (1960) brought ink painting into animation; soft forms stay readable because of placement and open space. <a href="https://acas.world/2018/06/14/walking-our-own-path-and-making-innovations-in-chinese-animated-filmmaking/">Association for Chinese Animation Studies</a></p><p>UPA used flat color, simple silhouettes and open space. <a href="https://content.ucpress.edu/title/9780520298132/9780520298132_intro.pdf">Dan Bashara on UPA’s graphic style (PDF)</a> · <a href="https://www.moma.org/calendar/events/8557">MoMA on <cite>The Tell-Tale Heart</cite></a></p>'},
      ],
      related: 'Plan the cut in <a href="cinematography.html">Show the Viewer Where to Look</a>.',
      next: ['rough-shot.html', 'Test the shot as a rough'],
    },

    {
      slug: 'rough-shot',
      title: 'Check a Rough Shot Before Cleanup',
      lede: 'Before you clean up, check that the action reads at speed.',
      ids: {try: 'contact-check', apps: 'guides'},
      try: [{
        text: 'Both are the contact frame: the fingertips touch the cup, on the frame of the tap sound.',
        compare: [
          {img: 'assets/simple/rough-busy.png', alt: 'Contact frame over a busy background of colored dots. The hand and cup are hard to pick out.', label: 'Busy background'},
          {img: 'assets/simple/rough-simple.png', alt: 'The same contact frame over a plain wall. The hand clearly touches the cup.', label: 'Simple background'},
        ],
        choice: {
          question: 'Which one shows the touch clearly?',
          options: [
            {label: 'Busy background', feedback: 'The dots compete with the hand and cup, so the touch gets lost.'},
            {label: 'Simple background', correct: true, feedback: 'Check roughs on a plain background first. Add detail once the action reads.'},
          ],
        },
        takeaway: 'Fix one thing at a time: the silhouette, then contact, then the sound on that frame.',
      }],
      apps: {
        intro: 'Run these checks on your own rough shot.',
        steps: {
          animate: [
            'Hide the background layer (eye icon).',
            'Press <kbd>Enter</kbd> to play at full speed. Does the action read?',
            'Step with <kbd>,</kbd> and <kbd>.</kbd> to find the first frame where the hand touches the prop.',
            'Is the sound keyframe on that same frame? If not, move one of them.',
          ],
          tahoma: [
            'Turn off the background column’s preview toggle.',
            'Press Play at full speed. Does the action read?',
            'Step frame by frame to find the first frame where the hand touches the prop.',
            'Does the sound column’s hit start on that same frame? If not, move one of them.',
          ],
          dreams: [
            'Hide the background track.',
            'Tap Play. Does the action read at speed?',
            'Scrub to the first frame where the hand touches the prop.',
            'Does the sound start on that frame? If not, slide the sound or the drawing.',
          ],
        },
        after: 'Then show the background again and check the touch still reads.',
      },
      downloads: ['lamp-rough', 'animatic-starter'],
      check: [
        'The hand reads at normal size and speed.',
        'You know the first frame of contact.',
        'The sound lands on that frame.',
      ],
      moreLead: 'Thumbnail the moment that’s hard to read. Circle what gets lost and sketch one fix beside it.',
      more: [
        {summary: 'History · A pencil test before cleanup', html: '<p>The Academy Film Archive keeps pencil tests from Sally Cruikshank, who made <cite>Quasi at the Quackadero</cite> (1975). A pencil test plays rough drawings in order so you can fix movement before cleanup. <a href="https://www.oscars.org/film-archive/collections/sally-cruikshank-and-jon-davison-collection">Academy Film Archive · Sally Cruikshank collection</a></p>'},
      ],
      related: 'Time the tap first in <a href="animatic.html">Storyboard to Animatic</a>.',
      next: ['editing.html', 'Cut the shots together'],
    },

    {
      slug: 'editing',
      title: 'Editing and Pacing',
      lede: 'A cut decides when the viewer learns something. A hold gives them time to read it.',
      ids: {try: 'test-cut', apps: 'edit-practice'},
      try: [{
        text: 'A five-second cut at 24 fps: <strong>setup</strong> frames 1–48, <strong>action</strong> 49–96 (a light comes on), <strong>result</strong> 97–120.',
        choice: {
          question: 'Viewers say they miss the light coming on. The cut must stay 5 seconds. What do you change?',
          options: [
            {label: 'Hold the result longer, take frames from the setup', correct: true, feedback: 'The action keeps its 48 frames and the viewer gets more time to read the change.'},
            {label: 'Shorten the action', feedback: 'That gives the change even less time. Take frames from the setup instead.'},
            {label: 'Add another shot', feedback: 'A new shot takes time from the others. Give the result a longer hold first.'},
          ],
        },
        takeaway: 'Give each shot one job: set up, change, react. Then give the last shot enough time to land.',
      }],
      apps: {
        intro: 'Retime one cut in your animatic. Keep the total length the same.',
        steps: {
          animate: [
            'Open your animatic. Write down each shot’s first and last frame.',
            'Pick the shot where the change happens. Add 8 frames to the shot after it by pressing <kbd>F5</kbd> inside it.',
            'Remove 8 frames from the first shot (<kbd>Shift</kbd>+<kbd>F5</kbd>), so the total stays the same.',
            'Press <kbd>Enter</kbd>. Ask a classmate when they noticed the change.',
          ],
          tahoma: [
            'Open your animatic. Write down each shot’s first and last frame in the Xsheet.',
            'Make the shot after the change 8 frames longer by dragging the end of its cells down.',
            'Remove 8 frames from the first shot, so the total stays the same.',
            'Press Play. Ask a classmate when they noticed the change.',
          ],
          dreams: [
            'Open your animatic and note each shot’s length.',
            'Drag the end of the shot after the change to make it 8 frames longer.',
            'Trim 8 frames from the first shot, so the total stays the same.',
            'Tap Play. Ask a classmate when they noticed the change.',
          ],
        },
        after: 'Export the final film and play it in a separate player before you hand it in.',
      },
      downloads: ['animatic-starter'],
      check: [
        'Each shot has one job.',
        'A classmate can say what changed and when.',
        'The total length didn’t change.',
      ],
      moreLead: 'On your thumbnail sheet, circle a cut and jot how long the viewer needs to read the shot before it.',
      more: [
        {summary: 'Cutting in DaVinci Resolve', html: '<p>Import your clips to the Media Pool, drag them to the timeline in order, and trim with the edit tools. Export a small review copy with <strong>File › Quick Export › H.264</strong>.</p>'},
        {id: 'history', summary: 'History · Man with a Movie Camera (1929)', html: '<p>Editor Yelizaveta Svilova and director Dziga Vertov built rhythms from everyday images. A cut’s effect depends on what follows it and how long it stays up. <a href="https://www.bfi.org.uk/film/cacbb2df-be18-5e59-b5c3-f0eb9ea3a90d/man-with-a-movie-camera">BFI · Man with a Movie Camera</a></p>'},
      ],
      related: 'Check each shot first in <a href="rough-shot.html">Check a Rough Shot</a>.',
      next: ['animation-2d-course.html', 'Back to the course guide'],
    },
  ],
};
