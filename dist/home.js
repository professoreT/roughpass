// The 2D Animation guide moved off the home page; keep old links working.
function followMoved2d() {
  const moved = location.hash.match(/^#animation-2d-(first-pass|catch-up|paths|thumbnails|midterm|midterm-history|final)$/);
  if (moved) location.replace('animation-2d-course.html#' + (moved[1] === 'first-pass' ? 'first-pass' : 'animation-2d-' + moved[1]));
}
followMoved2d();
window.addEventListener('hashchange', followMoved2d);
const topics = document.querySelector('#topics');
const form = document.querySelector('#search');
const query = document.querySelector('#query');
const courseTitle = document.querySelector('#course-title');
const results = document.querySelector('#results');
const share = document.querySelector('#search-share');
const shareStatus = document.querySelector('#search-share-status');
const shareFallback = document.querySelector('#share-link-fallback');
const shareLink = document.querySelector('#share-link');
const liveChoice = document.querySelector('#search-live');
const livePanel = document.querySelector('#live-search');
const liveList = document.querySelector('#live-search-list');
const liveStatus = document.querySelector('#live-search-status');
const liveHint = document.querySelector('#live-search-hint');
const courses = Array.from(document.querySelectorAll('.course'));
const answers = Array.from(document.querySelectorAll('[data-answer]'));
const manualAnswer = answers.find(answer => answer.dataset.manualAnswer !== undefined);
const manualLink = manualAnswer?.querySelector('a');
const manualPage = manualLink?.getAttribute('href');
const glossaryAnswer = answers.find(answer => answer.dataset.referenceView === 'glossary');
const shortcutsAnswer = answers.find(answer => answer.dataset.referenceView === 'shortcuts');
const interfaceAnswer = answers.find(answer => answer.dataset.interfaceAnswer !== undefined);
const functionKeyAnswer = answers.find(answer => answer.dataset.functionKeyAnswer !== undefined);
const shortcutWords = new Set(['hotkey', 'hotkeys', 'shortcut', 'shortcuts', 'keybind', 'keybinds', 'keybinding', 'keymap']);
const keyChord = /\b(?:ctrl|control|cmd|command|alt|option|shift)\s*\+\s*[a-z0-9]|[⌘⌥⌃⇧]/i;
const numberedFKey = /\bf(?:1[0-2]|[1-9])\b/i;
const ignoredWords = new Set('a an and are at can could do does for how i in is it me my of on please should the to too what when where why'.split(' '));
const holdTerms = new Map([['1s', 'ones'], ['2s', 'twos'], ['3s', 'threes']]);
let appliedQuery;

function searchTerms(text) {
  const normalized = text.toLowerCase().normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[‐‑‒–—]/g, '-')
    .replace(/['’]s\b/g, '')
    .replace(/\b2[\s-]*dope\b/g, '2dope')
    .replace(/\bhot[\s-]+keys?\b/g, 'hotkeys')
    .replace(/\badd[\s-]*ons?\b/g, 'addon')
    .replace(/\bx[\s-]*ray\b/g, 'xray')
    .replace(/\bmio[\s-]*(?:3[\s-]*)?uv\b/g, 'mio3 uv')
    .replace(/\bfull[\s-]*screen\b/g, 'fullscreen')
    .replace(/\boff[\s-]*screen\b/g, 'offscreen')
    .replace(/\bhand[\s-]+off\b/g, 'handoff')
    .replace(/\bcatch[\s-]*up\b/g, 'catch up')
    .replace(/\bmissed (?:the|my|our) (class|demo|lesson|lecture)\b/g, 'missed $1')
    .replace(/\b(?:(?:couldn['’]t|could not|can['’]t|cannot|didn['’]t|did not) make it to (?:the )?class|(?:was|were) out sick)\b/g, 'missed class')
    .replace(/\b(\d+)\s*fps\b/g, '$1 fps')
    .replace(/\b(\d+)\s*[x×]\s*(\d+)\b/g, '$1 $2')
    .replace(/\bx[\s-]*sheet\b/g, 'exposure sheet')
    .replace(/\bin[\s-]*betweens?\b/g, 'inbetween')
    .replace(/\blip[\s-]*sync\b/g, 'lip sync')
    .replace(/\bf[\s-]*curves?\b/g, 'fcurve')
    .replace(/\bu[\s-]*vs?\b/g, 'uv');
  return (normalized.match(/[a-z0-9]+/g) ?? [])
    .filter(term => !ignoredWords.has(term))
    .map(term => holdTerms.get(term) ?? term);
}

const topicIndex = courses.flatMap(course => [...course.querySelectorAll('[data-search]')].map(node => {
  const isDisclosure = node.matches('details');
  const disclosure = isDisclosure ? node : node.querySelector(':scope > details');
  const summary = disclosure?.querySelector(':scope > summary');
  const lesson = node.querySelector('.lesson-link');
  const link = lesson || node.querySelector('a');
  const id = isDisclosure ? summary?.id || node.id : '';
  const title = (isDisclosure ? summary || link : lesson || summary || link)?.textContent.trim() || '';
  const href = id ? '#' + id : link?.getAttribute('href');
  const words = searchTerms([node.dataset.search, node.textContent, node.dataset.questions,
    course.querySelector('h3').textContent, course.id].join(' '));
  return {node, course, disclosure, title, href, words: new Set(words), titleWords: new Set(searchTerms(title))};
}));
const answerIndex = answers.map(node => {
  const title = node.querySelector('h3').textContent.trim();
  const words = searchTerms([title, node.dataset.answer, node.dataset.answerKeys].join(' '));
  return {node, title, words: new Set(words), titleWords: new Set(searchTerms(title))};
});

function findQuickAnswer(terms, courseFilter, value) {
  const question = terms.join(' ');
  if (!question) return;
  if (functionKeyAnswer && workspaceQuery.isFunctionKeyLookup(value)) return functionKeyAnswer;
  if (interfaceAnswer && workspaceQuery.isLookup(value)) return interfaceAnswer;
  if (shortcutsAnswer && (keyChord.test(value) || numberedFKey.test(value) || terms.some(term => shortcutWords.has(term)))) return shortcutsAnswer;
  if (glossaryAnswer && terms.some(term => ['define', 'definition', 'definitions', 'glossary'].includes(term))) return glossaryAnswer;
  if (manualAnswer?.dataset.answerKeys.split('|').some(phrase => searchTerms(phrase).every(term => terms.includes(term)))) {
    return manualAnswer;
  }
  const withoutCourse = phrase => searchTerms(phrase).filter(term => term !== courseFilter);
  let bestAnswer;
  let bestScore = 0;
  for (const answer of answers) {
    if (answer === interfaceAnswer) continue;
    if (courseFilter && !(answer.dataset.course ?? 'animation-2d').split(' ').includes(courseFilter)) continue;
    const questions = answer.dataset.answer.split('|');
    if (questions.some(alias => withoutCourse(alias).join(' ') === question)) return answer;
    for (const phrase of answer.dataset.answerKeys.split('|')) {
      const keywords = [...new Set(withoutCourse(phrase))];
      if (!keywords.length || !keywords.every(term => terms.includes(term))) continue;
      const isCatchUp = answer.dataset.absenceAnswer !== undefined;
      const bestIsCatchUp = bestAnswer?.dataset.absenceAnswer !== undefined;
      // Prefer a named topic when a student also mentions an absence.
      if (isCatchUp === bestIsCatchUp ? keywords.length > bestScore : !isCatchUp || !bestAnswer) {
        bestAnswer = answer;
        bestScore = keywords.length;
      }
    }
  }
  return bestAnswer;
}

function searchContext(value) {
  const terms = searchTerms(value);
  const courseFilter = terms.find(term => courses.some(course => course.id === term));
  const topicTerms = terms.filter(term => term !== courseFilter);
  return {terms, courseFilter, topicTerms, quickAnswer: findQuickAnswer(topicTerms, courseFilter, value)};
}

function answerHref(answer, value) {
  const params = new URLSearchParams({q: value.trim()});
  if (answer === manualAnswer) return manualPage + '?' + params;
  if (answer === interfaceAnswer) return 'interface-help.html?' + params;
  if (answer === functionKeyAnswer) {
    const platform = workspaceQuery.platform(value);
    return 'interface-help.html' + (platform ? '?platform=' + platform : '') + '#function-keys';
  }
  if (answer.dataset.referenceView) {
    params.set('view', answer.dataset.referenceView);
    if (answer === shortcutsAnswer && (keyChord.test(value) || numberedFKey.test(value))) params.set('input', 'keyboard');
    return 'studio-reference.html?' + params;
  }
  return answer.querySelector('a')?.getAttribute('href');
}

function rank(entries, terms, {prefix = false, related = false} = {}) {
  const distinct = [...new Set(terms)];
  const tail = terms.at(-1);
  return entries.map(entry => {
    let matched = 0;
    let score = 0;
    for (const word of distinct) {
      if (entry.words.has(word)) {
        matched++;
        score += entry.titleWords.has(word) ? 6 : 3;
      } else if (prefix && word === tail && word.length >= 2 && [...entry.words].some(value => value.startsWith(word))) {
        matched++;
        score += [...entry.titleWords].some(value => value.startsWith(word)) ? 2 : 1;
      }
    }
    return {entry, score, matched};
  }).filter(({matched}) => related
    ? distinct.length > 2 && matched >= Math.max(2, Math.ceil(distinct.length * 0.6))
    : matched === distinct.length
  ).sort((a, b) => b.matched - a.matched || b.score - a.score).map(({entry}) => entry);
}

function filterTopics() {
  const {terms, courseFilter, topicTerms, quickAnswer} = searchContext(query.value);
  const target = quickAnswer && answerHref(quickAnswer, query.value);
  if (target) quickAnswer.querySelector('a').setAttribute('href', target);
  const linkedTopic = target?.startsWith('#')
    ? document.getElementById(target.slice(1))?.closest('[data-search]')
    : null;
  for (const answer of answers) answer.hidden = answer !== quickAnswer;
  const candidates = topicIndex.filter(entry => !courseFilter || entry.course.id === courseFilter);
  let matches = candidates.filter(entry => entry.node === linkedTopic || topicTerms.every(term => entry.words.has(term)));
  const related = !matches.length && !quickAnswer;
  if (related) matches = rank(candidates, topicTerms, {related: true}).slice(0, 8);
  const shown = new Set(matches);
  for (const entry of topicIndex) {
    entry.node.hidden = !shown.has(entry);
    if (entry.disclosure) entry.disclosure.open = topicTerms.length > 0 && shown.has(entry);
  }
  for (const course of courses) {
    const firstPass = course.querySelector('.course-first-link, .first-pass');
    if (firstPass) firstPass.hidden = topicTerms.length > 0;
    for (const group of course.querySelectorAll('[data-topic-group]')) {
      const hasMatch = group.querySelector('[data-search]:not([hidden])') !== null;
      group.hidden = !hasMatch;
      if (group.tagName === 'DETAILS') group.open = topicTerms.length > 0 && hasMatch;
    }
    course.hidden = !matches.some(entry => entry.course === course);
  }
  const count = matches.length;
  if (!terms.length) {
    results.textContent = '';
  } else if (!count && !quickAnswer) {
    results.textContent = 'No matching topics. Try a shorter phrase such as “spacing” or “projection”.';
  } else {
    const topicsFound = count ? `${count} ${related ? 'related' : 'matching'} ${count === 1 ? 'topic' : 'topics'}` : '';
    results.textContent = [`“${query.value}”`, quickAnswer && 'Quick reference', topicsFound].filter(Boolean).join(' · ');
  }
}

let liveAnnouncement;
let liveValue = '';
let liveDismissed = false;
let composing = false;

function hideLive() {
  window.clearTimeout(liveAnnouncement);
  liveValue = '';
  livePanel.hidden = true;
  liveList.replaceChildren();
  liveStatus.textContent = '';
}

function previewMatches(value) {
  const {terms, courseFilter, topicTerms, quickAnswer} = searchContext(value);
  if (!terms.length) return [];
  const entries = [];
  function addQuickAnswer(node, title) {
    const choices = node.querySelectorAll('nav a');
    const href = choices.length > 1
      ? 'index.html?' + new URLSearchParams({q: node.dataset.answer.split('|')[0]}) + '#results'
      : answerHref(node, value);
    entries.push({title, href, subtitle: 'Quick reference'});
  }
  if (quickAnswer) addQuickAnswer(quickAnswer, quickAnswer.querySelector('h3').textContent.trim());
  if (!quickAnswer && topicTerms.length) {
    const candidates = answerIndex.filter(({node}) => !courseFilter || (node.dataset.course ?? 'animation-2d').split(' ').includes(courseFilter));
    for (const {node, title} of rank(candidates, topicTerms, {prefix: true}).slice(0, 2)) addQuickAnswer(node, title);
  }

  const topics = topicIndex.filter(entry => entry.href && (!courseFilter || entry.course.id === courseFilter));
  const matches = rank(topics, topicTerms, {prefix: true});
  const related = !matches.length && !entries.length;
  for (const entry of (related ? rank(topics, topicTerms, {related: true}) : matches)) {
    entries.push({
      title: entry.title, href: entry.href,
      subtitle: entry.course.querySelector('h3').textContent + (related ? ' · Related topic' : ' · Lesson or guide'),
    });
  }
  const seen = new Set();
  return entries.filter(({href}) => {
    if (!href) return false;
    const destination = new URL(liveHref(href), window.location.href).href;
    if (seen.has(destination)) return false;
    seen.add(destination);
    return true;
  }).slice(0, 6);
}

function liveHref(href) {
  return href.startsWith('#') ? 'index.html' + href : href;
}

function showLive() {
  const value = query.value.trim();
  if (!liveChoice.checked || liveDismissed || composing || value.length < 2 || !searchTerms(value).length) {
    hideLive();
    return;
  }
  if (!livePanel.hidden && liveValue === value) return;
  const matches = previewMatches(value);
  liveValue = value;
  liveList.replaceChildren(...matches.map(({title, href, subtitle}) => {
    const row = document.createElement('li');
    const link = document.createElement('a');
    const name = document.createElement('strong');
    const meta = document.createElement('span');
    link.href = liveHref(href);
    name.textContent = title;
    meta.textContent = subtitle;
    link.append(name, meta);
    row.append(link);
    return row;
  }));
  liveHint.hidden = Boolean(matches.length);
  liveHint.textContent = matches.length ? '' : 'No live matches. Try a shorter term or use Search to check related topics.';
  livePanel.hidden = false;
  window.clearTimeout(liveAnnouncement);
  liveStatus.textContent = '';
  liveAnnouncement = window.setTimeout(() => {
    liveStatus.textContent = matches.length ? matches.length + (matches.length === 1 ? ' live match.' : ' live matches.') : 'No live matches.';
  }, 180);
}

function searchUrl(value) {
  const url = new URL(window.location.href);
  if (value) {
    url.searchParams.set('q', value);
    url.hash = '#results';
  } else if (url.searchParams.has('q') || url.hash === '#results') {
    url.searchParams.delete('q');
    url.hash = '#search';
  }
  return url;
}

function applySearch(value) {
  query.value = value;
  appliedQuery = value;
  filterTopics();
  courseTitle.textContent = results.textContent ? 'Search results' : 'All class topics';
  topics.hidden = !results.textContent && !hashInTopics();
  share.hidden = !results.textContent;
  shareFallback.hidden = true;
  shareStatus.textContent = '';
}

function restoreSearch() {
  hideLive();
  const value = new URL(window.location.href).searchParams.get('q')?.trim() ?? '';
  if (value !== appliedQuery) applySearch(value);
  else query.value = value;
}

function submitSearch() {
  liveDismissed = true;
  hideLive();
  const value = query.value.trim();
  const url = searchUrl(value);
  if (url.href !== window.location.href) {
    try {
      window.history.pushState(null, '', url);
    } catch {
      window.location.assign(url);
      return;
    }
  }
  applySearch(value);
  if (results.textContent) {
    results.focus({preventScroll: true});
    results.scrollIntoView({block: 'start'});
  }
}

form.addEventListener('submit', event => {
  event.preventDefault();
  submitSearch();
});
for (const button of form.querySelectorAll('[data-keyword]')) {
  button.addEventListener('click', () => {
    query.value = button.textContent.trim();
    submitSearch();
  });
}
function previewInput() {
  if (!query.value.trim() && appliedQuery) submitSearch();
  liveDismissed = false;
  showLive();
}

query.addEventListener('input', event => {
  if (!event.isComposing && !composing) previewInput();
});
query.addEventListener('compositionstart', () => {
  composing = true;
  hideLive();
});
query.addEventListener('compositionend', () => {
  composing = false;
  previewInput();
});
query.addEventListener('focus', showLive);
liveChoice.addEventListener('change', () => {
  liveDismissed = false;
  if (liveChoice.checked) showLive();
  else hideLive();
});
form.addEventListener('keydown', event => {
  if (livePanel.hidden || event.isComposing || composing || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
  const onQuery = event.target === query;
  if (!onQuery && !liveList.contains(event.target)) return;
  if (event.key === 'Escape') {
    event.preventDefault();
    liveDismissed = true;
    hideLive();
    if (!onQuery) query.focus();
  } else if (event.key === 'ArrowDown' || (!onQuery && event.key === 'ArrowUp')) {
    const links = [...liveList.querySelectorAll('a')];
    if (!links.length) return;
    const index = links.indexOf(event.target);
    const next = event.key === 'ArrowDown' ? links[Math.min(index + 1, links.length - 1)] : links[index - 1] || query;
    event.preventDefault();
    next.focus();
  }
});
document.querySelector('#clear-search').addEventListener('click', () => {
  query.value = '';
  submitSearch();
  query.focus();
});

document.querySelector('#copy-search-link').addEventListener('click', async () => {
  const copiedQuery = appliedQuery;
  const address = searchUrl(copiedQuery).href;
  try {
    await navigator.clipboard.writeText(address);
    if (appliedQuery !== copiedQuery) return;
    shareFallback.hidden = true;
    shareStatus.textContent = 'Search link copied.';
  } catch {
    if (appliedQuery !== copiedQuery) return;
    shareLink.value = address;
    shareFallback.hidden = false;
    shareLink.focus();
    shareLink.setSelectionRange(0, address.length);
    shareStatus.textContent = 'Use your device’s Copy command to copy this link.';
  }
});

window.addEventListener('popstate', () => window.setTimeout(restoreSearch, 0));
window.addEventListener('pageshow', event => {
  if (event.persisted) window.setTimeout(restoreSearch, 0);
});
// The full topic lists are the search index: show them for a search or a link into them.
function hashInTopics() {
  const target = location.hash.length > 1 && document.getElementById(decodeURIComponent(location.hash.slice(1)));
  return Boolean(target && topics.contains(target));
}
function revealHashTarget() {
  if (!hashInTopics()) return;
  topics.hidden = false;
  document.getElementById(decodeURIComponent(location.hash.slice(1))).scrollIntoView();
}
window.addEventListener('hashchange', revealHashTarget);
restoreSearch();
revealHashTarget();
document.querySelector('#search-live-option').hidden = false;
