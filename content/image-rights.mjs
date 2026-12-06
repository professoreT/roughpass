// Image rights and replacement status. Master copy; scripts/image-inventory.mjs reads it to write IMAGES.md.
// Rules are matched in order against the path under dist/. First match wins.
// status:
//   own      made for Rough Pass or by Professor T; fine to publish
//   credit   openly licensed; publish with the credit shown on every page that uses it
//   replace  vendor or third-party material; replace with your own capture, or get permission (audit A2)
//   check    source not recorded yet; confirm before public release

export default [
  {match: /^assets\/tool-visuals\/blender-/, status: 'credit', source: 'Blender Foundation documentation', licence: 'CC BY-SA 4.0', note: 'Add the credit on every page that reuses it, not only tool-visuals.'},
  {match: /^assets\/tool-visuals\/resolve-/, status: 'replace', source: 'Blackmagic Design', licence: 'Vendor', note: 'One is a marketing photo of a real person. Capture your own Resolve window with a neutral project.'},
  {match: /^assets\/tool-visuals\/(dreams-|unity-|unreal-|godot-)/, status: 'replace', source: 'Vendor documentation', licence: 'Vendor', note: 'Recapture from your own install.'},
  {match: /^assets\/graphics\/fill-tools\/procreate-/, status: 'replace', source: 'Savage Interactive (Procreate)', licence: 'Vendor', note: 'Uses Procreate’s own illustration. Recapture with your own art.'},
  {match: /^assets\/tool-visuals\/affinity-layers\.png$/, status: 'replace', source: 'Serif (Affinity)', licence: 'Vendor', note: 'Shows lorem ipsum. Recapture with a class file.'},
  {match: /^assets\/(tool-visuals|graphics\/fill-tools)\/affinity-.*\.svg$/, status: 'replace', source: 'Exported from Serif sources', licence: 'Vendor', note: 'Swap for the Rough Pass icon set or your own drawing.'},
  {match: /^assets\/tool-visuals\/apple-/, status: 'replace', source: 'Apple', licence: 'Vendor glyph', note: 'Use a generic screen icon instead.'},
  {match: /^assets\/tool-visuals\/2dope-|^assets\/graphics\/fill-tools\/2dope-/, status: 'check', source: '2Dope', licence: 'Not recorded', note: 'Confirm who drew these.'},
  {match: /^assets\/icons\//, status: 'own', source: 'Rough Pass icon set', licence: 'Site licence'},
  {match: /^assets\/(practice-cues|quick-read|course-previews)\//, status: 'own', source: 'Rough Pass', licence: 'Site licence'},
  {match: /^assets\/graphics\/meet-me-example/, status: 'own', source: 'Professor T classroom example', licence: 'Site licence'},
  {match: /^assets\/graphics\//, status: 'own', source: 'Rough Pass practice art', licence: 'Site licence'},
  {match: /^assets\/(lamp-|SH02_Lamp|learning-connections|devkit-|rough-pass-icon)/, status: 'own', source: 'Rough Pass', licence: 'Site licence'},
  {match: /^assets\/animation-3d\//, status: 'own', source: 'Rough Pass', licence: 'Site licence'},
  {match: /^templates\//, status: 'own', source: 'Rough Pass downloads', licence: 'Site licence'},
];
