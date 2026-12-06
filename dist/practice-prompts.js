(() => {
  const exercises = {
    graphics: [
      {
        name: 'Ink cleanup and fill',
        task: 'Sketch one shape from your idea. Capture it and test a fill with a gap left open, then with the gap closed. Keep the ink and color on separate layers.',
        lesson: 'analog-to-screen.html#ink-cleanup',
      },
      {
        name: 'Zine layout',
        task: 'Thumbnail a cover using your idea. Try two sizes or placements for the headline. Ask a reader what they saw first in each version.',
        lesson: 'zine-layout.html#zine-comparison',
      },
      {
        name: 'Vector shapes and depth',
        task: 'Turn part of your idea into three simple shapes. Name their layers, swap the order of two layers, and compare which one appears closer.',
        lesson: 'vector-logo.html#hierarchy',
      },
    ],
    animation-2d: [
      {
        name: 'Storyboard a beat',
        task: 'Sketch three loose panels that introduce the idea, show one change, and let the viewer react. Try a different shot size for one panel and compare what it reveals.',
        lesson: 'storyboarding.html',
      },
      {
        name: 'Spacing and timing',
        task: 'Choose one move and sketch its start, change, and end. Keep its length fixed while you compare even spacing with a gradual stop.',
        lesson: 'timing.html#motion-comparison',
      },
      {
        name: 'Layout and staging',
        task: 'Thumbnail a wide shot around your idea. Try two placements for its main detail and check where your eye lands first. Use figures, objects, or abstract shapes.',
        lesson: 'layout-design.html#layout-practice',
      },
    ],
    digital-media: [
      {
        name: 'Input, state, and response',
        task: 'Draw a before card and an after card for your idea. Name one tap or keypress that changes the state. Ask a partner what tells them the action worked.',
        lesson: 'digital-media.html#input',
      },
      {
        name: 'Motion and sound cues',
        task: 'Choose one change to reveal. Plan a version with a visual cue and another with the same cue plus sound. Check whether the visitor can tell what changed with sound off.',
        lesson: 'digital-media.html#feedback',
      },
      {
        name: 'Playable choice and retry',
        task: 'Give a visitor one goal based on your idea and two possible choices. Sketch what they see after each choice and how they try again.',
        lesson: 'digital-media.html#playable-loop',
      },
    ],
    animation-3d: [
      {
        name: 'Draw-first blockout',
        task: 'Sketch one form from your idea using a few simple volumes. Compare the silhouette from the front and side before adding detail.',
        lesson: 'animation-3d-blockout.html',
      },
      {
        name: 'Simple materials',
        task: 'Pick one surface. Keep the light fixed and compare a glossy version with a matte one. Save the settings that make the material read clearly.',
        lesson: 'animation-3d-shaders.html#shader-lab',
      },
      {
        name: 'Light the shot',
        task: 'Thumbnail the scene and name the first detail the viewer should notice. Move one light while you keep the camera fixed. Compare how the two versions separate the forms.',
        lesson: 'animation-3d-lighting.html#lighting-lab',
      },
    ],
  };
  const subjects = [
    'A seed pod caught in a gust',
    'A repair shop that only opens at sunset',
    'A message arriving too early',
    'A tiny machine that sorts lost things',
    'Rainwater tracing a path on a window',
    'A bus stop after the last ride',
    'A market sign with one missing letter',
    'The smallest room in a giant building',
    'A shadow that doesn’t match its object',
    'A pocket-sized museum of ordinary things',
    'A lantern that responds when someone walks past',
    'Two objects that seem to be having a conversation',
  ];

  const get = id => document.getElementById(id);
  const form = get('practice-form');
  const course = get('practice-course');
  const focus = get('practice-focus');
  const subject = get('practice-subject');
  const result = get('practice-result');
  const idea = get('practice-idea');
  const task = get('practice-task');
  const example = get('practice-example');
  const update = get('practice-update');
  const copyStatus = get('copy-practice-status');
  const fallback = get('copy-practice-fallback');
  const copyText = get('practice-copy-text');
  let brief = '';

  function showBrief(subjectText) {
    const exercise = exercises[course.value][focus.value];
    idea.textContent = subjectText;
    task.textContent = exercise.task;
    example.href = exercise.lesson;
    brief = [exercise.name, subjectText, '', exercise.task].join('\n');
    result.hidden = false;
    fallback.hidden = true;
    copyStatus.textContent = '';
  }

  function setFocusOptions() {
    focus.replaceChildren(...exercises[course.value].map((exercise, index) => new Option(exercise.name, index)));
    focus.value = '0';
  }

  function updateSkill() {
    if (result.hidden) return;
    showBrief(idea.textContent);
    update.textContent = 'Practice brief updated for ' + focus.selectedOptions[0].text + '.';
  }

  form.addEventListener('submit', event => {
    event.preventDefault();
    const subjectText = subject.value.trim();
    if (!subjectText) {
      update.textContent = 'Enter an idea or draw a random prompt.';
      subject.focus();
      return;
    }
    showBrief(subjectText);
    update.textContent = 'Practice brief ready for ' + subjectText + '.';
  });
  get('practice-random').addEventListener('click', () => {
    const previous = idea.textContent;
    const choices = subjects.filter(item => item !== previous && item !== subject.value.trim());
    const drawn = choices[Math.floor(Math.random() * choices.length)];
    subject.value = drawn;
    showBrief(drawn);
    update.textContent = 'Random idea drawn. ' + drawn + '. You can edit it above.';
  });
  course.addEventListener('change', () => {
    setFocusOptions();
    updateSkill();
  });
  focus.addEventListener('change', updateSkill);
  get('copy-practice').addEventListener('click', async () => {
    const text = brief;
    try {
      await navigator.clipboard.writeText(text);
      if (brief === text) copyStatus.textContent = 'Practice brief copied.';
    } catch {
      if (brief !== text) return;
      copyText.value = text;
      fallback.hidden = false;
      copyText.focus();
      copyText.select();
      copyStatus.textContent = 'Use your device’s Copy command to copy the brief.';
    }
  });

  const requestedCourse = new URLSearchParams(window.location.search).get('course');
  if (Object.hasOwn(exercises, requestedCourse)) course.value = requestedCourse;
  setFocusOptions();
  form.hidden = false;
})();
