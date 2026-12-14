// Every download on Rough Pass, once. Lessons list keys; each class's Templates & files page
// groups them by `group`; the Canvas copy ships them as course files.
//   path     file to download (under dist/)       preview  640x360 picture for the card
//   meta     type · size · what opens it           use      [lesson link, lesson name]
//   extra    more [path, label] links, such as a text version
const APPS_2D = 'Animate, Tahoma2D, Dreams';

export default {
  // ---------- 2D Animation ----------
  'spacing-guide': {
    course: 'animation-2d', group: 'draw-over', title: 'Spacing guide',
    path: 'templates/animation-2d/spacing-guide-1920x1080.png', label: 'Download PNG', preview: 'assets/simple/spacing-guide.webp',
    meta: `PNG · 1920 × 1080 · ${APPS_2D}`, text: 'Seven marks: even spacing and a slow stop.', use: ['timing.html', 'Timing and Spacing'],
  },
  'bounce-guide': {
    course: 'animation-2d', group: 'draw-over', title: 'Bounce guide',
    path: 'templates/animation-2d/bounce-guide-1920x1080.png', label: 'Download PNG', preview: 'assets/simple/bounce-guide.webp',
    meta: `PNG · 1920 × 1080 · ${APPS_2D}`, text: 'Twelve frames of gravity spacing with a squash at contact.', use: ['timing.html#bounce', 'Bouncing ball'],
  },
  'frame-guides': {
    course: 'animation-2d', group: 'draw-over', title: 'Frame guides',
    path: 'templates/storyboard-guides-1920x1080.png', label: 'Download PNG', preview: 'assets/simple/storyboard-guides.webp',
    meta: `PNG · 1920 × 1080 · ${APPS_2D}`, text: 'Safe areas and thirds for framing a shot.', use: ['cinematography.html', 'Cinematography'],
  },
  'blank-board': {
    course: 'animation-2d', group: 'draw-over', title: 'Blank storyboard',
    path: 'templates/animatic/blank-board.png', label: 'Download PNG', preview: 'assets/simple/blank-board.webp',
    meta: 'PNG · any drawing app', text: 'Empty panels to sketch your boards on.', use: ['animatic.html', 'Storyboard to animatic'],
  },
  'timing-print': {
    course: 'animation-2d', group: 'print', title: 'Timing guides to print',
    path: 'templates/animation-2d/timing-guides-print.pdf', label: 'Download PDF', preview: 'assets/simple/spacing-guide.webp',
    meta: 'PDF · 2 pages · any printer', text: 'The spacing and bounce guides, ready to trace with a pencil.', use: ['timing.html', 'Timing and Spacing'],
  },
  'thumbnail-notes': {
    course: 'animation-2d', group: 'print', title: 'Thumbnail notes',
    path: 'templates/thumbnail-notes/thumbnail-notes.pdf', label: 'Download PDF', preview: 'assets/simple/thumbnail-notes.webp',
    extra: [['templates/thumbnail-notes/thumbnail-notes.txt', 'Text version']],
    meta: 'PDF · plus a text version', text: 'Small boxes to plan a motion or a shot.', use: ['animation-2d-course.html#animation-2d-thumbnails', 'Thumbnails'],
  },
  'storyboard-worksheet': {
    course: 'animation-2d', group: 'print', title: 'Storyboard worksheet',
    path: 'templates/animatic/storyboard-worksheet.pdf', label: 'Download PDF', preview: 'assets/simple/blank-board.webp',
    extra: [['templates/animatic/storyboard-worksheet.txt', 'Text version']],
    meta: 'PDF · plus a text version', text: 'Panels with lines for action, camera and sound.', use: ['animatic.html', 'Storyboard to animatic'],
  },
  'hit-track': {
    course: 'animation-2d', group: 'sound', title: 'Hit track',
    path: 'assets/audio/hit-track.wav', label: 'Download WAV', preview: 'assets/simple/hit-track.webp',
    extra: [['assets/audio/hit-track.mp3', 'MP3']],
    meta: 'WAV or MP3 · any app with audio', text: 'A short beat with clear hits to time actions on.', use: ['sound-ruler.html', 'Sound ruler'],
  },
  'vocal-line': {
    course: 'animation-2d', group: 'sound', title: 'Vocal line',
    path: 'assets/audio/vocal-line.wav', label: 'Download WAV', preview: 'assets/simple/vocal-line.webp',
    meta: 'WAV · any app with audio', text: 'One spoken line for mouth shapes and acting.', use: ['vocal-timing.html', 'Vocal timing'],
  },
  'vowel-map': {
    course: 'animation-2d', group: 'print', title: 'Vowel shape map',
    path: 'assets/devkit-vowel-shape-map.png', label: 'Download PNG', preview: 'assets/simple/vowel-map.webp',
    meta: 'PNG · print or keep beside you', text: 'Four mouth shapes and the lips-closed M, B, P.', use: ['vocal-timing.html', 'Vocal timing'],
  },
  'animatic-starter': {
    course: 'animation-2d', group: 'starters', title: 'Storyboard and animatic starter',
    path: 'templates/devkit-storyboard-animatic-starter.zip', label: 'Download ZIP', preview: 'assets/simple/animatic-starter.webp',
    meta: 'ZIP · panels, sound, shot list', text: 'Three panels, a sound cue and a worked shot list. Read START-HERE.txt first.', use: ['animatic.html', 'Storyboard to animatic'],
  },
  'lamp-thumbnail': {
    course: 'animation-2d', group: 'starters', title: 'Lamp thumbnail example',
    path: 'templates/thumbnail-notes/lamp-thumbnail-example.png', label: 'Download PNG', preview: 'assets/simple/lamp-thumbnail.webp',
    meta: 'PNG · example', text: 'A finished thumbnail page to compare with yours.', use: ['animation-2d-course.html#animation-2d-thumbnails', 'Thumbnails'],
  },
  'lamp-rough': {
    course: 'animation-2d', group: 'starters', title: 'Lamp rough shot',
    path: 'assets/SH02_Lamp_Rough_v02.mp4', label: 'Download MP4', preview: 'assets/simple/lamp-thumbnail.webp',
    meta: 'MP4 · 1080p · example', text: 'The same lamp idea as a rough animated shot.', use: ['animatic.html', 'Storyboard to animatic'],
  },
};
