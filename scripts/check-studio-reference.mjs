// Run from any directory. Add --releases to check supported public release feeds.
import {readdirSync, readFileSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import vm from 'node:vm';
import assert from 'node:assert/strict';

const site = fileURLToPath(new URL('../dist/', import.meta.url));
const context = vm.createContext({});
for (const file of ['glossary-data.js', 'shortcut-data.js']) {
  vm.runInContext(readFileSync(join(site, file), 'utf8'), context, {filename: file});
}
const {glossaryGroups, shortcutApps} = vm.runInContext('({glossaryGroups, shortcutApps})', context);
const localOrigin = 'https://rough-pass.invalid';
const appIds = new Set();
const glossaryTerms = new Map();
const inputTypes = new Set(['keyboard', 'touch', 'menu', 'pointer']);
const bindingPlatforms = new Set(['mac', 'windows', 'desktop']);
const operatingSystems = new Set(['mac', 'windows', 'linux', 'ipad']);
let controlCount = 0;

function checkLink(value) {
  assert.ok(value, 'Missing source or lesson');
  const {origin, protocol, pathname, hash} = new URL(value, localOrigin);
  assert.equal(protocol, 'https:');
  if (origin !== localOrigin) return;
  const markup = readFileSync(join(site, pathname), 'utf8');
  if (hash) assert.ok(markup.includes('id="' + hash.slice(1) + '"'), value);
}

for (const {title, terms} of glossaryGroups) {
  assert.ok(title && terms.length);
  for (const [term, definition, lesson, , example] of terms) {
    assert.ok(term && definition && !glossaryTerms.has(term), term);
    glossaryTerms.set(term, example);
    checkLink(lesson);
  }
}

let bubbleCount = 0;
for (const file of readdirSync(site).filter(name => name.endsWith('.html'))) {
  const markup = readFileSync(join(site, file), 'utf8');
  const glossaryLinks = [...markup.matchAll(/<a\b[^>]*>/gi)].filter(([tag]) => (
    tag.match(/\bclass=(['"])(.*?)\1/i)?.[2].split(/\s+/).includes('glossary-term')
  ));
  if (!glossaryLinks.length) continue;
  const dataScript = markup.indexOf('src="glossary-data.js"');
  const previewScript = markup.indexOf('src="glossary-preview.js"');
  assert.ok(dataScript >= 0 && previewScript > dataScript, `${file} needs both glossary scripts in order`);
  for (const [tag] of glossaryLinks) {
    const href = tag.match(/\bhref=(['"])(.*?)\1/i)?.[2];
    assert.ok(href, `${file} glossary link has no destination`);
    const url = new URL(href, localOrigin);
    const term = url.searchParams.get('q');
    assert.equal(url.origin, localOrigin, `${file} · ${href}`);
    assert.equal(url.pathname, '/studio-reference.html', `${file} · ${href}`);
    assert.ok(glossaryTerms.has(term), `${file} · Unknown glossary term: ${term}`);
    assert.ok(glossaryTerms.get(term), `${file} · Missing worked example for ${term}`);
    bubbleCount++;
  }
}
for (const app of shortcutApps) {
  assert.ok(app.name && app.locate && !appIds.has(app.id), app.id);
  appIds.add(app.id);
  checkLink(app.updates);
  assert.ok(app.releases.length && app.sets.length, app.id);
  assert.ok(!app.platforms || app.platforms.every(platform => operatingSystems.has(platform)), app.id);
  const ids = new Set();
  for (const release of app.releases) {
    assert.ok(release.id && release.label && !ids.has(release.id), app.id);
    ids.add(release.id);
    assert.ok(!release.platforms || release.platforms.every(platform => operatingSystems.has(platform)), release.id);
    if (release.family) assert.ok(app.releases.some(item => item.id === release.family), release.id);
    checkLink(release.guide);
  }
  for (const set of app.sets) {
    assert.ok(set.controls.length && set.versions.length && set.versions.every(id => ids.has(id)), app.id);
    for (const [action, type, binding, location, , source] of set.controls) {
      assert.ok(action && inputTypes.has(type) && binding && location, app.id);
      if (typeof binding !== 'string') {
        assert.equal(type, 'keyboard');
        const bindings = Object.entries(binding);
        assert.ok(bindings.length && bindings.every(([platform, keys]) => bindingPlatforms.has(platform) && typeof keys === 'string' && keys), action);
      }
      if (source) {
        for (const release of app.releases.filter(item => set.versions.includes(item.id))) {
          checkLink(release.sources?.[source] || app.sources?.[source]);
        }
      }
      controlCount++;
    }
  }
}

console.log(`${glossaryTerms.size} glossary terms, ${appIds.size} apps, and ${controlCount} control entries validated.`);
console.log(`${bubbleCount} inline glossary bubbles validated against their entries.`);

if (process.argv.includes('--releases')) {
  async function get(url) {
    const result = await fetch(url, {signal: AbortSignal.timeout(6000)});
    if (!result.ok) throw new Error('HTTP ' + result.status);
    return result;
  }

  async function blenderVersion() {
    const index = await (await get('https://download.blender.org/release/')).text();
    const folders = [...new Set([...index.matchAll(/href="Blender(\d+\.\d+)\//g)].map(match => match[1]))]
      .sort((a, b) => b.localeCompare(a, 'en', {numeric: true}));
    for (const version of folders.slice(0, 3)) {
      const folder = await (await get('https://download.blender.org/release/Blender' + version + '/')).text();
      if (/href="blender-\d+\.\d+\.\d+-linux-x64\.tar\.xz"/.test(folder)) return version;
    }
    throw new Error('No stable archive found in recent release folders');
  }

  const releaseFeeds = {
    blender: blenderVersion,
    godot: async () => {
      const {tag_name: tag} = await (await get('https://api.github.com/repos/godotengine/godot/releases/latest')).json();
      return tag?.match(/^(\d+\.\d+)(?:\.\d+)?-stable$/)?.[1];
    },
    three: async () => {
      const {tag_name: tag} = await (await get('https://api.github.com/repos/mrdoob/three.js/releases/latest')).json();
      return tag?.match(/^r\d+$/)?.[0];
    },
  };

  const reports = await Promise.all(shortcutApps.map(async app => {
    const check = releaseFeeds[app.id];
    if (!check) return `${app.name} · publisher check · ${app.updates}`;
    try {
      const tag = await check();
      if (!tag) throw new Error('Unrecognized release format');
      const reviewed = app.sets.some(set => set.versions.includes(tag));
      return `${app.name} · ${tag} · ${reviewed ? 'listed in the reference' : 'review before adding'}`;
    } catch (error) {
      return `${app.name} · release check unavailable (${error.message}) · ${app.updates}`;
    }
  }));
  console.log(reports.join('\n'));
}
