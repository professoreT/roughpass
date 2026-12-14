// 2D Animation lessons in the simple pattern. Built by scripts/build-lessons.mjs.
// Text may hold simple inline HTML (strong, code, kbd, links). Keep each part short.
const EVEN_7 = [0, 16.7, 33.3, 50, 66.7, 83.3, 100];
const SLOW_STOP_7 = [0, 30, 55, 75, 88, 96, 100];

export default {
  id: 'animation-2d',
  name: '2D Animation',
  hub: ['animation-2d-course.html#animation-2d-paths', '2D Animation course guide'],
  apps: [['animate', 'Adobe Animate'], ['tahoma', 'Tahoma2D'], ['dreams', 'Procreate Dreams']],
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
  ],
};
