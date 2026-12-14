(() => {
  const readers = {
    lighting: source => ({angle: Number(source.querySelector('#light-angle').value)}),
    material: source => ({
      color: source.querySelector('#base-color').value,
      roughness: Number(source.querySelector('#roughness').value),
      connected: source.querySelector('#surface-wire').checked,
      noise: source.querySelector('#noise-wire').checked,
    }),
    projection: source => ({
      mode: source.querySelector('#display-mode').value,
      design: source.querySelector('#projection-design').value,
      visible: source.querySelector('#toggle-display').getAttribute('aria-pressed') === 'true',
    }),
    parallax: source => ({offset: Number(source.querySelector('#parallax-camera').value)}),
  };
  for (const panel of document.querySelectorAll('[data-live-model]')) {
    const kind = panel.dataset.liveModel;
    const open = panel.querySelector('[data-model-open]');
    const stage = panel.querySelector('[data-model-stage]');
    const host = panel.querySelector('[data-model-viewport]');
    const status = panel.querySelector('[data-model-status]');
    const source = panel.closest('[data-model-source]');
    const fallback = source?.querySelector('[data-model-fallback]');
    const gameStatus = panel.querySelector('[data-model-game-status]');
    let viewer;
    let clueShown = false;
    let solved = false;
    let selection = '';

    // Same rules as the 2D starter's state map: Ready -> Clue -> Solved, and only Reset leaves Solved.
    function pick(marker) {
      if (solved) {
        gameStatus.textContent = 'The door is open. Reset to play again.';
        return;
      }
      selection = marker;
      if (!clueShown) gameStatus.textContent = 'Reveal the clue to find out which key fits.';
      else if (marker === 'round') {
        solved = true;
        gameStatus.textContent = 'It fits. The round key opens the door. Reset to try again.';
      } else gameStatus.textContent = 'That key does not fit. Look for the key that matches the round keyhole.';
      viewer?.update({selection, open: solved});
    }

    function close(message) {
      const restoreFocus = stage.contains(document.activeElement);
      viewer?.dispose();
      viewer = undefined;
      stage.hidden = true;
      if (fallback) fallback.hidden = false;
      open.textContent = 'Open live 3D';
      open.setAttribute('aria-expanded', 'false');
      status.textContent = message;
      if (restoreFocus) open.focus();
    }

    function sync() {
      if (!viewer) return;
      if (kind === 'cuff') viewer.update({showEdges: panel.querySelector('[data-model-edges]').checked});
      if (kind === 'blockout') viewer.update({
        extendedArm: source.querySelector('input[name="arm-position"]:checked').value === 'extended',
        silhouette: source.querySelector('#show-silhouette').checked,
      });
      if (kind === 'uv') {
        const active = source.querySelector('[data-uv-columns][aria-pressed="true"]');
        viewer.update({columns: Number(active.dataset.uvColumns)});
      }
      if (kind === 'door') viewer.update({selection, open: solved});
      if (readers[kind]) viewer.update(readers[kind](source));
    }

    open.addEventListener('click', async () => {
      if (open.getAttribute('aria-disabled') === 'true') return;
      if (viewer) {
        close('');
        return;
      }
      open.setAttribute('aria-disabled', 'true');
      status.textContent = 'Loading the 3D model…';
      try {
        const {createLiveViewer} = await import('./live-models.js');
        stage.hidden = false;
        const parts = ['blockout', 'lighting'].includes(kind) ? {body: bodyParts, tucked: tuckedArm, extended: extendedArm} : undefined;
        viewer = createLiveViewer(host, {
          kind, parts, onPick: pick,
          onLost: () => close('The 3D view stopped. The example on this page is still available.'),
        });
        sync();
        if (kind === 'blockout') viewer.frontAngle(Number(source.querySelector('#blockout-angle').value));
        if (fallback) fallback.hidden = true;
        open.textContent = 'Close live 3D';
        open.setAttribute('aria-expanded', 'true');
        status.textContent = '';
      } catch {
        close('Live 3D could not load here. You can still use the example on this page.');
      } finally {
        open.removeAttribute('aria-disabled');
      }
    });

    panel.addEventListener('click', event => {
      const button = event.target.closest('button');
      if (!button) return;
      if (button.dataset.modelOrbit) {
        if (kind === 'blockout' && button.dataset.modelOrbit === 'reset') {
          viewer?.frontAngle(Number(source.querySelector('#blockout-angle').value));
        } else viewer?.view(button.dataset.modelOrbit);
      }
      if (button.dataset.modelMarker) pick(button.dataset.modelMarker);
      if (button.hasAttribute('data-model-clue') && !solved) {
        clueShown = true;
        gameStatus.textContent = 'Clue: The keyhole is round.';
      }
      if (button.hasAttribute('data-model-reset')) {
        clueShown = false;
        solved = false;
        selection = '';
        gameStatus.textContent = 'Reveal the clue or choose a key.';
        sync();
      }
    });

    if (kind === 'cuff') panel.addEventListener('change', sync);
    if (kind === 'uv') source.addEventListener('click', event => {
      if (event.target.closest('[data-uv-columns]')) sync();
    });
    if (kind === 'blockout') {
      source.addEventListener('change', event => {
        if (event.target.matches('#show-silhouette, input[name="arm-position"]')) sync();
      });
      function syncAngle() { viewer?.frontAngle(Number(source.querySelector('#blockout-angle').value)); }
      source.querySelector('#blockout-angle').addEventListener('input', syncAngle);
      source.addEventListener('click', event => {
        if (event.target.closest('[data-angle]')) syncAngle();
      });
    }
    if (readers[kind]) {
      for (const type of ['input', 'change', 'click']) {
        source.addEventListener(type, event => {
          const control = event.target.closest('[data-model-sync]');
          if (!control) return;
          const action = control.matches('button') ? 'click' : control.type === 'range' ? 'input' : 'change';
          if (type !== action) return;
          sync();
          if (kind === 'parallax') {
            const offset = readers.parallax(source).offset;
            const result = panel.querySelector('[data-parallax-result]');
            const observation = offset
              ? 'Camera moved ' + (offset > 0 ? 'right' : 'left') + '. The near post shifts farther across the frame than the distant hill.'
              : 'Camera centered. Move it left or right to compare the three depths.';
            if (result.textContent !== observation) result.textContent = observation;
          }
        });
      }
    }
    open.hidden = false;
  }
})();
