import { AmbientLight, DirectionalLight, MathUtils, OrthographicCamera, Scene, Vector3, WebGLRenderer } from 'three';
import { OrbitControls } from './assets/three/examples/jsm/controls/OrbitControls.js';
import { GLTFLoader } from './assets/three/examples/jsm/loaders/GLTFLoader.js';
import { attachViewportInput } from './viewport-input.js';

const robotUrl = new URL('./assets/animation-3d/tool-arm.glb', import.meta.url);
const target = new Vector3(.29, 1.25, 0);

export async function createArmViewer(host, onUnavailable, onOrbit) {
  const robot = await new GLTFLoader().loadAsync(robotUrl.href);
  const pivot = robot.scene.getObjectByName('ToolArmPivot');
  if (!pivot) throw new Error('The model needs a shoulder pivot.');

  const renderer = new WebGLRenderer({antialias: true, powerPreference: 'low-power'});
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setClearColor('#eaf0f7');
  host.append(renderer.domElement);

  const scene = new Scene();
  scene.add(robot.scene, new AmbientLight('#ffffff', 1.75));
  const light = new DirectionalLight('#ffffff', 2);
  light.position.set(3, 5, 8);
  scene.add(light);

  const camera = new OrthographicCamera(-2, 2, 1.6, -1.6, .1, 30);
  camera.position.copy(target).add(new Vector3(0, 0, 6));
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.target.copy(target);
  controls.enablePan = false;
  controls.minZoom = .85;
  controls.maxZoom = 1.6;
  const input = attachViewportInput(host, renderer.domElement, controls, 'Robot arm viewport');
  controls.update();

  function render() {
    renderer.render(scene, camera);
  }

  let viewportWidth = 0;
  let viewportHeight = 0;
  function resize() {
    const {clientWidth: width, clientHeight: height} = host;
    if (!width || !height || (width === viewportWidth && height === viewportHeight)) return false;
    viewportWidth = width;
    viewportHeight = height;
    const halfWidth = 1.6 * width / height;
    camera.left = -halfWidth;
    camera.right = halfWidth;
    camera.updateProjectionMatrix();
    renderer.setSize(width, height, false);
    render();
    return true;
  }

  controls.addEventListener('change', render);
  controls.addEventListener('start', onOrbit);
  const observer = new ResizeObserver(resize);
  observer.observe(host);
  resize();

  renderer.domElement.addEventListener('webglcontextlost', () => {
    const restoreFocus = host.contains(host.ownerDocument.activeElement);
    observer.disconnect();
    input.dispose();
    controls.dispose();
    robot.scene.traverse(object => {
      object.geometry?.dispose();
      object.material?.dispose();
    });
    renderer.dispose();
    renderer.domElement.remove();
    onUnavailable(restoreFocus);
  }, {once: true});

  return {
    leaveInput: input.leave,
    setPose(degrees) {
      pivot.rotation.z = MathUtils.degToRad(degrees);
      if (!resize() && viewportWidth) render();
    },
    setView(view) {
      if (view === 'shot' || view === 'side') {
        camera.position.copy(target).add(view === 'shot' ? new Vector3(0, 0, 6) : new Vector3(6, 0, 0));
        camera.zoom = 1;
        camera.updateProjectionMatrix();
      } else if (view === 'closer' || view === 'farther') {
        const factor = view === 'closer' ? 1.2 : 1 / 1.2;
        camera.zoom = MathUtils.clamp(camera.zoom * factor, controls.minZoom, controls.maxZoom);
        camera.updateProjectionMatrix();
      } else {
        const offset = camera.position.clone().sub(target);
        offset.applyAxisAngle(camera.up, (view === 'left' ? -1 : 1) * Math.PI / 6);
        camera.position.copy(target).add(offset);
      }
      controls.update();
      render();
    },
  };
}
