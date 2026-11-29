import {
  BoxGeometry, BufferGeometry, Color, ConeGeometry, DirectionalLight, GridHelper, Group,
  HemisphereLight, Line, LineBasicMaterial, Mesh, MeshBasicMaterial, MeshStandardMaterial,
  PerspectiveCamera, Scene, SphereGeometry, TorusGeometry, Vector3, WebGLRenderer,
} from 'three';
import { OrbitControls } from './assets/three/examples/jsm/controls/OrbitControls.js';
import { attachViewportInput } from './viewport-input.js';

const cameraDirections = {
  perspective: new Vector3(.65, .8, 1).normalize(),
  front: new Vector3(0, 0, 1),
  side: new Vector3(1, 0, 0),
  top: new Vector3(0, 1, .0001).normalize(),
};

export function createEasingViewer(host, {travel, colors, onOrbit, onUnavailable}) {
  const renderer = new WebGLRenderer({antialias: true, powerPreference: 'low-power'});
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.setScissorTest(true);

  const scene = new Scene();
  scene.background = new Color('#ecf2f7');
  scene.add(new HemisphereLight('#fffdfa', '#b0bfd3', 2.1));
  const key = new DirectionalLight('#ffffff', 2.3);
  key.position.set(2, 5, 4);
  scene.add(key);

  const grid = new GridHelper(12, 24, '#a7b6c7', '#cbd7e3');
  scene.add(grid);

  const radius = travel / 2;
  function place(position, progress, circle) {
    if (circle) {
      const angle = -Math.PI / 2 + progress * 2 * Math.PI;
      position.x = radius * Math.cos(angle);
      position.z = radius * Math.sin(angle);
    } else {
      position.x = travel * (progress - .5);
      position.z = 0;
    }
  }

  function makeGuide(circle) {
    const count = circle ? 97 : 2;
    const guidePoints = Array.from({length: count}, (_, index) => {
      const point = new Vector3(0, .025, 0);
      place(point, index / (count - 1), circle);
      return point;
    });
    return new Line(new BufferGeometry().setFromPoints(guidePoints), new LineBasicMaterial({color: '#63758c'}));
  }
  const straightGuide = makeGuide(false);
  const circleGuide = makeGuide(true);
  scene.add(straightGuide, circleGuide);

  const accents = colors.map(color => ({
    body: new MeshStandardMaterial({color, roughness: .62}),
    marks: new MeshBasicMaterial({color}),
  }));
  const pieces = new Group();
  const shapes = {
    cube: new Mesh(new BoxGeometry(.84, .84, .84), accents[0].body),
    sphere: new Mesh(new SphereGeometry(.49, 28, 18), accents[0].body),
    cone: new Mesh(new ConeGeometry(.48, .99, 28), accents[0].body),
  };
  shapes.cube.position.y = .42;
  shapes.sphere.position.y = .49;
  shapes.cone.position.y = .495;
  const ring = new Mesh(new TorusGeometry(.67, .025, 8, 48), accents[0].marks);
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = .045;
  pieces.add(...Object.values(shapes), ring);
  scene.add(pieces);

  const marks = new Group();
  const markGeometry = new SphereGeometry(.065, 10, 8);
  scene.add(marks);

  const camera = new PerspectiveCamera(34, 1, .1, 100);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.target.set(0, .42, 0);
  controls.enableZoom = false;
  controls.enablePan = false;

  let motion;
  let viewportWidth = 0;
  let viewportHeight = 0;
  let stacked = false;
  let distance = 15;
  let orbiting = false;

  function draw() {
    if (!motion || !viewportWidth) return;
    const {primitive, circle, views} = motion;
    straightGuide.visible = !circle;
    circleGuide.visible = circle;
    for (const [name, model] of Object.entries(shapes)) {
      model.visible = name === primitive;
    }
    while (marks.children.length < views[0].samples.length) {
      marks.add(new Mesh(markGeometry, accents[0].marks));
    }

    for (const [index, view] of views.entries()) {
      const accent = accents[index];
      shapes[primitive].material = accent.body;
      ring.material = accent.marks;
      place(pieces.position, view.progress, circle);
      for (const [sample, mark] of marks.children.entries()) {
        mark.material = accent.marks;
        mark.position.y = .085;
        place(mark.position, view.samples[sample], circle);
      }
      const left = stacked ? 0 : index * viewportWidth;
      const bottom = stacked ? (views.length - index - 1) * viewportHeight : 0;
      renderer.setViewport(left, bottom, viewportWidth, viewportHeight);
      renderer.setScissor(left, bottom, viewportWidth, viewportHeight);
      renderer.render(scene, camera);
    }
  }

  function aim(direction) {
    camera.position.copy(controls.target).addScaledVector(direction, distance);
    return controls.update();
  }

  function resize() {
    if (!host.clientWidth || !host.clientHeight) return;
    const stackViews = window.getComputedStyle(host).getPropertyValue('--comparison-layout').trim() === 'stacked';
    const width = stackViews ? host.clientWidth : Math.floor(host.clientWidth / 2);
    const height = stackViews ? Math.floor(host.clientHeight / 2) : host.clientHeight;
    if (!width || !height || (width === viewportWidth && height === viewportHeight && stackViews === stacked)) return;
    stacked = stackViews;
    viewportWidth = width;
    viewportHeight = height;
    const direction = camera.position.clone().sub(controls.target).normalize();
    camera.aspect = width / height;
    const halfFov = camera.fov * Math.PI / 360;
    const limitingAngle = Math.min(halfFov, Math.atan(Math.tan(halfFov) * camera.aspect));
    distance = (radius + .8) / Math.sin(limitingAngle);
    camera.updateProjectionMatrix();
    renderer.setSize(stacked ? width : width * 2, stacked ? height * 2 : height, false);
    // Reframing also dispatches a change event and should not count as a gesture.
    const wasOrbiting = orbiting;
    orbiting = false;
    if (!aim(direction)) draw();
    orbiting = wasOrbiting;
  }

  controls.addEventListener('start', () => { orbiting = true; });
  controls.addEventListener('end', () => { orbiting = false; });
  controls.addEventListener('change', () => {
    draw();
    if (orbiting) onOrbit();
  });
  aim(cameraDirections.perspective);
  const observer = new ResizeObserver(resize);
  host.append(renderer.domElement);
  const input = attachViewportInput(host, renderer.domElement, controls, '3D easing comparison');
  observer.observe(host);

  renderer.domElement.addEventListener('webglcontextlost', () => {
    const restoreFocus = host.contains(host.ownerDocument.activeElement);
    observer.disconnect();
    input.dispose();
    controls.dispose();
    const geometries = new Set();
    const materials = new Set(accents.flatMap(accent => [accent.body, accent.marks]));
    scene.traverse(object => {
      if (object.geometry) geometries.add(object.geometry);
      if (object.material) materials.add(object.material);
    });
    for (const geometry of geometries) geometry.dispose();
    for (const material of materials) material.dispose();
    renderer.dispose();
    renderer.domElement.remove();
    onUnavailable(restoreFocus);
  }, {once: true});

  return {
    leaveInput: input.leave,
    setMotion(next) {
      motion = next;
      if (viewportWidth) draw();
      else resize();
    },
    setView(view) {
      aim(cameraDirections[view]);
    },
  };
}
