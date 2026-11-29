(() => {
  function revealLinkedTarget() {
    let id;
    try {
      id = decodeURIComponent(window.location.hash.slice(1));
    } catch {
      return;
    }
    const target = document.getElementById(id);
    if (!target) return;

    const tier = target.closest('.tier-copy[hidden]');
    const tierButton = tier && [...document.querySelectorAll('.tier-controls button[aria-controls]')]
      .find(button => button.getAttribute('aria-controls') === tier.id);
    tierButton?.click();
    if (target.closest('[hidden]')) return;

    let revealed = Boolean(tierButton);
    for (let details = target.closest('details'); details; details = details.parentElement.closest('details')) {
      if (!details.open) {
        details.open = true;
        revealed = true;
      }
    }
    if (tierButton) {
      const destination = target === tier ? (tier.querySelector('h2, h3, h4') ?? tier) : target;
      if (destination.tabIndex < 0 && !destination.hasAttribute('tabindex')) {
        destination.tabIndex = -1;
        destination.addEventListener('blur', () => destination.removeAttribute('tabindex'), {once: true});
      }
      destination.focus({preventScroll: true});
    }
    if (revealed) target.scrollIntoView();
  }

  window.addEventListener('hashchange', revealLinkedTarget);
  document.addEventListener('click', event => {
    if (event.defaultPrevented || event.button !== 0 || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    const link = event.target.closest?.('a[href^="#"]');
    if (link && link.hash === window.location.hash) revealLinkedTarget();
  });
  revealLinkedTarget();
})();
