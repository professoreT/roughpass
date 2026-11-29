(() => {
  for (const recipe of document.querySelectorAll('[data-python-recipe]')) {
    const file = recipe.querySelector('[data-python-file]');
    const source = recipe.querySelector('[data-python-code]');
    const label = recipe.querySelector('[data-python-label]');
    const copy = recipe.querySelector('[data-python-copy]');
    const status = recipe.querySelector('[data-python-status]');
    let loading = false;

    async function loadCode() {
      if (!recipe.open || source.value || loading) return;
      loading = true;
      try {
        const response = await fetch(file.href);
        if (!response.ok) throw new Error('Could not load the script.');
        source.value = await response.text();
        label.hidden = false;
        source.hidden = false;
        copy.hidden = false;
        status.textContent = '';
      } catch {
        status.textContent = 'Download the script to open it directly in Blender.';
      } finally {
        loading = false;
      }
    }

    recipe.addEventListener('toggle', loadCode);
    loadCode();
    copy.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(source.value);
        status.textContent = 'Python copied.';
      } catch {
        source.focus();
        source.select();
        status.textContent = 'The code is selected. Use your device’s Copy command.';
      }
    });
  }
})();
