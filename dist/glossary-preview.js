(() => {
  const definitions = new Map(glossaryGroups.flatMap(({terms}) => terms.map(([term, definition]) => [term, definition])));
  const triggerLinks = [...document.querySelectorAll('a.glossary-term')];
  if (!triggerLinks.length) return;

  const preview = document.createElement('span');
  preview.id = 'glossary-preview';
  preview.className = 'glossary-preview';
  preview.hidden = true;
  preview.setAttribute('role', 'dialog');
  preview.setAttribute('aria-labelledby', 'glossary-preview-title');
  preview.setAttribute('aria-describedby', 'glossary-preview-definition');

  const title = document.createElement('strong');
  title.id = 'glossary-preview-title';
  title.tabIndex = -1;
  const definition = document.createElement('span');
  definition.id = 'glossary-preview-definition';
  const actions = document.createElement('span');
  actions.className = 'glossary-preview-actions';
  const entryLink = document.createElement('a');
  entryLink.textContent = 'Read glossary entry';
  const closeButton = document.createElement('button');
  closeButton.type = 'button';
  closeButton.textContent = 'Close';
  actions.append(entryLink, closeButton);
  preview.append(title, definition, actions);
  document.body.append(preview);

  let active = null;
  const margin = 12;
  function place(dismissOffscreen = false) {
    if (!active) return;
    const viewport = window.visualViewport;
    const left = viewport?.offsetLeft ?? 0;
    const top = viewport?.offsetTop ?? 0;
    const width = viewport?.width ?? (document.documentElement.clientWidth || window.innerWidth);
    const height = viewport?.height ?? (document.documentElement.clientHeight || window.innerHeight);
    const anchor = active.getBoundingClientRect();
    if (dismissOffscreen && (anchor.bottom <= top || anchor.top >= top + height ||
      anchor.right <= left || anchor.left >= left + width)) {
      dismiss(preview.contains(document.activeElement));
      return;
    }
    const below = anchor.bottom + 8;
    preview.style.maxWidth = `${width - margin * 2}px`;
    preview.style.maxHeight = `${height - margin * 2}px`;
    const card = preview.getBoundingClientRect();
    const preferredTop = below + card.height <= top + height - margin ? below : anchor.top - card.height - 8;
    preview.style.left = `${Math.max(left + margin, Math.min(anchor.left, left + width - card.width - margin))}px`;
    preview.style.top = `${Math.max(top + margin, Math.min(preferredTop, top + height - card.height - margin))}px`;
  }

  function dismiss(restoreFocus) {
    const trigger = active;
    active = null;
    trigger.setAttribute('aria-expanded', 'false');
    preview.hidden = true;
    document.body.append(preview);
    if (restoreFocus) trigger.focus({preventScroll: true});
  }

  for (const trigger of triggerLinks) {
    const term = new URL(trigger.href).searchParams.get('q');
    if (!definitions.has(term)) continue;
    trigger.setAttribute('aria-haspopup', 'dialog');
    trigger.setAttribute('aria-controls', preview.id);
    trigger.setAttribute('aria-expanded', 'false');
    trigger.addEventListener('click', event => {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      if (active === trigger) {
        dismiss(true);
        return;
      }
      if (active) dismiss(false);
      active = trigger;
      trigger.setAttribute('aria-expanded', 'true');
      title.textContent = term;
      definition.textContent = definitions.get(term);
      entryLink.href = trigger.href;
      trigger.after(preview);
      preview.hidden = false;
      place();
      title.focus({preventScroll: true});
    });
  }

  closeButton.addEventListener('click', () => dismiss(true));
  document.addEventListener('keydown', event => {
    if (!active || event.key !== 'Escape') return;
    event.preventDefault();
    dismiss(true);
  });
  document.addEventListener('focusin', event => {
    if (active && event.target !== active && !preview.contains(event.target)) dismiss(false);
  });
  document.addEventListener('click', event => {
    if (!active || active.contains(event.target) || preview.contains(event.target)) return;
    dismiss(preview.contains(document.activeElement));
  }, true);
  const reposition = () => place(true);
  window.addEventListener('resize', reposition);
  window.addEventListener('scroll', reposition, {passive: true});
  window.visualViewport?.addEventListener('resize', reposition);
  window.visualViewport?.addEventListener('scroll', reposition, {passive: true});
})();
