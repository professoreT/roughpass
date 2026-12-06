# Rough Pass

Rough Pass is a draft classroom companion for digital media and animation. It includes practice and reference material for Computer Graphics, Digital Media, 2D Animation, and 3D Animation.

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

## Week-by-week course pages

Each course's weeks live in `content/<course>.mjs`, one entry per weekly module. That file is the master copy of the curriculum. Its fields mirror a typical learning-platform module (module title, Start-here page, goals, wiki pages, one assignment) so a future course export can be generated from it.

After editing a content file, rebuild the pages and commit the results in `dist/`:

```sh
node scripts/build-weeks.mjs
```

This writes `dist/<course>-week-NN.html` and refreshes the week list between the `course-weeks` markers on the course hub page. Don't edit generated files by hand. `node scripts/build-weeks.mjs --check` fails if a page is out of date or an internal link is broken; the Pages workflow runs it before publishing.

## Images and icons

- `IMAGES.md` lists every image and media file: where it's used, its size, and its rights status. Regenerate it with `node scripts/image-inventory.mjs` after adding or replacing images. Rights live in `content/image-rights.mjs`.
- To replace an image, save the new file over the old one with the same name and format, at the listed size or aspect ratio.
- Step icons are one SVG set in `dist/assets/icons/`, drawn by `node scripts/build-icons.mjs`. Edit the table in that script to change or add an icon.

## Deployment

- Staging address: https://professoret.github.io/roughpass/
- Deployment branch: `main`
- Host: GitHub Pages, with the Pages source set to GitHub Actions.
- Custom domain: not set up yet.

Each push to `main` runs `.github/workflows/pages.yml`. It runs the reference check, then publishes the contents of `dist/` as the site root. Follow the run on the repository's Actions tab.

### Roll back

To undo a bad commit, revert it and push. The revert deploys like any other change.

```sh
git revert <bad-commit>
git push origin main
```

For a quicker temporary fix, open the last successful "Publish site to GitHub Pages" run on the Actions tab and choose **Re-run all jobs**. GitHub limits how long a run can be re-run, and the next push to `main` publishes again.
