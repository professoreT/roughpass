// =====================================================================
//  MOTION KIT for GDevelop · DMA 2 · v1
//  Paste this WHOLE file into ONE "JavaScript code" event at the very
//  TOP of your scene's events sheet (no condition). It sets itself up
//  once, then keeps your animations running every frame.
//
//  Then call moves from other events, for example:
//      runtimeScene.mk.next();                 // camera glides to the next panel
//      runtimeScene.mk.pop("Balloon");         // speech balloon pops in
//
//  Full list of moves and settings: MOTION-KIT.md (same folder).
//  Easing previews: https://easings.net
// =====================================================================
if (!runtimeScene.mk) {
  const SETTINGS = {
    // ---- CHANGE HERE ------------------------------------------------
    panelTime: 1.2,          // seconds for the camera to glide between panels
    panelEase: "inOutCubic", // try "inOutSine" (soft) or "outBack" (springy)
    panelPadding: 40,        // space (px) kept around a panel when framed
    popTime: 0.45,           // seconds for pop() to finish
    fadeTime: 0.6,           // seconds for fadeIn / fadeOut / goToScene
    fadeColor: 0x000000,     // 0x000000 black, 0xffffff white
    // -----------------------------------------------------------------
  };

  // Easing curves: each takes t from 0 to 1 and returns progress.
  // See what they look like at https://easings.net
  const ease = {
    linear: (t) => t,
    inQuad: (t) => t * t,
    outQuad: (t) => 1 - (1 - t) * (1 - t),
    inOutQuad: (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2),
    inOutCubic: (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
    inOutSine: (t) => -(Math.cos(Math.PI * t) - 1) / 2,
    outExpo: (t) => (t === 1 ? 1 : 1 - Math.pow(2, -10 * t)),
    outBack: (t) => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); },
    outElastic: (t) => (t === 0 || t === 1 ? t : Math.pow(2, -10 * t) * Math.sin((t * 10 - 0.75) * ((2 * Math.PI) / 3)) + 1),
    outBounce: (t) => {
      const n1 = 7.5625, d1 = 2.75;
      if (t < 1 / d1) return n1 * t * t;
      if (t < 2 / d1) return n1 * (t -= 1.5 / d1) * t + 0.75;
      if (t < 2.5 / d1) return n1 * (t -= 2.25 / d1) * t + 0.9375;
      return n1 * (t -= 2.625 / d1) * t + 0.984375;
    },
  };

  const scene = runtimeScene;
  const now = () => scene.getTimeManager().getTimeFromStart() / 1000; // seconds, pauses with the game
  // Screen size, read live: GDevelop can widen the game to fit the window.
  const W = () => scene.getGame().getGameResolutionWidth();
  const H = () => scene.getGame().getGameResolutionHeight();
  const tweens = [];   // running animations
  const loops = [];    // things that move every frame (float, parallax)
  let busyCount = 0;

  // ---- helpers ------------------------------------------------------
  const instancesOf = (name) => scene.getObjects(name) || [];
  const layerOf = (name) => scene.getLayer(name || "");
  const setBusy = (d) => {
    busyCount = Math.max(0, busyCount + d);
    scene.getVariables().get("MotionBusy").setNumber(busyCount > 0 ? 1 : 0);
  };

  // Read and write one property of an object instance or of a camera.
  const getters = {
    x: (o) => o.getX(), y: (o) => o.getY(), angle: (o) => o.getAngle(),
    opacity: (o) => (o.getOpacity ? o.getOpacity() : 255),
    scaleX: (o) => (o.getScaleX ? o.getScaleX() : 1),
    scaleY: (o) => (o.getScaleY ? o.getScaleY() : 1),
  };
  const setters = {
    x: (o, v) => o.setX(v), y: (o, v) => o.setY(v), angle: (o, v) => o.setAngle(v),
    opacity: (o, v) => o.setOpacity && o.setOpacity(Math.max(0, Math.min(255, v))),
    scaleX: (o, v) => o.setScaleX && o.setScaleX(v),
    scaleY: (o, v) => o.setScaleY && o.setScaleY(v),
  };
  const camGet = {
    x: (l) => l.getCameraX(0), y: (l) => l.getCameraY(0),
    zoom: (l) => l.getCameraZoom(0), angle: (l) => l.getCameraRotation(0),
  };
  const camSet = {
    x: (l, v) => l.setCameraX(v, 0), y: (l, v) => l.setCameraY(v, 0),
    zoom: (l, v) => l.setCameraZoom(v, 0), angle: (l, v) => l.setCameraRotation(v, 0),
  };

  // Core: animate any numbers from where they are now to "to".
  // Returns a Promise, so moves can be chained with .then() or await.
  function animate(read, write, to, seconds, easeName, delay, key) {
    if (key) stop(key); // a new move on the same thing replaces the old one
    const fn = ease[easeName] || ease.inOutCubic;
    return new Promise((resolve) => {
      const t = { key, start: now() + (delay || 0), dur: Math.max(0.001, seconds), from: null, to, read, write, fn, resolve };
      tweens.push(t);
      setBusy(+1);
    });
  }

  function stop(key) {
    for (let i = tweens.length - 1; i >= 0; i--) {
      if (tweens[i].key === key) { tweens[i].resolve(); tweens.splice(i, 1); setBusy(-1); }
    }
  }

  // tween("Hero", {x: 600, opacity: 255}, 1.5, "outQuad")
  // Works on every instance of that object. Props: x y angle opacity scale scaleX scaleY
  function tween(objectName, props, seconds = 1, easeName = "inOutCubic", delay = 0) {
    const p = Object.assign({}, props);
    if (p.scale !== undefined) { p.scaleX = p.scale; p.scaleY = p.scale; delete p.scale; }
    const jobs = [];
    instancesOf(objectName).forEach((o) => {
      const keys = Object.keys(p).filter((k) => setters[k]);
      jobs.push(animate(
        () => keys.map((k) => getters[k](o)),
        (vals) => keys.forEach((k, i) => setters[k](o, vals[i])),
        keys.map((k) => p[k]), seconds, easeName, delay, objectName + "#" + o.id + ":" + keys.join(",")));
    });
    return Promise.all(jobs);
  }

  // camera({x, y, zoom, angle}, seconds, ease, layerName)
  function camera(props, seconds = 1, easeName = "inOutCubic", layerName = "", delay = 0) {
    const l = layerOf(layerName);
    const keys = Object.keys(props).filter((k) => camSet[k]);
    return animate(() => keys.map((k) => camGet[k](l)), (v) => keys.forEach((k, i) => camSet[k](l, v[i])),
      keys.map((k) => props[k]), seconds, easeName, delay, "camera:" + layerName);
  }

  // Frame an object (a panel) so it fills the screen, with padding around it.
  function showPanel(objectName, seconds = SETTINGS.panelTime, easeName = SETTINGS.panelEase, layerName = "") {
    const o = instancesOf(objectName)[0];
    if (!o) { console.warn("Motion kit: no object named " + objectName); return Promise.resolve(); }
    const box = o.getAABB();
    const w = box.max[0] - box.min[0], h = box.max[1] - box.min[1];
    const pad = SETTINGS.panelPadding * 2;
    const zoom = Math.min(W() / (w + pad), H() / (h + pad));
    return camera({ x: (box.min[0] + box.max[0]) / 2, y: (box.min[1] + box.max[1]) / 2, zoom }, seconds, easeName, layerName);
  }

  // A reading order for your page. next()/prev() move along it.
  let order = [], index = 0, panelMoving = false;
  function panels(names) { order = names.slice(); index = 0; return showPanel(order[0], 0.001); }
  function goTo(i, seconds) {
    if (!order.length || panelMoving) return Promise.resolve(); // guard: ignore clicks mid-move
    index = Math.max(0, Math.min(order.length - 1, i));
    scene.getVariables().get("PanelIndex").setNumber(index);
    panelMoving = true;
    return showPanel(order[index], seconds).then(() => { panelMoving = false; });
  }
  const next = (s) => goTo(index + 1, s);
  const prev = (s) => goTo(index - 1, s);

  // Speech balloon / title pop: grows from small with a springy overshoot.
  function pop(objectName, seconds = SETTINGS.popTime) {
    instancesOf(objectName).forEach((o) => { o.hide(false); setters.scaleX(o, 0.05); setters.scaleY(o, 0.05); setters.opacity(o, 0); });
    return tween(objectName, { scale: 1, opacity: 255 }, seconds, "outBack");
  }

  // Slow push in (Ken Burns): zoom and drift the camera over a long time.
  function kenBurns(zoomTo = 1.15, driftX = 30, driftY = -15, seconds = 8, layerName = "") {
    const l = layerOf(layerName);
    return camera({ zoom: zoomTo, x: l.getCameraX(0) + driftX, y: l.getCameraY(0) + driftY }, seconds, "inOutSine", layerName);
  }

  // Camera shake for impacts. strength in px, fades out over "seconds".
  function shake(strength = 14, seconds = 0.4, layerName = "") {
    const l = layerOf(layerName);
    stopLoop("shake:" + layerName);
    const start = now(), ox = l.getCameraX(0), oy = l.getCameraY(0);
    return new Promise((resolve) => {
      const job = { key: "shake:" + layerName, step: () => {
        const t = (now() - start) / seconds;
        if (t >= 1) { l.setCameraX(ox, 0); l.setCameraY(oy, 0); resolve(); return false; }
        const s = strength * (1 - t);
        l.setCameraX(ox + (Math.random() * 2 - 1) * s, 0);
        l.setCameraY(oy + (Math.random() * 2 - 1) * s, 0);
        return true;
      } };
      loops.push(job);
    });
  }

  // Gentle idle bob, forever (or until stopLoop). Great for floating balloons or breathing.
  function float(objectName, amount = 6, secondsPerCycle = 2.4) {
    instancesOf(objectName).forEach((o) => {
      const baseY = o.getY(), start = now(), phase = Math.random() * Math.PI * 2;
      loops.push({ key: "float:" + objectName, step: () => { o.setY(baseY + Math.sin(((now() - start) / secondsPerCycle) * Math.PI * 2 + phase) * amount); return true; } });
    });
  }

  // Parallax: a layer's camera follows the base layer's camera at "factor" speed.
  // 0 = never moves (far sky), 1 = moves with the page, 1.3 = foreground rushing past.
  function parallax(layerName, factor = 0.5) {
    const base = layerOf(""), l = layerOf(layerName);
    const bx = base.getCameraX(0), by = base.getCameraY(0), lx = l.getCameraX(0), ly = l.getCameraY(0);
    loops.push({ key: "parallax:" + layerName, step: () => {
      l.setCameraX(lx + (base.getCameraX(0) - bx) * factor, 0);
      l.setCameraY(ly + (base.getCameraY(0) - by) * factor, 0);
      l.setCameraZoom(1 + (base.getCameraZoom(0) - 1) * factor, 0);
      return true;
    } });
  }
  const stopLoop = (key) => { for (let i = loops.length - 1; i >= 0; i--) if (loops[i].key === key || loops[i].key.endsWith(":" + key)) loops.splice(i, 1); };

  // Full-screen fade, drawn on top of every layer.
  let veil = null, veilAlpha = 0;
  function ensureVeil() {
    if (veil) return veil;
    const container = scene.getRenderer().getPIXIContainer();
    veil = new PIXI.Graphics();
    veil.beginFill(SETTINGS.fadeColor).drawRect(-4000, -4000, 8000 + W(), 8000 + H()).endFill(); // oversized so window resizes never show an edge
    veil.alpha = veilAlpha;
    container.addChild(veil);
    return veil;
  }
  function fade(toAlpha, seconds) {
    ensureVeil();
    return animate(() => [veilAlpha], (v) => { veilAlpha = v[0]; veil.alpha = veilAlpha; }, [toAlpha], seconds, "inOutSine", 0, "veil");
  }
  const fadeIn = (s = SETTINGS.fadeTime) => { veilAlpha = 1; ensureVeil().alpha = 1; return fade(0, s); };
  const fadeOut = (s = SETTINGS.fadeTime) => fade(1, s);
  // GDevelop only accepts a scene change while events are running, so the
  // change is queued here and made by update() on the next frame.
  let pendingScene = null;
  const goToScene = (name, s = SETTINGS.fadeTime) => fadeOut(s).then(() => { pendingScene = name; });

  const wait = (seconds) => animate(() => [0], () => {}, [1], seconds, "linear", 0, null);

  // Runs every frame (called from the bottom of this event).
  function update() {
    if (pendingScene) { const n = pendingScene; pendingScene = null; gdjs.evtTools.runtimeScene.replaceScene(scene, n, false); return; }
    const t = now();
    for (let i = tweens.length - 1; i >= 0; i--) {
      const tw = tweens[i];
      if (t < tw.start) continue;
      if (tw.from === null) tw.from = tw.read();
      const p = Math.min(1, (t - tw.start) / tw.dur);
      const k = tw.fn(p);
      tw.write(tw.to.map((to, j) => tw.from[j] + (to - tw.from[j]) * k));
      if (p >= 1) { tweens.splice(i, 1); setBusy(-1); tw.resolve(); }
    }
    for (let i = loops.length - 1; i >= 0; i--) if (loops[i].step() === false) loops.splice(i, 1);
    if (veil) container_top();
  }
  function container_top() { // keep the fade on top if objects were added later
    const c = veil.parent; if (c && c.children[c.children.length - 1] !== veil) c.addChild(veil);
  }

  runtimeScene.mk = {
    SETTINGS, ease, tween, camera, showPanel, panels, next, prev, goTo, pop, kenBurns, shake,
    float, parallax, stopLoop, fadeIn, fadeOut, goToScene, wait, stop, update,
    get busy() { return busyCount > 0; }, get panelIndex() { return index; },
  };
  scene.getVariables().get("MotionBusy").setNumber(0);
}
runtimeScene.mk.update();
