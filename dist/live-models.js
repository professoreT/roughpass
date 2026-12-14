import {
  AmbientLight, Box3, BoxGeometry, BufferGeometry, CylinderGeometry, DataTexture, DirectionalLight, DoubleSide,
  Group, LineBasicMaterial, LineSegments, MathUtils, Mesh, MeshBasicMaterial, MeshStandardMaterial,
  OrthographicCamera, PCFSoftShadowMap, PerspectiveCamera, PlaneGeometry, Raycaster, Scene, ShadowMaterial, SphereGeometry, SRGBColorSpace,
  TorusGeometry, Vector2, Vector3,
  WebGLRenderer,
} from 'three';
import { OrbitControls } from './assets/three/examples/jsm/controls/OrbitControls.js';
import { attachViewportInput } from './viewport-input.js';

const ink = '#182338';
const background = '#edf3f8';

function mesh(geometry, color, parent) {
  const object = new Mesh(geometry, new MeshStandardMaterial({color, roughness: .75}));
  parent.add(object);
  return object;
}

function cuff(root) {
  const positions = [];
  const triangles = [];
  const edges = [];
  const rings = [[-1.85, .75], [-1.02, .75], [-.24, .59], [.65, .59], [1.52, .73]];
  for (const [x, radius] of rings) {
    for (let side = 0; side < 8; side++) {
      const angle = side * Math.PI / 4;
      positions.push(new Vector3(x, Math.cos(angle) * radius, Math.sin(angle) * radius));
    }
  }
  for (let ring = 0; ring < rings.length; ring++) {
    for (let side = 0; side < 8; side++) {
      const a = ring * 8 + side;
      const b = ring * 8 + (side + 1) % 8;
      edges.push(positions[a], positions[b]);
      if (ring === rings.length - 1) continue;
      const c = a + 8;
      const d = b + 8;
      edges.push(positions[a], positions[c]);
      triangles.push(a, b, c, b, d, c);
    }
  }
  const geometry = new BufferGeometry().setFromPoints(positions);
  geometry.setIndex(triangles);
  const surface = geometry.toNonIndexed();
  geometry.dispose();
  surface.computeVertexNormals();
  mesh(surface, '#86c9ba', root).material.side = DoubleSide;
  const topology = new LineSegments(new BufferGeometry().setFromPoints(edges), new LineBasicMaterial({color: '#245559'}));
  root.add(topology);
  return {
    framing: [2.05, 1.3],
    shot: [4, 2.2, 6],
    update({showEdges}) { topology.visible = showEdges; },
  };
}

function blockout(root, parts) {
  const silhouetteMaterial = new MeshBasicMaterial({color: ink});
  function build(group, pieces) {
    return pieces.map(({bounds, color}) => {
      const [left, right, bottom, top, back, front] = bounds;
      const object = mesh(new BoxGeometry(right - left, top - bottom, front - back), color, group);
      object.position.set((left + right) / 2, (bottom + top) / 2, (back + front) / 2);
      return {object, material: object.material};
    });
  }
  const tucked = new Group();
  const extended = new Group();
  root.add(tucked, extended);
  const pieces = [...build(root, parts.body), ...build(tucked, parts.tucked), ...build(extended, parts.extended)];
  return {
    target: [0, 1.2, 0],
    framing: [1.52, 1.4],
    shot: [0, 0, 6],
    update({extendedArm, silhouette}) {
      tucked.visible = !extendedArm;
      extended.visible = extendedArm;
      for (const {object, material} of pieces) object.material = silhouette ? silhouetteMaterial : material;
    },
    materials: [silhouetteMaterial, ...pieces.map(piece => piece.material)],
  };
}

function uv(root) {
  const cylinder = new CylinderGeometry(.78, .78, 3 * Math.PI * .78 / 4, 64);
  const size = 16;
  const pixels = new Uint8Array(size * size * 4);
  for (let row = 0; row < size; row++) {
    for (let col = 0; col < size; col++) {
      const color = (row + col) % 2 ? [212, 237, 233] : [34, 83, 79];
      pixels.set([...color, 255], (row * size + col) * 4);
    }
  }
  const checker = new DataTexture(pixels, size, size);
  checker.colorSpace = SRGBColorSpace;
  checker.needsUpdate = true;
  const wall = new MeshBasicMaterial({map: checker});
  const cap = new MeshStandardMaterial({color: '#c0d2e0', roughness: .4, metalness: .2});
  const object = new Mesh(cylinder, [wall, cap, cap]);
  root.add(object);
  return {
    framing: [1.25, 1.3],
    shot: [2.3, 1.5, 7],
    update({columns}) {
      checker.offset.set((size - columns) / (2 * size), 6 / size);
      checker.repeat.set(columns / size, 3 / size);
    },
    dispose() { checker.dispose(); },
  };
}

function door(root) {
  const floor = mesh(new BoxGeometry(4.6, .08, 3.6), '#c9d7e3', root);
  floor.position.y = -.04;
  for (const [x, w, h, y] of [[-.72, .14, 2.3, 1.15], [.72, .14, 2.3, 1.15], [0, 1.58, .14, 2.37]]) {
    const post = mesh(new BoxGeometry(w, h, .22), '#e8eef3', root);
    post.position.set(x, y, 0);
  }
  // The door turns on a hinge at its left edge.
  const hinge = new Group();
  hinge.position.set(-.65, 0, 0);
  root.add(hinge);
  const panel = mesh(new BoxGeometry(1.3, 2.3, .1), '#0b6b62', hinge);
  panel.position.set(.65, 1.15, 0);
  const knob = mesh(new SphereGeometry(.07, 16, 12), '#d9f77a', hinge);
  knob.position.set(1.12, 1.1, .1);
  const keyhole = mesh(new CylinderGeometry(.035, .035, .02, 16), ink, hinge);
  keyhole.rotation.x = Math.PI / 2;
  keyhole.position.set(1.12, .95, .06);
  const clickable = [];
  const keys = [
    {id: 'round', x: -1.1, color: '#e7bf76', bow: new CylinderGeometry(.2, .2, .07, 24)},
    {id: 'square', x: 0, color: '#d1b4ee', bow: new BoxGeometry(.36, .07, .36)},
    {id: 'triangle', x: 1.1, color: '#a9cfdc', bow: new CylinderGeometry(.24, .24, .07, 3)},
  ];
  const keyGroups = new Map();
  for (const {id, x, color, bow} of keys) {
    const group = new Group();
    group.position.set(x, .05, 1.25);
    root.add(group);
    const head = mesh(bow, color, group);
    const shaft = mesh(new BoxGeometry(.07, .05, .5), color, group);
    shaft.position.z = .42;
    const tooth = mesh(new BoxGeometry(.13, .05, .07), color, group);
    tooth.position.set(.07, 0, .58);
    for (const part of [head, shaft, tooth]) {
      part.userData.marker = id;
      clickable.push(part);
    }
    keyGroups.set(id, group);
  }
  const outline = mesh(new TorusGeometry(.42, .023, 8, 32), '#18334c', root);
  outline.rotation.x = Math.PI / 2;
  return {
    target: [0, .9, .5],
    framing: [2.3, 1.6],
    shot: [2.4, 2.8, 6.4],
    clickable,
    update({selection, open}) {
      hinge.rotation.y = open ? -1.7 : 0;
      outline.visible = Boolean(selection);
      if (selection) {
        outline.position.copy(keyGroups.get(selection).position);
        outline.position.z += .2;
        outline.position.y = .02;
      }
    },
  };
}

function lighting(root, parts) {
  for (const {bounds} of [...parts.body, ...parts.extended]) {
    const [left, right, bottom, top, back, front] = bounds;
    const part = mesh(new BoxGeometry(right - left, top - bottom, front - back), '#318c83', root);
    part.position.set((left + right) / 2, (bottom + top) / 2, (back + front) / 2);
    part.castShadow = true;
    part.receiveShadow = true;
  }
  const floor = mesh(new BoxGeometry(8, .08, 7), '#c9d7e3', root);
  floor.position.y = -.05;
  floor.receiveShadow = true;
  const key = new DirectionalLight('#ffffff', 3);
  key.castShadow = true;
  key.target.position.y = 1.1;
  key.shadow.normalBias = .025;
  key.shadow.camera.left = key.shadow.camera.bottom = -3;
  key.shadow.camera.right = key.shadow.camera.top = 3;
  key.shadow.mapSize.set(512, 512);
  root.add(key, key.target);
  return {
    target: [0, 1.15, 0], framing: [1.55, 1.48], shot: [2.45, .8, 5.8], fill: .5, fixedCamera: true, shadows: true,
    update({angle}) {
      const radians = MathUtils.degToRad(angle);
      key.position.set(Math.sin(radians) * 4, 3.1, Math.cos(radians) * 4);
    },
    dispose() { key.shadow.dispose(); },
  };
}

function materialStudy(root) {
  const palette = {teal: '#39b2a2', clay: '#cf7b5d', slate: '#798fb7'};
  const sample = mesh(new SphereGeometry(.9, 40, 24), palette.teal, root);
  const base = mesh(new CylinderGeometry(1.08, 1.15, .15, 40), '#b6c9db', root);
  base.position.y = -.98;
  const material = sample.material;
  const inactive = new MeshBasicMaterial({color: '#35445a'});
  const size = 48;
  const pixels = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = x * Math.PI * 2 / size;
      const v = y * Math.PI * 2 / size;
      const roughness = .55 + .31 * Math.sin(3 * u + 1.6 * Math.sin(2 * v)) * Math.cos(2 * v);
      pixels.set([255, Math.round(roughness * 255), 255, 255], (y * size + x) * 4);
    }
  }
  const variation = new DataTexture(pixels, size, size);
  variation.needsUpdate = true;
  return {
    framing: [1.18, 1.22], shot: [0, 1.15, 6], fill: .7, fixedCamera: true,
    materials: [material, inactive],
    update({color, roughness, connected, noise}) {
      sample.material = connected ? material : inactive;
      material.color.set(palette[color]);
      material.roughness = noise ? 1 : roughness;
      if (Boolean(material.roughnessMap) !== noise) {
        material.roughnessMap = noise ? variation : null;
        material.needsUpdate = true;
      }
    },
    dispose() { variation.dispose(); },
  };
}

function projection(root) {
  const wall = new Group();
  const tablet = new Group();
  wall.position.set(0, 1.1, -.8);
  tablet.position.set(-1.55, -.65, 1.18);
  root.add(wall, tablet);
  function display(group, width, height, dark) {
    function box(w, h, color, x, y, z) {
      const item = new Mesh(new BoxGeometry(w, h, .035), new MeshBasicMaterial({color}));
      item.position.set(x, y, z);
      group.add(item);
      return item;
    }
    box(width + .15, height + .15, '#34475a', 0, 0, -.03);
    box(width, height, dark ? '#233452' : '#cde1eb', 0, 0, 0);
    const label = box(width * .26, height * .08, dark ? '#f4f6fa' : '#214653', 0, -.17 * height, .04);
    const square = box(height * .44, height * .44, '#d9f77a', 0, height * .12, .038);
    const stripes = [-1, 0, 1].map(i => box(height * .25, height * .035, ink, 0, height * (.12 + i * .095), .06));
    return {label, marker: [square, ...stripes]};
  }
  const displays = [display(wall, 4.15, 2.15, true), display(tablet, 1.2, .75, false)];
  const floor = mesh(new BoxGeometry(7, .12, 6), '#afc5d3', root);
  floor.position.y = -1.1;
  const stand = mesh(new BoxGeometry(.26, .43, .32), '#455d72', root);
  stand.position.set(-1.55, -.91, 1.1);
  return {
    target: [0, .35, 0], framing: [2.45, 1.85], shot: [2, 1.3, 7], fixedCamera: true, floor: true,
    cameraPose({mode}) {
      if (mode === 'near') return {target: [-1.55, -.58, 1.15], offset: [.42, .56, 6], zoom: 2.35};
      return {target: [.05, .3, 0], offset: [2.2, .95, 7], zoom: 1};
    },
    update({visible, design}) {
      for (const {label, marker} of displays) {
        label.visible = visible;
        for (const part of marker) part.visible = visible && design === 'marker';
      }
    },
  };
}

function parallax(root) {
  const shapes = [
    mesh(new BoxGeometry(.34, 2.15, .37), '#225850', root),
    mesh(new SphereGeometry(.42, 24, 16), '#ad49a4', root),
    mesh(new CylinderGeometry(0, 1.25, 2.4, 3), '#8091b1', root),
  ];
  shapes[0].position.set(-1.35, -.2, 2);
  shapes[1].position.set(.13, -.2, .2);
  shapes[2].position.set(1.55, -.25, -3.7);
  const ground = mesh(new BoxGeometry(15, .12, 17), '#bbcfda', root);
  ground.position.y = -1.34;
  return {
    shot: [0, .22, 9], perspective: true, fixedCamera: true, floor: true,
    cameraPose({offset}) { return {target: [offset, .05, 0], offset: [0, .22, 9], zoom: 1}; },
  };
}

const studies = {cuff, blockout, uv, door, lighting, material: materialStudy, projection, parallax};

export function createLiveStudy(kind, parts) {
  const root = new Group();
  return {root, ...studies[kind](root, parts)};
}

const minZoom = .6;
const maxZoom = 3.5;

// Soft contact shadow under a floating model: the key light casts onto an invisible catcher plane.
function addGroundShadow(scene, root, light) {
  root.updateMatrixWorld(true);
  const box = new Box3().setFromObject(root);
  const size = box.getSize(new Vector3());
  const center = box.getCenter(new Vector3());
  const reach = Math.max(size.x, size.y, size.z) * 1.4;
  light.target.position.copy(center);
  light.position.copy(center).add(new Vector3(4, 7, 5).normalize().multiplyScalar(reach * 3));
  light.castShadow = true;
  light.shadow.mapSize.set(1024, 1024);
  light.shadow.radius = 5;
  light.shadow.normalBias = .02;
  Object.assign(light.shadow.camera, {left: -reach, right: reach, top: reach, bottom: -reach, near: .1, far: reach * 8});
  light.shadow.camera.updateProjectionMatrix();
  root.traverse(object => { if (object.isMesh) object.castShadow = true; });
  const catcher = new Mesh(new PlaneGeometry(reach * 4, reach * 4), new ShadowMaterial({opacity: .16}));
  catcher.rotation.x = -Math.PI / 2;
  catcher.position.set(center.x, box.min.y - .005, center.z);
  catcher.receiveShadow = true;
  scene.add(catcher);
}

export function createLiveViewer(host, {kind, parts, onPick, onLost}) {
  const renderer = new WebGLRenderer({antialias: true, powerPreference: 'low-power'});
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setClearColor(background);
  const canvas = renderer.domElement;
  host.append(canvas);
  const study = createLiveStudy(kind, parts);
  const scene = new Scene();
  scene.add(study.root, new AmbientLight('#ffffff', study.fill ?? 1.55));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFSoftShadowMap;
  let keyLight;
  if (!study.shadows) {
    keyLight = new DirectionalLight('#ffffff', 2.2);
    keyLight.position.set(4, 7, 5);
    scene.add(keyLight, keyLight.target);
    if (!study.floor) addGroundShadow(scene, study.root, keyLight);
  }

  const camera = study.perspective ? new PerspectiveCamera(37, 1, .1, 40) : new OrthographicCamera(-2, 2, 1.5, -1.5, .1, 40);
  const controls = new OrbitControls(camera, canvas);
  controls.target.set(...(study.target || [0, 0, 0]));
  controls.enableZoom = !study.fixedCamera;
  controls.zoomSpeed = .6;
  controls.minZoom = minZoom;
  controls.maxZoom = maxZoom;
  controls.enablePan = false;
  controls.enabled = false;
  controls.minPolarAngle = 0;
  controls.maxPolarAngle = Math.PI - .18;
  canvas.style.touchAction = 'pan-y pinch-zoom';
  const input = study.fixedCamera ? null : attachViewportInput(host, canvas, controls, 'Live 3D model',
    'Direct 3D controls on. Drag or use the arrow keys to orbit. Scroll, pinch, or use plus and minus to zoom. Press 1, 3, or 7 for Front, Side, or Top, and 0 to reset. Press Escape or use Exit 3D controls to leave.');

  function render() { renderer.render(scene, camera); }

  function reset() {
    camera.position.copy(controls.target).add(new Vector3(...study.shot));
    camera.zoom = 1;
    camera.updateProjectionMatrix();
    controls.update();
    render();
  }

  function zoomBy(factor) {
    camera.zoom = MathUtils.clamp(camera.zoom * factor, minZoom, maxZoom);
    camera.updateProjectionMatrix();
    render();
  }

  // Blender's number-pad views: 1 front, 3 side (right), 7 top.
  function snap(direction) {
    const distance = camera.position.distanceTo(controls.target);
    const offsets = {front: [0, 0, 1], side: [1, 0, 0], top: [0, 1, .0001]};
    camera.position.copy(controls.target).add(new Vector3(...offsets[direction]).normalize().multiplyScalar(distance));
    controls.update();
  }

  function orbit(azimuth, polar) {
    const offset = camera.position.clone().sub(controls.target);
    const spherical = {r: offset.length(), phi: Math.acos(MathUtils.clamp(offset.y / offset.length(), -1, 1)), theta: Math.atan2(offset.x, offset.z)};
    spherical.theta += azimuth;
    spherical.phi = MathUtils.clamp(spherical.phi + polar, .0001, controls.maxPolarAngle);
    offset.setFromSphericalCoords(spherical.r, spherical.phi, spherical.theta);
    camera.position.copy(controls.target).add(offset);
    controls.update();
  }

  const keyActions = {
    ArrowLeft: () => orbit(-Math.PI / 12, 0), ArrowRight: () => orbit(Math.PI / 12, 0),
    ArrowUp: () => orbit(0, -Math.PI / 12), ArrowDown: () => orbit(0, Math.PI / 12),
    '+': () => zoomBy(1.2), '=': () => zoomBy(1.2), '-': () => zoomBy(1 / 1.2), '_': () => zoomBy(1 / 1.2),
    1: () => snap('front'), 3: () => snap('side'), 7: () => snap('top'), 0: () => reset(), Home: () => reset(),
  };
  function onKey(event) {
    if (!input?.active || event.altKey || event.ctrlKey || event.metaKey) return;
    const action = keyActions[event.key];
    if (!action) return;
    event.preventDefault();
    action();
  }
  if (input) host.addEventListener('keydown', onKey);

  function resize() {
    const {clientWidth: width, clientHeight: height} = host;
    if (!width || !height) return;
    const aspect = width / height;
    if (study.perspective) {
      camera.aspect = aspect;
      camera.fov = MathUtils.radToDeg(2 * Math.atan(Math.tan(MathUtils.degToRad(18.5)) * Math.max(1, 1.45 / aspect)));
    } else {
      const [halfWidth, halfHeight] = study.framing;
      camera.top = Math.max(halfHeight, halfWidth / aspect);
      camera.bottom = -camera.top;
      camera.right = camera.top * aspect;
      camera.left = -camera.right;
    }
    camera.updateProjectionMatrix();
    renderer.setSize(width, height, false);
    render();
  }

  reset();
  controls.addEventListener('change', render);
  const observer = new ResizeObserver(resize);
  observer.observe(host);
  resize();

  if (study.clickable) {
    const raycaster = new Raycaster();
    let start;
    canvas.addEventListener('pointerdown', event => {
      start = input.active && event.isPrimary && event.button === 0 ? [event.clientX, event.clientY] : null;
    });
    canvas.addEventListener('pointermove', event => {
      if (start && Math.hypot(event.clientX - start[0], event.clientY - start[1]) > 7) start = null;
    });
    canvas.addEventListener('pointercancel', () => { start = null; });
    canvas.addEventListener('pointerup', event => {
      if (!input.active || !start || Math.hypot(event.clientX - start[0], event.clientY - start[1]) > 7) return;
      start = null;
      const rect = canvas.getBoundingClientRect();
      const pointer = new Vector2(2 * (event.clientX - rect.left) / rect.width - 1, 1 - 2 * (event.clientY - rect.top) / rect.height);
      raycaster.setFromCamera(pointer, camera);
      const hit = raycaster.intersectObjects(study.clickable, false)[0];
      if (hit) onPick(hit.object.userData.marker);
    });
  }

  let disposed = false;
  function lost() { onLost(); }
  canvas.addEventListener('webglcontextlost', lost, {once: true});
  return {
    update(state) {
      study.update?.(state);
      if (study.cameraPose) {
        const {target, offset, zoom} = study.cameraPose(state);
        controls.target.set(...target);
        camera.position.copy(controls.target).add(new Vector3(...offset));
        camera.zoom = zoom;
        camera.updateProjectionMatrix();
        controls.update();
      }
      render();
    },
    view(direction) {
      if (direction === 'reset') {
        reset();
        return;
      }
      if (direction === 'zoom-in' || direction === 'zoom-out') {
        zoomBy(direction === 'zoom-in' ? 1.2 : 1 / 1.2);
        return;
      }
      if (['front', 'side', 'top'].includes(direction)) {
        snap(direction);
        return;
      }
      const offset = camera.position.clone().sub(controls.target);
      if (direction === 'above') {
        const azimuth = Math.atan2(offset.x, offset.z);
        offset.setFromSphericalCoords(offset.length(), Math.PI / 5, azimuth);
      } else {
        offset.applyAxisAngle(camera.up, (direction === 'left' ? -1 : 1) * Math.PI / 6);
      }
      camera.position.copy(controls.target).add(offset);
      controls.update();
    },
    frontAngle(value) {
      const angle = MathUtils.degToRad(value);
      camera.position.copy(controls.target).add(new Vector3(-6 * Math.sin(angle), 0, 6 * Math.cos(angle)));
      controls.update();
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      observer.disconnect();
      host.removeEventListener('keydown', onKey);
      keyLight?.shadow.dispose();
      input?.dispose();
      controls.dispose();
      canvas.removeEventListener('webglcontextlost', lost);
      const materials = new Set(study.materials);
      scene.traverse(object => {
        object.geometry?.dispose();
        if (object.material) {
          for (const material of [object.material].flat()) materials.add(material);
        }
      });
      for (const material of materials) material.dispose();
      study.dispose?.();
      renderer.dispose();
      renderer.forceContextLoss();
      canvas.remove();
    },
  };
}
