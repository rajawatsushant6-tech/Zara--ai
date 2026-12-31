import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { VRMLoaderPlugin } from '@pixiv/three-vrm';

export async function startAvatar(box, getState) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  const loader = new GLTFLoader();
  loader.register(p => new VRMLoaderPlugin(p));
  const vrm = (await loader.loadAsync('assets/zara.vrm')).userData.vrm;

  const scene = new THREE.Scene();
  const light = new THREE.DirectionalLight(0xffffff, 2);
  light.position.set(0.5, 1, 1);
  scene.add(vrm.scene, light, new THREE.AmbientLight(0x88bbff, 1));

  const bone = n => vrm.humanoid.getNormalizedBoneNode(n);
  bone('leftUpperArm').rotation.z = -1.25;
  bone('rightUpperArm').rotation.z = 1.25;
  vrm.scene.updateMatrixWorld(true);
  const y = bone('head').getWorldPosition(new THREE.Vector3()).y - 0.03;

  const camera = new THREE.PerspectiveCamera(24, 1, 0.1, 20);
  camera.position.set(0, y, 1.35);

  box.replaceChildren(renderer.domElement);
  box.classList.add('loaded');
  const resize = () => {
    renderer.setSize(box.clientWidth, box.clientHeight);
    camera.aspect = box.clientWidth / box.clientHeight;
    camera.updateProjectionMatrix();
  };
  new ResizeObserver(resize).observe(box);
  resize();

  const clock = new THREE.Clock();
  renderer.setAnimationLoop(() => {
    const dt = Math.min(clock.getDelta(), 0.05), t = clock.elapsedTime, s = getState();
    const head = bone('head');
    head.rotation.z = s === 'listening' ? 0.12 : s === 'thinking' ? -0.1 : Math.sin(t * 0.7) * 0.025;
    head.rotation.x = s === 'thinking' ? -0.12 : s === 'speaking' ? Math.sin(t * 3) * 0.04 : 0;
    bone('chest').rotation.x = Math.sin(t * 1.6) * 0.015;
    const x = vrm.expressionManager;
    x.setValue('blink', t % 4 < 0.14 ? 1 : 0);
    // Lip sync andaaze se: browser TTS ka audio data nahi deta
    x.setValue('aa', s === 'speaking' ? Math.abs(Math.sin(t * 11) * Math.sin(t * 4.3)) * 0.8 : 0);
    x.setValue('happy', s === 'listening' ? 0.3 : 0);
    vrm.update(dt);
    renderer.render(scene, camera);
  });
}
