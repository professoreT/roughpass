// Let a student opt in to direct canvas gestures without taking over the surrounding controls.
const defaultHelp = 'Direct 3D controls on. Drag to orbit. Press Escape or use Exit 3D controls to leave.';

export function attachViewportInput(host, canvas, controls, label, help = defaultHelp) {
  const doc = host.ownerDocument;
  const win = doc.defaultView;
  const listeners = new win.AbortController();
  const {signal} = listeners;
  let active = false;

  const enter = doc.createElement('button');
  enter.type = 'button';
  enter.className = 'viewport-enter';
  const enterLabel = doc.createElement('span');
  enterLabel.textContent = 'Enter 3D controls';
  enter.append(enterLabel);
  enter.setAttribute('aria-label', 'Enter 3D controls for ' + label);
  const exit = doc.createElement('button');
  exit.type = 'button';
  exit.className = 'viewport-exit';
  exit.textContent = 'Exit 3D controls';
  const notice = doc.createElement('span');
  notice.className = 'visually-hidden';
  notice.setAttribute('role', 'status');

  host.removeAttribute('aria-hidden');
  host.classList.add('viewport-input');
  host.setAttribute('role', 'region');
  host.setAttribute('aria-label', label);
  host.tabIndex = -1;
  canvas.setAttribute('aria-hidden', 'true');
  host.append(enter, exit, notice);

  function update() {
    controls.enabled = active;
    canvas.style.touchAction = active ? 'none' : 'pan-y pinch-zoom';
    host.dataset.viewportActive = String(active);
    enter.hidden = active;
    exit.hidden = !active;
  }

  function leave(restoreFocus = false) {
    if (!active) return;
    active = false;
    update();
    notice.textContent = 'Direct 3D controls off.';
    if (restoreFocus) enter.focus({preventScroll: true});
  }

  enter.addEventListener('click', () => {
    active = true;
    host.focus({preventScroll: true});
    update();
    notice.textContent = help;
  }, {signal});
  exit.addEventListener('click', () => leave(true), {signal});
  host.addEventListener('keydown', event => {
    if (!active || event.defaultPrevented || event.key !== 'Escape') return;
    event.preventDefault();
    event.stopPropagation();
    leave(true);
  }, {signal});
  host.addEventListener('focusout', event => {
    if (!host.contains(event.relatedTarget)) leave();
  }, {signal});
  doc.addEventListener('pointerdown', event => {
    if (!host.contains(event.target)) leave();
  }, {capture: true, signal});
  win.addEventListener('blur', () => leave(), {signal});
  update();

  return {
    get active() { return active; },
    leave,
    dispose() {
      leave();
      listeners.abort();
      enter.remove();
      exit.remove();
      notice.remove();
      host.classList.remove('viewport-input');
      host.removeAttribute('role');
      host.removeAttribute('aria-label');
      host.removeAttribute('tabindex');
      host.setAttribute('aria-hidden', 'true');
      delete host.dataset.viewportActive;
    },
  };
}
