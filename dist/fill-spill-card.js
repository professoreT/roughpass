(() => {
  const get = id => document.getElementById(id);
  const marker = get('fill-mark-gap');
  const comparison = get('fill-card-comparison');
  const gapStatus = get('fill-gap-status');
  marker.addEventListener('click', () => {
    const marked = marker.getAttribute('aria-pressed') !== 'true';
    marker.setAttribute('aria-pressed', String(marked));
    comparison.toggleAttribute('data-mark-gap', marked);
    gapStatus.textContent = marked ? 'Both circles mark the belly near the tail. The left outline is broken there.' : '';
  });
  get('fill-card-inspect').hidden = false;

  const app = get('fill-app');
  const panels = [...document.querySelectorAll('[data-fill-app]')];
  const copyStatus = get('fill-copy-status');
  const fallback = get('fill-copy-fallback');
  const copyText = get('fill-copy-text');

  function showSteps() {
    for (const panel of panels) {
      const selected = panel.dataset.fillApp === app.value;
      panel.hidden = !selected;
      panel.open = selected;
    }
    copyStatus.textContent = '';
    fallback.hidden = true;
  }

  app.addEventListener('change', showSteps);
  get('fill-copy-steps').addEventListener('click', async () => {
    const selected = app.value;
    const panel = panels.find(item => item.dataset.fillApp === selected);
    const steps = [...panel.querySelectorAll('.fill-step-list > li')].map((step, index) => (index + 1) + '. ' + step.textContent.trim());
    const title = panel.querySelector('summary').textContent.trim();
    const text = ['Rough Pass · Fill spill · ' + title, ...steps].join('\n');
    try {
      await navigator.clipboard.writeText(text);
      if (app.value !== selected) return;
      copyStatus.textContent = 'App steps copied.';
      fallback.hidden = true;
    } catch {
      if (app.value !== selected) return;
      copyText.value = text;
      fallback.hidden = false;
      copyText.focus();
      copyText.select();
      copyStatus.textContent = 'Use your device’s Copy command to copy these steps.';
    }
  });
  const requestedApp = new URLSearchParams(window.location.search).get('app');
  if (panels.some(panel => panel.dataset.fillApp === requestedApp)) app.value = requestedApp;
  showSteps();
  get('fill-app-chooser').hidden = false;
  get('fill-copy-controls').hidden = false;
})();
