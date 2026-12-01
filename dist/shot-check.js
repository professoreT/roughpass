// Check Your Own Shot · Toolbox page for every course.
// A student opens their own export (MP4, MOV, WebM, GIF, or a numbered PNG/JPG sequence).
// Everything stays in the browser: frames are read locally and nothing is uploaded.
// Tools: frame stepping with onion skin and silhouette view, point tracking with arc-break
// and spacing checks, an automatic count of drawings and holds, and notes to save or copy.
(() => {
  const {sharpCanvas, sound, timeline, check, keyAction, arcBreaks, spacing, spacingBars} = window.RoughPassDemo;
  const byId = id => document.getElementById(id);

  const MAX_FRAMES = 720; // 30 seconds at 24 fps
  const WORK_WIDTH = 960; // frames are kept at this width or smaller
  const SIG = [128, 72]; // small greyscale copy of each frame, used to find held drawings
  const SAMPLE = 'assets/clips/sample-bounce.mp4';
  const TRACKS = [
    {name: 'A', color: '#6537a8', points: new Map()},
    {name: 'B', color: '#00665f', points: new Map()},
    {name: 'C', color: '#b4541a', points: new Map()},
  ];

  let shot = null; // {name, width, height, fps, frames: [{img, url, sig}], runs}
  let clock = null;
  let stage = null;
  let canvas = null;
  let active = 0;
  let cursor = null;
  const show = {onion: false, silhouette: false, tracks: true};
  // Zoom: 1 shows the whole frame. Above 1, the view centres on `focus` (in shot pixels)
  // and, with Follow on, moves to where the next drawing is likely to be.
  let zoom = 1;
  let focus = [0, 0];
  const clamp = (value, low, high) => Math.max(low, Math.min(high, value));
  function viewRegion() {
    if (!shot || zoom <= 1) return null;
    const w = shot.width / zoom;
    const h = shot.height / zoom;
    return [clamp(focus[0] - w / 2, 0, shot.width - w), clamp(focus[1] - h / 2, 0, shot.height - h), w];
  }
  const history = [];

  const status = byId('load-status');
  const say = text => { status.textContent = text; };

  // ---- Reading frames -------------------------------------------------------------
  const sigCanvas = Object.assign(document.createElement('canvas'), {width: SIG[0], height: SIG[1]});
  const sigContext = sigCanvas.getContext('2d', {willReadFrequently: true});
  function signature(source) {
    sigContext.drawImage(source, 0, 0, SIG[0], SIG[1]);
    const data = sigContext.getImageData(0, 0, SIG[0], SIG[1]).data;
    const out = new Uint8Array(SIG[0] * SIG[1]);
    for (let i = 0; i < out.length; i++) out[i] = data[i * 4] * .3 + data[i * 4 + 1] * .59 + data[i * 4 + 2] * .11;
    return out;
  }
  function workCanvas(width, height) {
    const scale = Math.min(1, WORK_WIDTH / width);
    return Object.assign(document.createElement('canvas'), {width: Math.round(width * scale), height: Math.round(height * scale)});
  }
  async function capture(source, work) {
    work.getContext('2d').drawImage(source, 0, 0, work.width, work.height);
    const blob = await new Promise(resolve => work.toBlob(resolve, 'image/jpeg', .86));
    const url = URL.createObjectURL(blob);
    const img = new Image();
    img.src = url;
    await img.decode().catch(() => {});
    return {img, url, sig: signature(work)};
  }
  // Browsers pause video in a hidden tab, so a seek can stall. Don't wait forever.
  const seek = (video, time) => new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('Reading stopped. Keep this tab open and in front while your shot loads, then try again.')), 8000);
    video.addEventListener('seeked', () => { clearTimeout(timer); resolve(); }, {once: true});
    video.currentTime = time;
  });

  async function fromVideo(file, fps) {
    const url = URL.createObjectURL(file);
    const video = Object.assign(document.createElement('video'), {muted: true, playsInline: true, preload: 'auto', src: url});
    await new Promise((resolve, reject) => {
      setTimeout(() => reject(new Error('This video didn’t open. Keep this tab in front, or export an MP4 (H.264) and try again.')), 12000);
      video.addEventListener('loadeddata', resolve, {once: true});
      video.addEventListener('error', () => reject(new Error('This video format can’t be read here. Export an MP4 (H.264) and try again.')), {once: true});
    });
    const total = Math.max(1, Math.round(video.duration * fps));
    const count = Math.min(MAX_FRAMES, total);
    const work = workCanvas(video.videoWidth, video.videoHeight);
    const frames = [];
    for (let index = 0; index < count; index++) {
      await seek(video, Math.min(video.duration - .001, (index + .5) / fps));
      frames.push(await capture(video, work));
      if (index % 6 === 0) say(`Reading frames… ${index + 1} of ${count}`);
    }
    return {width: video.videoWidth, height: video.videoHeight, frames, audioUrl: url, cut: total > count};
  }

  async function fromGif(file, fps) {
    if (!('ImageDecoder' in window)) throw new Error('This browser can’t read GIF frames. Export an MP4 or a PNG sequence instead.');
    const decoder = new ImageDecoder({data: file.stream(), type: file.type});
    await decoder.tracks.ready;
    const count = decoder.tracks.selectedTrack.frameCount;
    let frames = [];
    let width = 0;
    let height = 0;
    let work = null;
    for (let index = 0; index < count && frames.length < MAX_FRAMES; index++) {
      const {image} = await decoder.decode({frameIndex: index});
      width = image.displayWidth;
      height = image.displayHeight;
      work ??= workCanvas(width, height);
      const frame = await capture(image, work);
      // A GIF frame can last longer than one film frame: repeat it for as many frames as it lasts.
      const repeat = Math.max(1, Math.round((image.duration || 1e6 / fps) / 1e6 * fps));
      image.close();
      for (let copy = 0; copy < repeat; copy++) frames.push(frame);
      say(`Reading GIF frames… ${index + 1} of ${count}`);
    }
    frames = frames.slice(0, MAX_FRAMES);
    return {width, height, frames, audioUrl: null, cut: false};
  }

  async function fromImages(files) {
    const sorted = [...files].sort((a, b) => a.name.localeCompare(b.name, undefined, {numeric: true}));
    const frames = [];
    let work = null;
    let width = 0;
    let height = 0;
    for (const [index, file] of sorted.slice(0, MAX_FRAMES).entries()) {
      const bitmap = await createImageBitmap(file);
      width = bitmap.width;
      height = bitmap.height;
      work ??= workCanvas(width, height);
      frames.push(await capture(bitmap, work));
      bitmap.close();
      if (index % 6 === 0) say(`Reading images… ${index + 1} of ${sorted.length}`);
    }
    return {width, height, frames, audioUrl: null, cut: sorted.length > MAX_FRAMES};
  }

  // Runs of identical frames are one drawing held for several frames.
  function findRuns(frames) {
    const runs = [];
    frames.forEach((frame, index) => {
      if (index === 0) return runs.push({start: 1, length: 1});
      // Count pixels that clearly changed. Compression noise changes a few pixels a little;
      // a new drawing changes many pixels a lot, even when the moving part is small.
      const before = frames[index - 1].sig;
      let changed = 0;
      for (let i = 0; i < before.length; i++) if (Math.abs(before[i] - frame.sig[i]) > 28) changed++;
      if (changed <= 3) runs[runs.length - 1].length++;
      else runs.push({start: index + 1, length: 1});
    });
    return runs;
  }

  async function load(files, name) {
    const list = [...files];
    if (!list.length) return;
    const fps = Number(byId('shot-fps').value) || 24;
    const first = list[0];
    say('Reading your shot…');
    byId('load-panel').setAttribute('aria-busy', 'true');
    try {
      let read;
      if (list.length === 1 && first.type.startsWith('video/')) read = await fromVideo(first, fps);
      else if (list.length === 1 && first.type === 'image/gif') read = await fromGif(first, fps);
      else if (list.every(file => file.type.startsWith('image/'))) read = await fromImages(list);
      else throw new Error('Open one video (MP4, MOV or WebM), one GIF, or a set of numbered PNG or JPG frames.');
      if (!read.frames.length) throw new Error('No frames were found in that file.');
      unload();
      shot = {name: name || (list.length > 1 ? `${list.length} images` : first.name), fps, ...read};
      shot.runs = findRuns(shot.frames);
      await setUp();
      say(`Loaded ${shot.name}: ${shot.frames.length} frames.${shot.cut ? ' Only the first 30 seconds are shown.' : ''}`);
    } catch (error) {
      say(error.message || 'That file couldn’t be read.');
    } finally {
      byId('load-panel').removeAttribute('aria-busy');
    }
  }

  function unload() {
    if (!shot) return;
    clock?.stop();
    new Set(shot.frames.map(frame => frame.url)).forEach(url => URL.revokeObjectURL(url));
    if (shot.audioUrl) URL.revokeObjectURL(shot.audioUrl);
    TRACKS.forEach(track => track.points.clear());
    history.length = 0;
    shot = null;
  }

  // ---- Drawing --------------------------------------------------------------------
  const silhouetteCanvas = document.createElement('canvas');
  function silhouette(img) {
    const [w, h] = [Math.min(480, img.naturalWidth), Math.round(Math.min(480, img.naturalWidth) * img.naturalHeight / img.naturalWidth)];
    silhouetteCanvas.width = w;
    silhouetteCanvas.height = h;
    const ctx = silhouetteCanvas.getContext('2d', {willReadFrequently: true});
    ctx.drawImage(img, 0, 0, w, h);
    const data = ctx.getImageData(0, 0, w, h);
    const px = data.data;
    // The background is whatever colour the four corners share.
    const corners = [0, w - 1, (h - 1) * w, h * w - 1].map(i => [px[i * 4], px[i * 4 + 1], px[i * 4 + 2]]);
    const bg = [0, 1, 2].map(c => corners.reduce((sum, rgb) => sum + rgb[c], 0) / 4);
    for (let i = 0; i < px.length; i += 4) {
      const far = Math.abs(px[i] - bg[0]) + Math.abs(px[i + 1] - bg[1]) + Math.abs(px[i + 2] - bg[2]) > 60;
      const v = far ? 20 : 255;
      px[i] = px[i + 1] = px[i + 2] = v;
    }
    ctx.putImageData(data, 0, 0);
    return silhouetteCanvas;
  }

  function trackList(track) {
    return [...track.points.entries()].sort((a, b) => a[0] - b[0]).map(([frame, [x, y]]) => ({frame, x, y}));
  }

  function draw(ctx, view) {
    if (!shot || !clock) return;
    const {width: W, height: H} = shot;
    const unit = view.w / 640;
    const frame = clock.frame;
    const img = shot.frames[frame - 1].img;
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, W, H);
    if (img.complete) ctx.drawImage(show.silhouette ? silhouette(img) : img, 0, 0, W, H);
    else img.addEventListener('load', () => stage.redraw(), {once: true});
    if (show.onion && !show.silhouette) {
      ctx.save();
      ctx.globalCompositeOperation = 'multiply';
      for (const [offset, alpha] of [[-2, .18], [-1, .32], [1, .32], [2, .18]]) {
        const other = shot.frames[frame - 1 + offset]?.img;
        if (other?.complete) {
          ctx.globalAlpha = alpha;
          ctx.drawImage(other, 0, 0, W, H);
        }
      }
      ctx.restore();
    }
    if (show.tracks) {
      TRACKS.forEach((track, index) => {
        const points = trackList(track);
        if (!points.length) return;
        ctx.strokeStyle = track.color;
        ctx.fillStyle = track.color;
        ctx.lineWidth = 1.5 * unit;
        ctx.globalAlpha = index === active ? 1 : .55;
        ctx.beginPath();
        points.forEach(({x, y}, i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
        ctx.stroke();
        for (const point of points) {
          ctx.beginPath();
          ctx.arc(point.x, point.y, (point.frame === frame ? 5 : 3) * unit, 0, Math.PI * 2);
          ctx.fill();
        }
        if (index === active) {
          for (const item of analyse(track).arcs.breaks) {
            const point = track.points.get(item.frame);
            ctx.strokeStyle = '#b4541a';
            ctx.lineWidth = 2.5 * unit;
            ctx.beginPath();
            ctx.arc(point[0], point[1], 11 * unit, 0, Math.PI * 2);
            ctx.stroke();
            ctx.font = `700 ${13 * unit}px system-ui, sans-serif`;
            ctx.textAlign = 'left';
            ctx.fillStyle = '#8a3c0e';
            ctx.fillText(`Frame ${item.frame}: ${Math.round(item.off)} px off`, point[0] + 14 * unit, point[1] - 10 * unit);
          }
        }
        ctx.globalAlpha = 1;
      });
    }
    if (cursor && document.activeElement === canvas) {
      ctx.strokeStyle = TRACKS[active].color;
      ctx.lineWidth = 2 * unit;
      ctx.beginPath();
      ctx.moveTo(cursor[0] - 12 * unit, cursor[1]);
      ctx.lineTo(cursor[0] + 12 * unit, cursor[1]);
      ctx.moveTo(cursor[0], cursor[1] - 12 * unit);
      ctx.lineTo(cursor[0], cursor[1] + 12 * unit);
      ctx.stroke();
    }
    // Mini-map: the whole frame, with a box showing where the zoomed view is.
    if (zoom > 1 && img.complete) {
      const mapW = view.w * .24;
      const mapH = mapW * H / W;
      const mapX = view.x + view.w - mapW - 10 * unit;
      const mapY = view.y + 10 * unit;
      ctx.fillStyle = '#fff';
      ctx.fillRect(mapX, mapY, mapW, mapH);
      ctx.drawImage(img, mapX, mapY, mapW, mapH);
      ctx.strokeStyle = '#141414';
      ctx.lineWidth = 1.5 * unit;
      ctx.strokeRect(mapX, mapY, mapW, mapH);
      ctx.strokeStyle = TRACKS[active].color;
      ctx.lineWidth = 2 * unit;
      ctx.strokeRect(mapX + view.x / W * mapW, mapY + view.y / H * mapH, view.w / W * mapW, view.h / H * mapH);
    }
    // Which track is active, in the corner.
    const label = `Track ${TRACKS[active].name} · frame ${frame}${zoom > 1 ? ` · ${zoom}×` : ''}`;
    ctx.font = `700 ${14 * unit}px system-ui, sans-serif`;
    const width = ctx.measureText(label).width + 20 * unit;
    ctx.fillStyle = 'rgba(255,255,255,.9)';
    ctx.strokeStyle = TRACKS[active].color;
    ctx.lineWidth = 2 * unit;
    ctx.beginPath();
    ctx.roundRect(view.x + 10 * unit, view.y + 10 * unit, width, 28 * unit, 14 * unit);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#141414';
    ctx.textAlign = 'left';
    ctx.fillText(label, view.x + 20 * unit, view.y + 29 * unit);
  }

  // ---- Measuring ------------------------------------------------------------------
  function analyse(track) {
    const points = trackList(track);
    const threshold = Math.max(4, shot.height * .012);
    const arcs = points.length >= 5 ? arcBreaks(points, {threshold}) : {breaks: [], checked: 0, contacts: [], points};
    const space = spacing(arcs.points.map(({x, y}) => [x, y]));
    return {points, arcs, space, threshold};
  }

  function timingText() {
    const {runs, frames, fps} = shot;
    const lengths = runs.slice(0, -1).map(run => run.length);
    const counts = {};
    for (const length of lengths.length ? lengths : runs.map(run => run.length)) counts[length] = (counts[length] || 0) + 1;
    const mode = Number(Object.entries(counts).sort((a, b) => b[1] - a[1])[0][0]);
    const on = {1: 'mostly on ones', 2: 'mostly on twos', 3: 'mostly on threes'}[mode] || `mostly ${mode} frames per drawing`;
    const longest = runs.reduce((best, run) => (run.length > best.length ? run : best), runs[0]);
    const hold = longest.length > 1 ? `Longest hold: ${longest.length} frames (${longest.start}–${longest.start + longest.length - 1}).` : 'No held drawings.';
    return `${frames.length} frames at ${fps} fps (${(frames.length / fps).toFixed(2)} s). ${runs.length} different drawings, ${on}. ${hold}`;
  }

  function update() {
    if (!shot) return;
    const track = TRACKS[active];
    const {points, arcs, space, threshold} = analyse(track);
    bars.update(space.gaps, -1, space.pops);
    const name = `Track ${track.name}`;
    if (points.length < 5) {
      result.set(false, `${name}: ${points.length} of at least 5 drawings tracked. Click the same spot (the centre of the ball, the nose, the wrist) on each drawing.`);
    } else {
      const parts = [];
      if (arcs.breaks.length) {
        const worst = arcs.breaks[0];
        parts.push(`Frame ${worst.frame} leaves the arc by ${Math.round(worst.off)} px. Redraw it closer to the path the drawings on either side set up.`);
      }
      if (space.hitches.length) {
        const hitch = space.hitches[0];
        const at = arcs.points[hitch.index + 1]?.frame;
        parts.push(`The spacing ${hitch.kind === 'jump' ? 'jumps' : 'stalls'} going into frame ${at} (${Math.round(hitch.to)} px after ${Math.round(hitch.from)} px).`);
      }
      const contacts = arcs.contacts.length ? ` Contacts on frame${arcs.contacts.length > 1 ? 's' : ''} ${arcs.contacts.join(', ')} split the path into separate arcs.` : '';
      if (parts.length) result.set(false, `${name}: ${parts.join(' ')}${contacts}`);
      else result.set(true, `${name}: no drawing leaves its arc by more than ${Math.round(threshold)} px, and the spacing flows (${space.profile}).${contacts}`);
    }
    byId('timing-summary').textContent = timingText();
    paintSheet();
    stage?.redraw();
  }

  // Exposure strip: one cell per frame, a mark where a new drawing starts.
  function paintSheet() {
    const sheet = byId('xsheet');
    if (sheet.children.length !== shot.frames.length) {
      const starts = new Set(shot.runs.map(run => run.start));
      sheet.replaceChildren(...shot.frames.map((_, index) => {
        const cell = document.createElement('span');
        cell.className = 'xsheet-cell' + (starts.has(index + 1) ? ' is-new' : '');
        cell.addEventListener('click', () => clock.set(index + 1));
        return cell;
      }));
    }
    [...sheet.children].forEach((cell, index) => cell.classList.toggle('is-current', index + 1 === clock.frame));
  }

  // ---- Workspace ------------------------------------------------------------------
  let bars;
  let result;
  async function setUp() {
    byId('workspace').hidden = false;
    const holder = byId('shot-stage');
    canvas = Object.assign(document.createElement('canvas'), {tabIndex: 0});
    canvas.setAttribute('role', 'application');
    canvas.setAttribute('aria-label', 'Your shot. Click the same spot on each drawing to track it. Keyboard: arrows move a cross, Enter places a point, Delete removes it.');
    holder.replaceChildren(canvas);
    const timelineHost = byId('shot-timeline');
    timelineHost.replaceChildren();
    timelineHost.className = '';
    let clip = null;
    if (shot.audioUrl) {
      const candidate = sound(shot.audioUrl);
      clip = await candidate.load().then(() => candidate).catch(() => null);
    }
    clock = null;
    zoom = Number(document.querySelector('input[name="zoom"]:checked')?.value) || 1;
    focus = [shot.width / 2, shot.height / 2];
    stage = sharpCanvas(canvas, shot.width, shot.height, draw, {view: viewRegion});
    clock = timeline(timelineHost, {frames: shot.frames.length, fps: shot.fps, start: 1, loop: true, sound: clip, onChange: () => clock && update()});
    byId('shot-spacing').replaceChildren();
    byId('shot-spacing').className = '';
    bars = spacingBars(byId('shot-spacing'), {label: 'Spacing between tracked drawings'});
    const checkHost = byId('shot-check');
    checkHost.replaceChildren();
    checkHost.className = '';
    result = check(checkHost);
    wireCanvas();
    update();
    byId('workspace').scrollIntoView({behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start'});
  }

  function place(point) {
    const track = TRACKS[active];
    const frame = clock.frame;
    history.push({track, frame, before: track.points.get(frame)});
    track.points.set(frame, point.map(Math.round));
    const step = Number(byId('track-step').value) || 0;
    if (zoom > 1 && byId('zoom-follow').checked) {
      const earlier = trackList(track).filter(item => item.frame < frame).pop();
      const velocity = earlier ? [(point[0] - earlier.x) / (frame - earlier.frame), (point[1] - earlier.y) / (frame - earlier.frame)] : [0, 0];
      // Lead the view toward the next drawing. Sideways motion is predictable, so lead it by
      // half a step; up-and-down motion reverses at contacts, so lead it only a little.
      focus = [point[0] + velocity[0] * step * .5, point[1] + velocity[1] * step * .15];
    }
    if (step && frame + step <= shot.frames.length) clock.set(frame + step);
    update();
  }

  function wireCanvas() {
    let press = null;
    canvas.addEventListener('pointerdown', event => {
      if (event.button !== 0) return;
      canvas.setPointerCapture(event.pointerId);
      press = {x: event.clientX, y: event.clientY, at: stage.toLocal(event), focus: [...focus], moved: false};
    });
    canvas.addEventListener('pointermove', event => {
      if (!press) return;
      const dx = event.clientX - press.x;
      const dy = event.clientY - press.y;
      if (!press.moved && Math.hypot(dx, dy) > 8) press.moved = true;
      if (press.moved && zoom > 1) {
        const box = canvas.getBoundingClientRect();
        const view = stage.view;
        focus = [press.focus[0] - dx / box.width * view.w, press.focus[1] - dy / box.height * view.h];
        // Keep the focus where the view can actually reach, so panning back feels immediate.
        focus = [clamp(focus[0], view.w / 2, shot.width - view.w / 2), clamp(focus[1], view.h / 2, shot.height - view.h / 2)];
        canvas.classList.add('is-panning');
        stage.redraw();
      }
    });
    const release = () => {
      if (press && !press.moved) {
        cursor = press.at;
        place(cursor);
      }
      press = null;
      canvas.classList.remove('is-panning');
    };
    canvas.addEventListener('pointerup', release);
    canvas.addEventListener('pointercancel', () => { press = null; canvas.classList.remove('is-panning'); });
    canvas.addEventListener('keydown', event => {
      const move = {ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1]}[event.key];
      const unit = Math.max(1, shot.width / 640);
      if (move) {
        event.preventDefault();
        cursor ??= TRACKS[active].points.get(clock.frame) || [shot.width / 2, shot.height / 2];
        const step = (event.shiftKey ? 10 : 1) * unit;
        cursor = [Math.max(0, Math.min(shot.width, cursor[0] + move[0] * step)), Math.max(0, Math.min(shot.height, cursor[1] + move[1] * step))];
        if (zoom > 1) focus = cursor;
        stage.redraw();
      } else if (event.key === '+' || event.key === '=' || event.key === '-') {
        event.preventDefault();
        setZoom(clamp(zoom + (event.key === '-' ? -1 : 1), 1, 4));
      } else if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        place(cursor || [shot.width / 2, shot.height / 2]);
      } else if (event.key === 'Delete' || event.key === 'Backspace') {
        event.preventDefault();
        TRACKS[active].points.delete(clock.frame);
        update();
      }
    });
    canvas.addEventListener('focus', () => stage.redraw());
    canvas.addEventListener('blur', () => stage.redraw());
  }

  // ---- Notes ----------------------------------------------------------------------
  function notesText() {
    const lines = [`Shot: ${shot.name}`, `Timing: ${timingText()}`];
    TRACKS.forEach(track => {
      if (!track.points.size) return;
      const {points, arcs, space} = analyse(track);
      const arc = points.length < 5 ? 'too few points to check'
        : arcs.breaks.length ? arcs.breaks.slice(0, 3).map(item => `frame ${item.frame} is ${Math.round(item.off)} px off its arc`).join('; ')
        : 'every drawing stays on its arc';
      const spacingNote = space.hitches.length ? `spacing ${space.hitches[0].kind === 'jump' ? 'jumps' : 'stalls'} near frame ${arcs.points[space.hitches[0].index + 1]?.frame}` : `spacing: ${space.profile}`;
      lines.push(`Track ${track.name} (${points.length} drawings): ${arc}; ${spacingNote}.`);
    });
    const question = byId('critique-question').value.trim();
    if (question) lines.push(`Question for critique: ${question}`);
    return lines.join('\n');
  }

  byId('copy-notes').addEventListener('click', async () => {
    if (!shot) return;
    const text = notesText();
    const out = byId('notes-text');
    try {
      await navigator.clipboard.writeText(text);
      byId('notes-status').textContent = 'Notes copied. Paste them into your Canvas submission comment.';
    } catch {
      out.hidden = false;
      out.value = text;
      out.focus();
      out.select();
      byId('notes-status').textContent = 'Select and copy the notes below.';
    }
  });

  byId('save-image').addEventListener('click', async () => {
    if (!shot) return;
    const scale = Math.min(1, 1280 / shot.width);
    const W = Math.round(shot.width * scale);
    const H = Math.round(shot.height * scale);
    const text = notesText().split('\n');
    const lineHeight = 22;
    const out = Object.assign(document.createElement('canvas'), {width: W, height: H + 24 + text.length * lineHeight * 2});
    const ctx = out.getContext('2d');
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, out.width, out.height);
    ctx.save();
    ctx.scale(scale, scale);
    const keep = show.tracks;
    show.tracks = true;
    draw(ctx, {x: 0, y: 0, w: shot.width, h: shot.height});
    show.tracks = keep;
    ctx.restore();
    ctx.fillStyle = '#141414';
    ctx.font = '16px system-ui, sans-serif';
    let y = H + 30;
    for (const line of text) {
      // Wrap long lines to the image width.
      let current = '';
      for (const word of line.split(' ')) {
        if (ctx.measureText(current + word).width > W - 32 && current) {
          ctx.fillText(current, 16, y);
          y += lineHeight;
          current = '';
        }
        current += word + ' ';
      }
      ctx.fillText(current, 16, y);
      y += lineHeight;
    }
    const trimmed = Object.assign(document.createElement('canvas'), {width: W, height: y + 8});
    trimmed.getContext('2d').drawImage(out, 0, 0);
    const blob = await new Promise(resolve => trimmed.toBlob(resolve, 'image/png'));
    const link = Object.assign(document.createElement('a'), {href: URL.createObjectURL(blob), download: `${shot.name.replace(/\.[^.]+$/, '')}-notes.png`});
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 4000);
    byId('notes-status').textContent = 'Notes image saved to your downloads.';
  });

  // ---- Controls -------------------------------------------------------------------
  const input = byId('shot-file');
  input.addEventListener('change', () => load(input.files));
  const drop = byId('drop-zone');
  for (const type of ['dragenter', 'dragover']) drop.addEventListener(type, event => { event.preventDefault(); drop.classList.add('is-over'); });
  for (const type of ['dragleave', 'drop']) drop.addEventListener(type, () => drop.classList.remove('is-over'));
  drop.addEventListener('drop', event => {
    event.preventDefault();
    load(event.dataTransfer.files);
  });
  byId('load-sample').addEventListener('click', async () => {
    say('Loading the sample shot…');
    try {
      const blob = await fetch(SAMPLE).then(response => response.blob());
      await load([new File([blob], 'sample-bounce.mp4', {type: 'video/mp4'})], 'Sample bounce');
    } catch {
      say('The sample couldn’t load. Try opening your own file.');
    }
  });

  for (const radio of document.querySelectorAll('input[name="track"]')) {
    radio.addEventListener('change', () => {
      active = Number(radio.value);
      cursor = null;
      update();
    });
  }
  byId('undo-point').addEventListener('click', () => {
    const last = history.pop();
    if (!last) return;
    if (last.before) last.track.points.set(last.frame, last.before);
    else last.track.points.delete(last.frame);
    clock.set(last.frame);
    update();
  });
  byId('clear-track').addEventListener('click', () => {
    TRACKS[active].points.clear();
    update();
  });
  function setZoom(level) {
    zoom = level;
    const radio = document.querySelector(`input[name="zoom"][value="${level}"]`);
    if (radio) radio.checked = true;
    if (shot && zoom > 1) {
      // Zoom in on this frame's tracked point, else the latest one before it, else the cross.
      const track = TRACKS[active];
      const last = trackList(track).filter(item => item.frame <= (clock?.frame || 1)).pop();
      focus = track.points.get(clock.frame) || (last ? [last.x, last.y] : cursor || [shot.width / 2, shot.height / 2]);
    }
    stage?.redraw();
  }
  for (const radio of document.querySelectorAll('input[name="zoom"]')) {
    radio.addEventListener('change', () => setZoom(Number(radio.value)));
  }

  for (const name of ['onion', 'silhouette', 'tracks']) {
    byId(`view-${name}`).addEventListener('change', event => {
      show[name] = event.target.checked;
      stage?.redraw();
    });
  }
  byId('load-another').addEventListener('click', () => {
    unload();
    byId('workspace').hidden = true;
    input.value = '';
    say('');
    byId('load-panel').scrollIntoView({block: 'start'});
    input.focus();
  });
  keyAction(byId('workspace'), {step: delta => clock?.step(delta), toggle: () => clock?.toggle()});
})();
