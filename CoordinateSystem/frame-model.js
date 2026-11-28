const container = document.getElementById('model3d');
const status = document.getElementById('model-status');
const modelType = document.getElementById('model-type');
const orbit = document.getElementById('model-orbit');
const elevation = document.getElementById('model-elevation');
const distance = document.getElementById('model-distance');

async function initialize() {
  try {
    const { createAircraftModels, setOrbitCamera } = await import('../FlightControls/aircraft-models.js');
    const THREE = await import('../vendor/three/three.module.min.js');
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    container.appendChild(renderer.domElement);
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 100);
    scene.add(new THREE.HemisphereLight(0xffffff, 0x829e8c, 2));
    const light = new THREE.DirectionalLight(0xffffff, 2);
    light.position.set(4, 8, 5);
    scene.add(light);
    scene.add(new THREE.GridHelper(16, 16, 0x95b6a5, 0xc3d8cd));

    const body = new THREE.Group();
    body.position.y = 2.2;
    body.rotation.order = 'YZX';
    scene.add(body);
    const { plane, copter } = createAircraftModels(THREE);
    body.add(plane, copter);
    const origin = new THREE.Vector3(0, 0, 0);
    body.add(new THREE.ArrowHelper(new THREE.Vector3(1, 0, 0), origin, 2.6, 0xd43d3d, 0.25, 0.15));
    body.add(new THREE.ArrowHelper(new THREE.Vector3(0, 0, 1), origin, 2.6, 0x239659, 0.25, 0.15));
    body.add(new THREE.ArrowHelper(new THREE.Vector3(0, -1, 0), origin, 1.6, 0x356fcf, 0.25, 0.15));

    function render() {
      body.visible = document.getElementById('showDrone').checked;
      plane.visible = modelType.value === 'plane';
      copter.visible = modelType.value === 'copter';
      body.rotation.x = THREE.MathUtils.degToRad(Number(document.getElementById('droneRoll').value));
      body.rotation.y = -THREE.MathUtils.degToRad(Number(document.getElementById('droneYaw').value));
      body.rotation.z = THREE.MathUtils.degToRad(Number(document.getElementById('dronePitch').value));
      setOrbitCamera(camera, Number(orbit.value), Number(elevation.value), Number(distance.value));
      renderer.render(scene, camera);
    }

    function resize() {
      const width = container.clientWidth;
      const height = container.clientHeight;
      if (!width || !height) return;
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      renderer.setSize(width, height, false);
      render();
    }
    document.addEventListener('frame-state-change', render);
    [modelType, orbit, elevation, distance].forEach(input => input.addEventListener('input', render));
    document.getElementById('model-reset').addEventListener('click', () => {
      orbit.value = '49';
      elevation.value = '20';
      distance.value = '12';
      render();
    });
    new ResizeObserver(resize).observe(container);
    resize();
    status.textContent = '';
  } catch (error) {
    console.error('Unable to initialize the aircraft view:', error);
    status.textContent = SiteI18n.t('The 3D view could not load. Check WebGL support and local site files; the frame diagram and exercises are still available.', 'Не вдалося завантажити 3D-зображення. Перевірте підтримку WebGL і локальні файли сайту; діаграма систем координат і вправи залишаються доступними.');
  }
}

initialize();
