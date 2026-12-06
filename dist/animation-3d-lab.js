const tierControls = document.querySelector('.tier-controls');
const tierButtons = [...tierControls.querySelectorAll('[data-tier]')];

function selectLessonTier(activeButton) {
  for (const button of tierButtons) {
    const active = button === activeButton;
    button.setAttribute('aria-pressed', String(active));
    document.getElementById(button.dataset.tier).hidden = !active;
  }
}

for (const button of tierButtons) {
  button.addEventListener('click', () => selectLessonTier(button));
}

function followTierLink() {
  const target = document.getElementById(window.location.hash.slice(1));
  const tier = target?.closest('.tier-copy');
  const button = tierButtons.find(item => item.dataset.tier === tier?.id);
  if (!button) return;
  selectLessonTier(button);
  const disclosure = target.closest('details');
  if (disclosure) disclosure.open = true;
  target.scrollIntoView();
}

selectLessonTier(tierButtons[0]);
tierControls.hidden = false;
window.addEventListener('hashchange', followTierLink);
followTierLink();
