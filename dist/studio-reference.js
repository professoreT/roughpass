(() => {
  const get = id => document.getElementById(id);
  const search = get('reference-search');
  const query = get('reference-query');
  const appPicker = get('reference-app');
  const platformPicker = get('reference-platform');
  const versionPicker = get('reference-release');
  const inputPicker = get('reference-input');
  const status = get('reference-status');
  const views = [...search.querySelectorAll('[data-reference-view]')];
  const url = new URL(window.location.href);
  const initialPlatform = url.searchParams.get('platform');
  const platformValues = [...platformPicker.options].map(option => option.value);
  let manualPlatform = initialPlatform === 'all' || platformValues.includes(initialPlatform);
  let view = url.searchParams.get('view') === 'shortcuts' || url.hash === '#shortcuts' ? 'shortcuts' : 'glossary';
  const appFor = id => shortcutApps.find(app => app.id === id);
  const platformLabels = {mac: 'Mac', windows: 'Windows', desktop: 'Windows/Linux'};
  const platformWords = {
    mac: 'mac', macos: 'mac', osx: 'mac', macbook: 'mac',
    windows: 'windows', win: 'windows', pc: 'windows', win10: 'windows', win11: 'windows',
    linux: 'linux', ipad: 'ipad', ipados: 'ipad',
  };
  let manualRelease = '';
  const filler = new Set('a an and any app are by can could course define definition definitions do does find for glossary hotkey hotkeys how i in is it keybind keybinds keyboard lookup me my need of on please shortcut shortcuts show the there to use using want what where which with'.split(' '));

  function terms(text) {
    const normalized = text.toLowerCase().normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/⌘/g, ' command ').replace(/⌃/g, ' ctrl ')
      .replace(/⌥/g, ' option ').replace(/⇧/g, ' shift ')
      .replace(/\bcmd\b/g, 'command').replace(/\bcontrol\b/g, 'ctrl')
      .replace(/\b(?:mac[\s-]+os|os[\s-]+x)\b/g, 'macos')
      .replace(/\b2[\s-]*dope\b/g, '2dope').replace(/\bthree[.\s-]*js\b/g, 'threejs')
      .replace(/\bn[\s-]*gons?\b/g, 'ngon').replace(/\bf[\s-]*curves?\b/g, 'fcurve')
      .replace(/\bx[\s-]*sheets?\b/g, 'exposure sheet')
      .replace(/\b(in[\s-]*between)s?\b/g, 'inbetween')
      .replace(/['’]s\b/g, '')
      .replace(/\bdma[\s-]*(?:30|20|2|1)\b/g, '')
      .replace(/\bedge[\s-]+(loop|ring)s\b/g, 'edge $1')
      .replace(/\bspace\s*bar\b/g, 'spacebar')
      .replace(/([a-z0-9])\?/g, '$1');
    return (normalized.match(/[a-z0-9]+|\?/g) || []).filter(word => !filler.has(word));
  }

  function matches(words, text) {
    const available = new Set(terms(text));
    return words.every(word => available.has(word));
  }

  function element(tag, text, className) {
    const node = document.createElement(tag);
    if (text) node.textContent = text;
    if (className) node.className = className;
    return node;
  }

  function link(title, href) {
    const anchor = element('a', title);
    anchor.href = href;
    return anchor;
  }

  function group(title, note, open) {
    const disclosure = element('details', '', 'reference-group');
    const summary = element('summary', title);
    if (note) summary.append(' ', element('span', note, 'reference-count'));
    disclosure.append(summary);
    disclosure.open = open;
    return disclosure;
  }

  function row(list, term) {
    const entry = element('div', '', 'reference-entry');
    entry.append(element('dt', term));
    list.append(entry);
    return entry;
  }

  function showGlossary() {
    const results = get('glossary-results');
    const words = terms(query.value);
    const exact = query.value.trim().toLowerCase();
    const groups = [];
    let count = 0;
    for (const section of glossaryGroups) {
      const matchesHere = section.terms.filter(([term, definition, , aliases]) => (
        matches(words, [term, aliases, definition].join(' '))
      ));
      if (!matchesHere.length) continue;
      const exactIndex = matchesHere.findIndex(([term]) => term.toLowerCase() === exact);
      if (exactIndex > 0) matchesHere.unshift(...matchesHere.splice(exactIndex, 1));
      const disclosure = group(section.title, String(matchesHere.length), words.length > 0);
      const list = element('dl', '', 'reference-list');
      for (const [term, definition, lesson, , example] of matchesHere) {
        const item = row(list, term);
        const resource = element('dd');
        const lessonLink = link('Open related lesson', lesson);
        lessonLink.setAttribute('aria-label', 'Open related lesson for ' + term);
        resource.append(lessonLink);
        item.append(element('dd', definition));
        if (example) item.append(element('dd', example));
        item.append(resource);
      }
      disclosure.append(list);
      if (exactIndex >= 0) groups.unshift(disclosure);
      else groups.push(disclosure);
      count += matchesHere.length;
    }
    results.replaceChildren(...groups);
    return count ? count + (count === 1 ? ' glossary term.' : ' glossary terms.')
      : 'No terms found. Try a shorter phrase or switch to App shortcuts.';
  }

  function matchesVersion(id, family) {
    return Boolean(family && (family === id || (/^\d/.test(family) && id.startsWith(family + '.'))));
  }

  function knownRelease(app, id) {
    return app.releases.find(release => [release.id, ...(release.aliases || [])].some(family => matchesVersion(id, family)));
  }

  function versionInQuery(value) {
    const match = value.match(/\b(?:version\s+|v)?(\d{1,4}(?:\.\d+)+)(?:[abfp]\d+)?\b/i)
      || value.match(/\b(?:version\s+|v)(\d{1,4})\b/i)
      || value.match(/\b(r\d{2,4})\b/i);
    if (match) return {id: match[1].toLowerCase(), text: value.replace(match[0], '')};

    const major = value.match(/\b(affinity|blender|dreams|godot|ipados|procreate|resolve|unity|unreal(?: engine)?)\s+(\d{1,4})\b/i);
    if (major) {
      const appName = major[1].toLowerCase();
      const majorSize = ['resolve', 'ipados'].includes(appName) ? 2 : 1;
      if (major[2].length <= majorSize || (appName === 'unity' && major[2] === '6000')) {
        return {id: major[2], text: value.replace(major[0], major[1])};
      }
    }
    return {id: '', text: value};
  }

  function shortcutQuery() {
    const version = versionInQuery(query.value);
    const words = terms(version.text);
    const platforms = new Set(words.filter(word => Object.hasOwn(platformWords, word)).map(word => platformWords[word]));
    if (!manualPlatform) platformPicker.value = platforms.size === 1 ? [...platforms][0] : '';
    const platform = platformPicker.value;
    return {
      version: version.id,
      words,
      platform,
      ipad: platform === 'ipad',
    };
  }

  function selectedRelease(app, lookup, explicit) {
    if (explicit && manualRelease === 'other' && !lookup.version) return undefined;
    const ipadGuide = lookup.ipad && knownRelease(app, 'ipad');
    if (ipadGuide) {
      return !lookup.version || matchesVersion(lookup.version, ipadGuide.family) ? ipadGuide : undefined;
    }
    if (lookup.version) return knownRelease(app, lookup.version);
    if (explicit && manualRelease === 'ipad' && lookup.platform && !lookup.ipad) return app.releases[0];
    return explicit ? knownRelease(app, manualRelease) : app.releases[0];
  }

  function chooseVersionOptions(id = '') {
    const app = appFor(appPicker.value);
    get('reference-release-field').hidden = !app;
    versionPicker.replaceChildren();
    manualRelease = '';
    if (!app) return;
    for (const release of app.releases) versionPicker.add(new Option(release.label, release.id));
    versionPicker.add(new Option('Another release or custom keymap', 'other'));
    manualRelease = id ? knownRelease(app, id)?.id || 'other' : app.releases[0].id;
  }

  function matchingBinding(binding, platform) {
    if (typeof binding === 'string' || !platform) return binding;
    const platformKey = platform === 'linux' ? 'desktop' : platform;
    if (binding[platformKey]) return {[platformKey]: binding[platformKey]};
    if (platform === 'windows' && binding.desktop) return {desktop: binding.desktop};
    return null;
  }

  function addBinding(entry, type, binding) {
    const line = element('dd', '', 'reference-binding');
    if (type !== 'keyboard') {
      line.append(element('span', binding));
    } else if (typeof binding === 'string') {
      line.append(element('kbd', binding));
    } else {
      for (const [platform, keys] of Object.entries(binding)) {
        const choice = element('span', platformLabels[platform]);
        choice.append(element('kbd', keys));
        line.append(choice);
      }
    }
    entry.append(line);
  }

  function showShortcuts() {
    const explicitApp = appFor(appPicker.value);
    const lookup = shortcutQuery();
    const platformQuery = ['mac', 'windows'].includes(lookup.platform) ? '?platform=' + lookup.platform : '';
    get('reference-function-key-help').href = 'interface-help.html' + platformQuery + '#function-keys';
    const requestedVersion = lookup.version;
    const words = lookup.words;
    const appTerms = ' ' + words.join(' ') + ' ';
    const apps = explicitApp ? [explicitApp] : shortcutApps;
    function nameScore(app) {
      return Math.max(0, ...[app.name, app.id, ...(app.queryNames || [])].map(name => {
        const phrase = terms(name);
        return phrase.length && appTerms.includes(' ' + phrase.join(' ') + ' ') ? phrase.length : 0;
      }));
    }
    const bestScore = Math.max(...apps.map(nameScore));
    const groups = [];
    let count = 0;

    for (const app of apps) {
      const name = [app.name, app.aliases, ...(app.queryNames || [])].join(' ');
      const namedInQuery = bestScore > 0 && nameScore(app) === bestScore;
      if (!explicitApp && ((bestScore && !namedInQuery) || (requestedVersion && !namedInQuery))) continue;
      const release = selectedRelease(app, lookup, Boolean(explicitApp));
      if (explicitApp) versionPicker.value = release?.id || 'other';
      const platforms = release?.platforms || app.platforms;
      const platformMatches = !lookup.platform || !platforms || platforms.includes(lookup.platform);
      const searchWords = words.filter(word => !Object.hasOwn(platformWords, word));
      const list = element('dl', '', 'reference-list');
      let appCount = 0;

      const sets = release ? app.sets.filter(set => set.versions.includes(release.id)) : [];
      if (platformMatches) {
        for (const set of sets) {
          for (const [action, type, binding, context, aliases, sourceKey] of set.controls) {
            if (inputPicker.value && inputPicker.value !== type) continue;
            const displayed = matchingBinding(binding, lookup.platform);
            if (!displayed) continue;
            const keys = typeof displayed === 'string' ? [displayed] : Object.values(displayed);
            const text = [name, release.label, action, type, context, aliases].join(' ');
            if (!keys.some(value => matches(searchWords, text + ' ' + value))) continue;
            const entry = row(list, action);
            addBinding(entry, type, displayed);
            entry.append(element('dd', context, 'reference-action'));
            if (sourceKey) {
              const source = release.sources?.[sourceKey] || app.sources?.[sourceKey];
              const note = element('dd');
              const sourceLink = link('Source for this control', source);
              sourceLink.setAttribute('aria-label', 'Source for ' + action + ' in ' + app.name);
              note.append(sourceLink);
              entry.append(note);
            }
            appCount++;
          }
        }
      }

      if (!appCount && !explicitApp && !namedInQuery) continue;
      const releaseNote = release?.label || (requestedVersion ? requestedVersion + ' · see publisher' : 'See publisher');
      const disclosure = group(app.name, releaseNote, Boolean(explicitApp || words.length));
      const locate = element('p', app.locate);
      if (!release) disclosure.append(element('p', 'For this release or keymap, find the current assignments in the app or publisher’s guide.'));
      else if (!platformMatches) disclosure.append(element('p', 'This guide covers a different platform. Check the publisher for the device you’re using.'));
      else if (!sets.length) disclosure.append(element('p', 'Use the publisher’s guide while the shortcuts for this release are being reviewed.'));
      else if (!appCount) disclosure.append(element('p', 'No listed controls match these filters. Check the guide for more commands.'));
      const sources = element('p', '', 'reference-source');
      if (release) sources.append(link('Guide for this set', release.guide));
      sources.append(link('Publisher and updates', app.updates));
      disclosure.append(locate, sources, list);
      groups.push(disclosure);
      count += appCount;
    }

    get('shortcut-results').replaceChildren(...groups);
    if (count) return count + (count === 1 ? ' control.' : ' controls.');
    if (requestedVersion && !groups.length) return 'Choose an app to look up that release.';
    return groups.length ? 'Check the app guide below.' : 'No controls found. Try an app name, command, or key combination.';
  }

  function updateUrl() {
    const next = new URL(window.location.href);
    const state = {
      q: query.value.trim(),
      view: view === 'shortcuts' ? view : '',
      app: view === 'shortcuts' ? appPicker.value : '',
      version: view === 'shortcuts' ? manualRelease : '',
      input: view === 'shortcuts' ? inputPicker.value : '',
      platform: view === 'shortcuts' && manualPlatform ? platformPicker.value || 'all' : '',
    };
    for (const [key, value] of Object.entries(state)) {
      if (value) next.searchParams.set(key, value);
      else next.searchParams.delete(key);
    }
    if (next.hash === '#shortcuts' || next.hash === '#glossary') next.hash = '';
    if (next.href !== window.location.href) {
      try {
        window.history.replaceState(null, '', next);
      } catch {
        // The results also work when history is unavailable.
      }
    }
  }

  function render() {
    get('glossary').hidden = view !== 'glossary';
    get('shortcuts').hidden = view !== 'shortcuts';
    get('shortcut-filters').hidden = view !== 'shortcuts';
    for (const button of views) button.setAttribute('aria-pressed', String(button.dataset.referenceView === view));
    get('reference-query-label').textContent = view === 'glossary' ? 'Search glossary terms' : 'Search apps, commands, or keys';
    query.placeholder = view === 'glossary' ? 'Try edge loop, parallax, or X-sheet' : 'Try Blender 4.5, Ctrl + R, or Affinity iPad';
    status.textContent = view === 'glossary' ? showGlossary() : showShortcuts();
  }

  const refresh = () => { render(); updateUrl(); };
  for (const app of shortcutApps) appPicker.add(new Option(app.name, app.id));
  query.value = url.searchParams.get('q') || '';
  appPicker.value = appFor(url.searchParams.get('app'))?.id || '';
  if (manualPlatform && initialPlatform !== 'all') platformPicker.value = initialPlatform;
  const initialInput = url.searchParams.get('input');
  if ([...inputPicker.options].some(option => option.value === initialInput)) inputPicker.value = initialInput;
  chooseVersionOptions(url.searchParams.get('version'));
  for (const button of views) {
    button.addEventListener('click', () => { view = button.dataset.referenceView; refresh(); });
  }
  search.addEventListener('submit', event => { event.preventDefault(); refresh(); });
  search.addEventListener('reset', event => {
    event.preventDefault();
    query.value = '';
    appPicker.value = '';
    inputPicker.value = '';
    manualPlatform = false;
    platformPicker.value = '';
    chooseVersionOptions();
    refresh();
    query.focus();
  });
  query.addEventListener('input', refresh);
  appPicker.addEventListener('change', () => { chooseVersionOptions(); refresh(); });
  versionPicker.addEventListener('change', () => {
    manualRelease = versionPicker.value;
    query.value = versionInQuery(query.value).text.replace(/\b(?:for\s+)?ipad\b/gi, '').trim().replace(/\s{2,}/g, ' ');
    refresh();
  });
  inputPicker.addEventListener('change', refresh);
  platformPicker.addEventListener('change', () => {
    manualPlatform = true;
    refresh();
  });
  search.hidden = false;
  render();
})();
