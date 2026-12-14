// Change the solution and clue together, then try every choice.
const solution = 'round';
const clueText = 'The keyhole is round.';
const openImage = 'assets/door-open.png';

const revealButton = document.querySelector('#reveal-clue');
const clue = document.querySelector('#clue');
const art = document.querySelector('#scene-art');
const picture = art.querySelector('img');
const closedImage = picture.getAttribute('src'); // the closed door, set in index.html
const status = document.querySelector('#status');
let state = 'ready';

function render(message) {
  const clueVisible = state !== 'ready';
  const solved = state === 'solved';
  clue.hidden = !clueVisible;
  clue.textContent = clueText;
  revealButton.setAttribute('aria-expanded', String(clueVisible));
  art.classList.toggle('is-solved', solved);
  status.classList.toggle('is-solved', solved);
  picture.setAttribute('src', solved ? openImage : closedImage);
  picture.alt = solved ? 'The door swung open with light inside.' : 'A closed green door in its frame.';
  status.textContent = message;
}

revealButton.addEventListener('click', () => {
  if (state === 'solved') return;
  state = 'clue';
  render('Clue visible. ' + clueText);
});

for (const button of document.querySelectorAll('[data-key]')) {
  button.addEventListener('click', () => {
    if (state === 'ready') {
      render('Reveal the clue first.');
    } else if (state === 'solved') {
      render('The door is open. Reset to play again.');
    } else if (button.dataset.key === solution) {
      state = 'solved';
      render('It fits. The door is open. Reset to play again.');
    } else {
      render('That key does not fit. You chose the ' + button.dataset.key + ' key. Read the clue and try another.');
    }
  });
}

document.querySelector('#reset').addEventListener('click', () => {
  state = 'ready';
  render('Scene reset. Reveal the clue to start again.');
});
render('Start by revealing the clue.');
