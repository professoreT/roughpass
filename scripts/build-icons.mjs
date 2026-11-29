// Writes the Rough Pass icon set to dist/assets/icons/<name>.svg.
//   node scripts/build-icons.mjs
// One style: 24×24 grid, 1.8 px round strokes, ink outline with one teal accent.
// To change or add an icon, edit the table below and rerun.
import {mkdirSync, writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';

const out = fileURLToPath(new URL('../dist/assets/icons/', import.meta.url));
const INK = '#182338';
const TEAL = '#00665f';

// [ink layer, teal accent layer]
const icons = {
  ask: ['<path d="M4 5h16v11H10l-5 4v-4H4z"/>', '<path d="M8.5 9.5h7M8.5 12.5h4.5"/>'],
  board: ['<rect x="3" y="4.5" width="7.5" height="6" rx="1"/><rect x="13.5" y="4.5" width="7.5" height="6" rx="1"/><rect x="3" y="13.5" width="7.5" height="6" rx="1"/>', '<path d="M13.5 15h7.5M13.5 18h5"/>'],
  bone: ['<path d="M12 5.5 16 9l-4 11.5L8 9z"/>', '<path d="M8 9h8"/><circle cx="12" cy="3.5" r="1.5"/>'],
  build: ['<path d="M3 20h5v-5h5v-5h5V5"/>', '<path d="M18 5h3"/><path d="M3 20h18"/>'],
  camera: ['<path d="M4 8h3l1.5-2.5h7L17 8h3v11H4z"/>', '<circle cx="12" cy="13.2" r="3.3"/>'],
  check: ['<rect x="4" y="4" width="16" height="16" rx="2"/>', '<path d="m8 12.2 2.8 2.8L16.2 9"/>'],
  clock: ['<circle cx="12" cy="12" r="8.5"/>', '<path d="M12 7.5V12l3 2"/>'],
  cube: ['<path d="M12 3 4 7.5v9L12 21l8-4.5v-9z"/><path d="M4 7.5 12 12l8-4.5"/>', '<path d="M12 12v9"/>'],
  curve: ['<path d="M4 18c4 0 5-12 9-12s5 6 7 6"/>', '<path d="M13 6h4"/><circle cx="4" cy="18" r="1.6"/><circle cx="20" cy="12" r="1.6"/>'],
  eye: ['<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/>', '<circle cx="12" cy="12" r="3"/>'],
  film: ['<rect x="3" y="5" width="18" height="14" rx="1.5"/><path d="M7 5v14M17 5v14"/>', '<path d="M3 9h4M3 15h4M17 9h4M17 15h4"/>'],
  folder: ['<path d="M3 7a1 1 0 0 1 1-1h5l2 2h9a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1z"/>', '<path d="M3 11h18"/>'],
  layers: ['<path d="M12 3.5 3 8.5l9 5 9-5z"/>', '<path d="m3 12.5 9 5 9-5"/><path d="m3 16.5 9 5 9-5"/>'],
  light: ['<path d="M8.6 14.2A5.5 5.5 0 1 1 15.4 14.2c-.8.7-1 1.4-1 2.8H9.6c0-1.4-.2-2.1-1-2.8z"/>', '<path d="M9.5 20h5"/>'],
  note: ['<path d="M6 3h9l4 4v14H6z"/><path d="M15 3v4h4"/>', '<path d="M9 11h7M9 14h7M9 17h4"/>'],
  pen: ['<path d="M4 20l1.4-4.6L15.8 5a2.1 2.1 0 0 1 3 3L8.6 18.6z"/>', '<path d="m13.8 7 3 3"/>'],
  repair: ['<rect x="2.8" y="8.8" width="18.4" height="6.4" rx="3.2" transform="rotate(-45 12 12)"/>', '<path d="M10.6 10.6h.01M13.4 13.4h.01M13.4 10.6h.01M10.6 13.4h.01"/>'],
  repeat: ['<path d="m17 3.5 3 3-3 3"/><path d="M4 11.5v-3a2 2 0 0 1 2-2h14"/>', '<path d="m7 20.5-3-3 3-3"/><path d="M20 12.5v3a2 2 0 0 1-2 2H4"/>'],
  screen: ['<rect x="3" y="4" width="18" height="12" rx="1.5"/>', '<path d="M8 20h8M12 16v4"/>'],
  target: ['<circle cx="12" cy="12" r="8.5"/>', '<circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r=".9"/>'],
  type: ['<path d="M5 7V4.5h14V7M12 4.5v15"/>', '<path d="M9 19.5h6"/>'],
  upload: ['<path d="M4 15v4.5h16V15"/>', '<path d="M12 15V4.5M7.5 9 12 4.5 16.5 9"/>'],
  versions: ['<rect x="8.5" y="3" width="11.5" height="14" rx="1.5"/>', '<path d="M5 7v13.5h11"/>'],
};

mkdirSync(out, {recursive: true});
for (const [name, [ink, accent]] of Object.entries(icons)) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><g stroke="${INK}">${ink}</g><g stroke="${TEAL}">${accent}</g></svg>\n`;
  writeFileSync(join(out, `${name}.svg`), svg);
}
console.log(`Wrote ${Object.keys(icons).length} icons to dist/assets/icons/`);
