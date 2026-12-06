// Change the solution and clue together, then try every choice.
const solution = 'stripes';
const clueText = 'Find the marker with parallel lines.';

const revealButton = document.querySelector('#reveal-clue');
const clue = document.querySelector('#clue');
const art = document.querySelector('#scene-art');
const status = document.querySelector('#status');
let state = 'ready';

function render(message) {
  const clueVisible = state !== 'ready';
  clue.hidden = !clueVisible;
  clue.textContent = clueText;
  revealButton.setAttribute('aria-expanded', String(clueVisible));
  art.classList.toggle('is-solved', state === 'solved');
  status.classList.toggle('is-solved', state === 'solved');
  status.textContent = message;
}

revealButton.addEventListener('click', () => {
  if (state === 'solved') return;
  state = 'clue';
  render('Clue visible. ' + clueText);
});

for (const button of document.querySelectorAll('[data-marker]')) {
  button.addEventListener('click', () => {
    if (state === 'ready') {
      render('Reveal the clue first.');
    } else if (state === 'solved') {
      render('Signal found. Reset to play again.');
    } else if (button.dataset.marker === solution) {
      state = 'solved';
      render('Signal found. Reset to play again.');
    } else {
      render('That marker does not match. You chose ' + button.dataset.marker + '. Read the clue and try another.');
    }
  });
}

document.querySelector('#reset').addEventListener('click', () => {
  state = 'ready';
  render('Scene reset. Reveal the clue to start again.');
});
render('Start by revealing the clue.');
