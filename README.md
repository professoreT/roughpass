# Rough Pass

Rough Pass is a draft classroom companion for Digital Media Arts at Long Beach City College. It includes practice and reference material for DMA 1, DMA 2, DMA 20, and DMA 30.

## Preview on your desktop

Extract the ZIP and open the Rough-Pass folder in a terminal. Run this command with Python 3 from the extracted folder.

```sh
python3 -m http.server 8000 --bind 127.0.0.1 --directory dist
```

On Windows, use `py -3` in place of `python3` if your installation uses the Python launcher. Open http://127.0.0.1:8000/ in your browser. Stop the local server with Ctrl+C when finished.

## Files in this package

- `dist/` contains the editable HTML, CSS, JavaScript, and assets. It is also the directory a static host should publish.
- `scripts/check-studio-reference.mjs` checks glossary entries, app shortcuts, sources, and lesson references.
- `CLAUDE-PROMPT.md` is the handoff prompt for GitHub and domain setup.

Run the included check with Node.js 20 or later.

```sh
node scripts/check-studio-reference.mjs
```

Start with `dist/index.html`. Use the four course entry points, the search box, and a sample download to check a preview. See the handoff prompt for the prior verification scope and open checks.

Third-party notices for the fonts and Three.js are in `dist/assets/`. The classroom draft has no site-wide license declaration in this package.
