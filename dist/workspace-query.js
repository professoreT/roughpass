const workspaceQuery = (() => {
  const filler = new Set('a an all any and are at app back bring can do does everything find fix for from get got help how i in interface is it just me my now of on or out please see show some such than that the them this to ui up use used was what when where which why with workspace your'.split(' '));
  const symptoms = new Set('missing reset restore offscreen fullscreen stuck locked empty tiny floating collapsed disabled moved clipped covers'.split(' '));
  const controls = new Set('panel toolbar sidebar dock layout window windows menu inspector outliner timeline editor tools preview viewer console studio menubar control button slider tab cursor mouse pagebar render-result'.split(' '));
  const specificControls = new Set('toolbar sidebar dock outliner media-pool menubar pagebar inspector render-result tool tools'.split(' '));
  const projectContent = new Set('asset assets clip clips keyframe keyframes model mesh object objects texture textures footage media project file files artwork image images render frames storyboard captions'.split(' '));

  function normalize(value) {
    return value.toLowerCase().normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[‐‑‒–—]/g, '-')
      .replace(/\bdma[\s-]*(?:30|20|2|1)\b/g, '')
      .replace(/\bv?\d+\.\d+(?:\.\d+)*\b/g, '')
      .replace(/\b2[\s-]*dope\b/g, '2dope')
      .replace(/\b(?:isn['’]t|aren['’]t|not) showing\b/g, 'missing')
      .replace(/\b(?:can['’]t|cannot|couldn['’]t|could not) (?:find|see|locate)\b/g, 'missing')
      .replace(/\b(?:can['’]t|cannot|don['’]t|doesn['’]t|isn['’]t|aren['’]t)\b/g, '')
      .replace(/\b(?:messed up|scrambled|back to normal)\b/g, 'reset')
      .replace(/\b(?:2nd|second) (?:screen|display)\b/g, 'second monitor')
      .replace(/\bone (?:huge|big|giant) (?:pane|panel|editor)\b/g, 'fullscreen editor')
      .replace(/\bone (?:view|editor|pane|panel) fills (?:the |my )?screen\b/g, 'fullscreen editor')
      .replace(/\bfills (?:the |my )?screen\b/g, 'fullscreen')
      .replace(/\b(?:off[\s-]*screen|(?:off|outside) (?:the |my )screen)\b/g, 'offscreen')
      .replace(/\b(?:not updating|won['’]t update)\b/g, 'locked')
      .replace(/\b(?:will not|won['’]t) (?:close|go away|return|open)\b/g, 'stuck')
      .replace(/\b(?:full[\s-]*screen|full[\s-]*size|maximi[sz]ed)\b/g, 'fullscreen')
      .replace(/\b(?:disappear(?:ed|s)?|vanish(?:ed|es)?|lost|gone|hidden|missing|went away)\b/g, 'missing')
      .replace(/\b(?:only|just) (?:see(?:ing)?|shows?) (?=(?:(?:the|my|a) )?(?:preview|canvas|playback|render (?:preview|result|window)|viewport)\b)/g, 'fullscreen ')
      .replace(/\b(?:greyed out|grayed out|grayed|greyed|inactive|unavailable)\b/g, 'disabled')
      .replace(/\b(?:detached|undocked|popped out|pop[ -]?out)\b/g, 'floating')
      .replace(/\b(?:blank|nothing in)\b/g, 'empty')
      .replace(/\b(?:too small|hard to read|too tiny)\b/g, 'tiny')
      .replace(/\bside[\s-]+bar\b/g, 'sidebar')
      .replace(/\btool[\s-]+bar\b/g, 'toolbar')
      .replace(/\b(?:menubar|menu bar)\b/g, 'menubar')
      .replace(/\b(?:page bar|page navigation)\b/g, 'pagebar')
      .replace(/\bmedia pool\b/g, 'media-pool')
      .replace(/\brender (?:result|window|preview)\b/g, 'render-result')
      .replace(/\b(?:panes?|panels)\b/g, 'panel')
      .replace(/\b(dock|toolbar|sidebar|timeline|layout|tab|button|layer|window|control|preview)s\b/g, (word, singular) => singular === 'window' ? word : singular);
  }

  function tokenize(normalized) {
    return (normalized.match(/media-pool|render-result|[a-z0-9]+/g) || []).filter(word => !filler.has(word));
  }

  function words(value) {
    return tokenize(normalize(value));
  }

  function platform(value) {
    const mac = /\b(?:mac|macos|macbook|os[\s-]*x|mac[\s-]*os|macintosh)\b/i.test(value);
    const windows = /\b(?:windows|win(?:10|11)?|pc)\b/i.test(value);
    return mac === windows ? '' : mac ? 'mac' : 'windows';
  }

  function isFunctionKeyLookup(value) {
    if (/\b(?:function[\s-]?keys?|f[\s-]?keys?|fn[\s-]?lock|f[\s-]?lock|fn|globe key|top[\s-]?(?:row keys?|keys?)|f1\s*[-–—]\s*f12)\b/i.test(value)) return true;
    if (/^\s*top[\s-]?row\s*$/i.test(value)) return true;
    return /\bf(?:1[0-2]|[1-9])\b/i.test(value)
      && /brightness|volume|mission control|spotlight|launchpad|siri|media keys?|desktop|plays? music|not working|doesn['’]t work|won['’]t work|does nothing|instead|doesn['’]t open|won['’]t open/i.test(value);
  }

  function isLookup(value) {
    const normalized = normalize(value);
    const tokens = tokenize(normalized);
    const has = set => tokens.some(word => set.has(word));
    if (/\b(?:interface|workspace|ui)[\s-]+(?:help|fix|recovery)\b|\bfix (?:my |your |the )?(?:workspace|interface)\b/.test(normalized)) return true;
    if (tokens.includes('f11') && /\b(?:chrome|browser)\b/.test(normalized)) return true;
    if (!has(symptoms)) return false;
    const lostLayers = tokens.includes('layer') && tokens.includes('missing')
      && (!has(projectContent) || /\b(?:affinity|procreate|ink\s*flo|2dope)\b/.test(normalized));
    if (lostLayers) return true;

    const nextToSymptom = index => symptoms.has(tokens[index - 1]) || symptoms.has(tokens[index + 1]);
    if (has(projectContent)) {
      if (tokens.includes('fullscreen') && (tokens.includes('preview') || tokens.includes('viewer'))) return true;
      const missingContent = tokens.some((token, index) => projectContent.has(token) && nextToSymptom(index));
      const explicitControlIssue = tokens.some((token, index) => specificControls.has(token) && nextToSymptom(index));
      return explicitControlIssue && !missingContent;
    }
    return has(specificControls) || has(controls) || tokens.includes('fullscreen') || tokens.includes('offscreen')
      || /\b(?:interface|workspace|ui)\b/.test(normalized);
  }

  return {words, isLookup, platform, isFunctionKeyLookup};
})();
