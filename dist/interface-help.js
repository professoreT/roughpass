(() => {
  const form = document.getElementById('workspace-search');
  const query = document.getElementById('workspace-query');
  const appChoice = document.getElementById('workspace-app');
  const platformChoice = document.getElementById('workspace-platform');
  const status = document.getElementById('workspace-status');
  const results = document.getElementById('workspace-results');
  const resultsLink = document.getElementById('workspace-results-link');
  const examples = [...form.querySelectorAll('[data-workspace-example]')];
  const platformCopies = [...results.querySelectorAll('[data-platform-copy]')];
  const start = new URL(window.location.href);
  const initialPlatform = start.searchParams.get('platform');
  let manualPlatform = ['mac', 'windows', 'all'].includes(initialPlatform);
  const {words} = workspaceQuery;

  const groups = [...document.querySelectorAll('[data-workspace-app]')].map(section => {
    const aliases = section.dataset.appAliases.split('|').map(words);
    const nameWords = new Set(aliases.flat());
    const fixes = [...section.querySelectorAll('[data-workspace-fix]')].map(node => {
      const title = node.querySelector('summary').textContent;
      const phrases = (node.dataset.workspacePhrases || '').split('|');
      return {
        node,
        title: new Set(words(title)),
        tags: new Set(words([node.dataset.workspaceFix, ...phrases, title].join(' '))),
        phrases: phrases.map(phrase => [...new Set(words(phrase).filter(word => !nameWords.has(word)))])
          .filter(phrase => phrase.length > 1),
      };
    });
    return {
      section, id: section.dataset.workspaceApp, title: section.querySelector('h2').textContent, aliases, fixes,
      deviceGuide: section.hasAttribute('data-device-guide'),
    };
  });
  for (const group of groups) {
    appChoice.add(new Option(group.title, group.id));
  }

  function searchGroups(tokens) {
    if (workspaceQuery.isFunctionKeyLookup(query.value)) {
      return {scope: groups.filter(group => group.id === 'keyboard'), tokens: ['function', 'keys'], scoped: true};
    }
    const phrase = ' ' + tokens.join(' ') + ' ';
    const names = groups.flatMap(group => group.aliases
      .filter(alias => phrase.includes(' ' + alias.join(' ') + ' '))
      .map(alias => ({group, alias})));
    const appNames = names.some(({group}) => !group.deviceGuide)
      ? names.filter(({group}) => !group.deviceGuide) : names;
    const longest = Math.max(0, ...appNames.map(({alias}) => alias.length));
    const named = new Set(appNames.filter(({alias}) => alias.length === longest).map(({group}) => group));
    const namedWords = new Set(appNames.filter(({group}) => named.has(group)).flatMap(({alias}) => alias));

    return {
      scope: appChoice.value ? groups.filter(group => group.id === appChoice.value)
        : named.size ? [...named] : groups,
      tokens: [...new Set(tokens.filter(token => !namedWords.has(token)))],
      scoped: Boolean(appChoice.value || named.size),
    };
  }

  function render() {
    if (!manualPlatform) platformChoice.value = workspaceQuery.platform(query.value);
    for (const copy of platformCopies) {
      copy.hidden = Boolean(platformChoice.value && copy.dataset.platformCopy !== platformChoice.value);
    }
    const {scope, tokens, scoped} = searchGroups(words(query.value));
    const candidates = scope.flatMap(group => group.fixes);
    let visible = candidates.filter(({tags}) => tokens.every(token => tags.has(token)));
    const phraseMatches = candidates.filter(({phrases}) => phrases.some(phrase =>
      phrase.every(word => tokens.includes(word)) && phrase.length === tokens.length
    ));
    if (phraseMatches.length) visible = phraseMatches;
    let alternate = false;
    let appOnly = false;
    if (!visible.length && tokens.length) {
      const scored = candidates.map(fix => {
        const matches = tokens.filter(token => fix.tags.has(token));
        const titleMatches = matches.filter(token => fix.title.has(token)).length;
        return {fix, matches: matches.length, score: matches.length * (tokens.length + 1) + titleMatches};
      });
      const best = Math.max(0, ...scored.map(result => result.score));
      const bestMatches = scored.filter(result => result.score === best);
      if (best && (scoped || bestMatches[0].matches > 1)) {
        visible = bestMatches.map(result => result.fix);
        alternate = true;
      } else if (scoped) {
        visible = candidates;
        appOnly = true;
      }
    }

    const shown = new Set(visible);
    for (const group of groups) {
      group.section.hidden = !group.fixes.some(fix => shown.has(fix));
      for (const fix of group.fixes) {
        fix.node.hidden = !shown.has(fix);
        if (fix.node.hidden) fix.node.open = false;
      }
    }
    if (tokens.length && visible.length === 1 && !appOnly) visible[0].node.open = true;
    const active = Boolean(tokens.length || scoped);
    resultsLink.hidden = !active || visible.length === 0;
    for (const button of examples) {
      button.setAttribute('aria-pressed', String(query.value.trim().toLowerCase() === button.dataset.workspaceExample));
    }

    const appLabel = scoped && scope.length === 1 ? ' for ' + scope[0].title : '';
    if (!visible.length) status.textContent = 'No matching fixes. Try an app name or a control like Layers or Inspector.';
    else if (appOnly) status.textContent = 'No issue matched. Showing all fixes' + appLabel + '.';
    else if (active) {
      const label = alternate ? ' related fix' : ' matching fix';
      status.textContent = visible.length + label + (visible.length === 1 ? '' : 'es') + appLabel + '.';
    } else status.textContent = '';
  }

  function targetFrom(hash) {
    try {
      return document.getElementById(decodeURIComponent(hash.slice(1)));
    } catch {
      return null;
    }
  }

  function updateUrl() {
    const next = new URL(window.location.href);
    for (const field of [query, appChoice]) {
      const value = field.value.trim();
      if (value) next.searchParams.set(field.name, value);
      else next.searchParams.delete(field.name);
    }
    if (manualPlatform) next.searchParams.set(platformChoice.name, platformChoice.value || 'all');
    else next.searchParams.delete(platformChoice.name);
    const target = targetFrom(next.hash);
    if (target?.closest('[hidden]')) next.hash = '';
    if (next.href !== window.location.href) {
      try { window.history.replaceState(null, '', next); }
      catch { /* The guide still works in browser previews without history access. */ }
    }
  }

  function refresh() {
    render();
    updateUrl();
  }

  function revealLinkedFix() {
    const fix = targetFrom(window.location.hash)?.closest('[data-workspace-fix]');
    if (!fix?.closest('[hidden]')) return;
    appChoice.value = fix.closest('[data-workspace-app]').dataset.workspaceApp;
    if (platformChoice.value) manualPlatform = true;
    query.value = '';
    refresh();
  }

  query.value = start.searchParams.get('q') || '';
  if (manualPlatform && initialPlatform !== 'all') platformChoice.value = initialPlatform;
  const appId = start.searchParams.get('app');
  if (groups.some(group => group.id === appId)) appChoice.value = appId;
  query.addEventListener('input', refresh);
  appChoice.addEventListener('change', refresh);
  platformChoice.addEventListener('change', () => {
    manualPlatform = true;
    refresh();
  });
  form.addEventListener('submit', event => {
    event.preventDefault();
    refresh();
    if (!resultsLink.hidden) results.focus();
  });
  form.addEventListener('reset', event => {
    event.preventDefault();
    query.value = '';
    appChoice.value = '';
    manualPlatform = false;
    refresh();
    query.focus();
  });
  for (const button of examples) {
    button.addEventListener('click', () => {
      query.value = button.dataset.workspaceExample;
      refresh();
    });
  }
  window.addEventListener('hashchange', revealLinkedFix);
  form.hidden = false;
  render();
  revealLinkedFix();
})();
