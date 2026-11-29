(() => {
  const get = id => document.getElementById(id);

  const rule = get('rule-action');
  const ruleClue = get('rule-clue');
  const ruleResult = get('rule-result');
  function resetRule() {
    ruleClue.hidden = true;
    ruleResult.textContent = 'Waiting. The clue is hidden.';
  }
  get('run-rule').addEventListener('click', () => {
    const shouldReveal = rule.value === 'reveal';
    ruleClue.hidden = !shouldReveal;
    ruleResult.textContent = shouldReveal
      ? 'Clue visible. Look for the striped marker.'
      : 'Input received. The clue is still hidden.';
  });
  rule.addEventListener('change', resetRule);
  get('reset-rule').addEventListener('click', resetRule);

  const feedbackStyle = get('feedback-style');
  const reveal = get('feedback-reveal');
  const feedbackResult = get('feedback-result');
  const audio = get('feedback-audio');
  let playback = 0;
  function stopCue() {
    audio.pause();
    audio.currentTime = 0;
  }
  get('run-feedback').addEventListener('click', async () => {
    const request = ++playback;
    const style = feedbackStyle.value;
    stopCue();
    reveal.hidden = false;
    reveal.classList.remove('is-animated');
    if (style !== 'instant') {
      // Flush the initial style so a repeated trial restarts the one-shot reveal.
      void reveal.offsetWidth;
      reveal.classList.add('is-animated');
    }
    feedbackResult.textContent = style === 'instant'
      ? 'The clue appears immediately.'
      : 'The clue is visible. This version uses a short reveal.';
    if (style === 'sound') {
      try {
        await audio.play();
        if (request === playback) feedbackResult.textContent += ' The tap cue also plays.';
      } catch {
        if (request === playback) feedbackResult.textContent += ' Sound is unavailable.';
      }
    }
  });
  function resetFeedback() {
    playback++;
    stopCue();
    reveal.hidden = true;
    reveal.classList.remove('is-animated');
    feedbackResult.textContent = 'The clue is hidden.';
  }
  feedbackStyle.addEventListener('change', resetFeedback);
  get('reset-feedback').addEventListener('click', resetFeedback);

  const display = get('projection-display');
  const toggle = get('toggle-display');
  const displayMode = get('display-mode');
  const cueDesign = get('projection-design');
  const projectionStatus = get('projection-status');
  function renderProjection() {
    const visible = toggle.getAttribute('aria-pressed') === 'true';
    const marker = cueDesign.value === 'marker';
    const device = displayMode.value === 'near' ? 'iPad' : 'Projector';
    display.dataset.mode = displayMode.value;
    display.dataset.design = cueDesign.value;
    display.dataset.revealed = String(visible);
    get('projection-view').textContent = `${device} preview`;
    get('projection-marker').hidden = !(marker && visible);
    get('projection-label').textContent = visible ? 'Clue ready' : 'Waiting for input';
    get('projection-detail').textContent = visible ? 'Look for the striped marker.' : 'The clue is hidden.';
    const clue = visible
      ? `The clue is visible as ${marker ? 'a large striped marker beside the label' : 'a small label'}.`
      : 'The clue is hidden.';
    const status = `${device} view. ${clue}`;
    if (projectionStatus.textContent !== status) projectionStatus.textContent = status;
  }
  toggle.addEventListener('click', () => {
    const visible = toggle.getAttribute('aria-pressed') !== 'true';
    toggle.setAttribute('aria-pressed', String(visible));
    renderProjection();
  });
  for (const control of [displayMode, cueDesign]) control.addEventListener('change', renderProjection);
  renderProjection();

  function showAsset() {
    const correct = get('asset-path').value === 'correct';
    get('repair-image').hidden = !correct;
    get('repair-result').textContent = correct
      ? 'Image loaded. The path matches the file in the assets folder.'
      : 'Image missing. Compare the two filenames.';
  }
  get('asset-path').addEventListener('change', showAsset);
  showAsset();

  for (const id of ['rule-lab', 'feedback-lab', 'projection-lab', 'repair-lab']) get(id).hidden = false;
})();
