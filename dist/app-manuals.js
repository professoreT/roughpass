const manualSearch = document.getElementById('manual-search');
const manualQuery = document.getElementById('manual-query');
const manualStatus = document.getElementById('manual-status');
const allManuals = document.getElementById('manual-all');
const manualGroups = [...document.querySelectorAll('.manual-group')];
const manualNavigation = document.querySelector('.manual-nav');
const manualNavLinks = [...manualNavigation.querySelectorAll('a')];
const genericWords = new Set('a an app apps can do doc docs documentation find for get guide guides handbook help how i in is look manual manuals me my official please reference show the to up user where'.split(' '));

function manualTerms(value) {
  const normalized = value.toLowerCase().normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[‐‑‒–—]/g, '-')
    .replace(/['’]s\b/g, '')
    .replace(/\bdma[\s-]*(30|20|2|1)\b/g, '')
    .replace(/\b2[\s-]*dope\b/g, '2dope')
    .replace(/\bthree[.\s-]*js\b/g, 'threejs')
    .replace(/\bf[\s-]*curves?\b/g, 'fcurve')
    .replace(/\bu[\s-]*vs?\b/g, 'uv')
    .replace(/\bonion[\s-]*skins?(?:ning)?\b/g, 'onion skin');
  return (normalized.match(/[a-z0-9]+/g) ?? [])
    .filter(word => !genericWords.has(word));
}

const manualEntries = [...document.querySelectorAll('[data-manual]')].map(entry => ({
  entry,
  appNames: entry.dataset.manualApp.split('|').map(manualTerms),
  words: new Set(manualTerms(`${entry.dataset.manual} ${entry.textContent}`)),
}));

function filterManuals() {
  const terms = manualTerms(manualQuery.value);
  const exactMatches = manualEntries.filter(({words}) => terms.every(word => words.has(word)));
  let shown = exactMatches;
  if (!shown.length) {
    const appScores = manualEntries.map(({appNames}) =>
      Math.max(0, ...appNames.filter(name => name.every(word => terms.includes(word))).map(name => name.length))
    );
    const bestAppScore = Math.max(...appScores);
    if (bestAppScore) shown = manualEntries.filter((_, index) => appScores[index] === bestAppScore);
  }
  for (const item of manualEntries) item.entry.hidden = !shown.includes(item);
  for (const group of manualGroups) {
    group.hidden = !group.querySelector('[data-manual]:not([hidden])');
  }
  const count = shown.length;
  manualNavigation.hidden = count === 0;
  for (const link of manualNavLinks) link.hidden = document.getElementById(link.hash.slice(1)).hidden;
  allManuals.hidden = !terms.length;
  if (!terms.length) manualStatus.textContent = '';
  else if (!count) manualStatus.textContent = 'No matches. Try an app name or a single feature.';
  else if (!exactMatches.length) manualStatus.textContent = 'Showing manuals for the app named in your search. Try a shorter feature name to narrow the results.';
  else manualStatus.textContent = `${count} matching ${count === 1 ? 'reference' : 'references'}.`;
}

const startingQuery = new URL(window.location.href).searchParams.get('q') ?? '';
if (manualTerms(startingQuery).length) manualQuery.value = startingQuery;
manualQuery.addEventListener('input', filterManuals);
for (const button of manualSearch.querySelectorAll('[data-manual-keyword]')) {
  button.addEventListener('click', () => {
    manualQuery.value = button.textContent.trim();
    filterManuals();
  });
}
manualSearch.hidden = false;
filterManuals();
