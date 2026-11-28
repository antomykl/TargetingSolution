const sceneElement = document.getElementById('scene');
const status = document.getElementById('scene-status');
const roll = document.getElementById('roll');
const pitch = document.getElementById('pitch');
const power = document.getElementById('power');
const orbit = document.getElementById('orbit');
const elevation = document.getElementById('elevation');
const distance = document.getElementById('distance');
const pauseButton = document.getElementById('pause');
const aircraftInputs = document.querySelectorAll('input[name="aircraft"]');
let paused = false;
let updateScene = () => {};

function updateControls() {
  const aircraft = document.querySelector('input[name="aircraft"]:checked').value;
  document.getElementById('roll-value').value = `${roll.value}°`;
  document.getElementById('pitch-value').value = `${pitch.value}°`;
  document.getElementById('power-value').value = `${power.value}%`;
  document.getElementById('lift-label').textContent = aircraft === 'plane' ? SiteI18n.t('Lift', 'Підйомна сила') : SiteI18n.t('Rotor thrust', 'Тяга роторів');
  document.getElementById('thrust-legend').hidden = aircraft !== 'plane';
  document.getElementById('drag-legend').hidden = aircraft !== 'plane';
  document.getElementById('insight-title').textContent = aircraft === 'plane' ? SiteI18n.t('Fixed-wing', 'Літак') : SiteI18n.t('Multirotor', 'Мультиротор');
  document.getElementById('insight-text').textContent = aircraft === 'plane'
    ? SiteI18n.t('Lift is shown approximately perpendicular to the wings; thrust points forward. Bank tilts lift sideways.', 'Підйомна сила показана приблизно перпендикулярно крилам; тяга спрямована вперед. Крен нахиляє підйомну силу вбік.')
    : SiteI18n.t('Rotor thrust is shown along the body’s upward axis. Tilting redirects some thrust sideways.', 'Тяга роторів показана вздовж осі корпусу, спрямованої вгору. Нахил спрямовує частину тяги вбік.');
  updateScene();
}

[roll, pitch, power, orbit, elevation, distance, ...aircraftInputs].forEach(input => input.addEventListener('input', updateControls));
document.getElementById('reset').addEventListener('click', () => {
  roll.value = '0';
  pitch.value = '0';
  power.value = '60';
  orbit.value = '49';
  elevation.value = '20';
  distance.value = '12';
  updateControls();
});
pauseButton.addEventListener('click', () => {
  paused = !paused;
  pauseButton.textContent = paused ? SiteI18n.t('Resume animation', 'Відновити анімацію') : SiteI18n.t('Pause animation', 'Призупинити анімацію');
  pauseButton.setAttribute('aria-pressed', String(paused));
});
updateControls();

async function initialize() {
  try {
    const { createAircraftModels, setOrbitCamera } = await import('./aircraft-models.js');
    const THREE = await import('../vendor/three/three.module.min.js');
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    sceneElement.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 100);
    setOrbitCamera(camera, Number(orbit.value), Number(elevation.value), Number(distance.value));
    scene.add(new THREE.HemisphereLight(0xffffff, 0x829e8c, 2));
    const sunlight = new THREE.DirectionalLight(0xffffff, 2);
    sunlight.position.set(4, 8, 5);
    scene.add(sunlight);

    const grid = new THREE.GridHelper(16, 16, 0x95b6a5, 0xc3d8cd);
    scene.add(grid);
    const aircraft = new THREE.Group();
    aircraft.position.y = 2.2;
    aircraft.rotation.order = 'ZXY';
    scene.add(aircraft);

    const { plane, copter, planeProp, rotors } = createAircraftModels(THREE);
    aircraft.add(plane);
    aircraft.add(copter);

    function arrow(parent, direction, origin, length, color) {
      const result = new THREE.ArrowHelper(direction, origin, length, color, 0.28, 0.16);
      parent.add(result);
      return result;
    }
    const up = new THREE.Vector3(0, 1, 0);
    const lift = arrow(aircraft, up, new THREE.Vector3(0, 0.25, 0), 2, 0x0e9672);
    const thrust = arrow(aircraft, new THREE.Vector3(1, 0, 0), new THREE.Vector3(1.7, 0, 0), 1.4, 0xe49a24);
    const drag = arrow(aircraft, new THREE.Vector3(-1, 0, 0), new THREE.Vector3(-1.7, 0, 0), 1.2, 0x546bb4);
    arrow(scene, new THREE.Vector3(0, -1, 0), new THREE.Vector3(0, 2.2, 0), 1.5, 0xb6543f);

    updateScene = () => {
      const isPlane = document.querySelector('input[name="aircraft"]:checked').value === 'plane';
      const fraction = Number(power.value) / 100;
      setOrbitCamera(camera, Number(orbit.value), Number(elevation.value), Number(distance.value));
      aircraft.rotation.x = THREE.MathUtils.degToRad(Number(roll.value));
      aircraft.rotation.z = THREE.MathUtils.degToRad(Number(pitch.value));
      plane.visible = isPlane;
      copter.visible = !isPlane;
      lift.visible = isPlane || fraction > 0;
      lift.setLength(isPlane ? 2 : 0.3 + fraction * 2, 0.28, 0.16);
      thrust.visible = isPlane && fraction > 0;
      thrust.setLength(0.3 + fraction * 1.7, 0.28, 0.16);
      drag.visible = isPlane;
      renderer.render(scene, camera);
    };

    function resize() {
      const width = sceneElement.clientWidth;
      const height = sceneElement.clientHeight;
      if (!width || !height) return;
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      renderer.setSize(width, height, false);
      renderer.render(scene, camera);
    }
    new ResizeObserver(resize).observe(sceneElement);
    resize();
    updateControls();
    status.textContent = '';

    let previous = 0;
    function animate(time) {
      const delta = previous ? Math.min((time - previous) / 1000, 0.05) : 0;
      previous = time;
      if (!paused) {
        const speed = Number(power.value) / 100 * 12 * delta;
        planeProp.rotation.x += speed;
        rotors.forEach((rotor, index) => { rotor.rotation.y += speed * (index % 2 ? -1 : 1); });
        renderer.render(scene, camera);
      }
      requestAnimationFrame(animate);
    }
    requestAnimationFrame(animate);
  } catch (error) {
    console.error('Unable to initialize the 3D view:', error);
    status.textContent = SiteI18n.t('The 3D view could not load. Check WebGL support and local site files; the guide below is still available.', 'Не вдалося завантажити 3D-зображення. Перевірте підтримку WebGL і локальні файли сайту; посібник нижче залишається доступним.');
    pauseButton.disabled = true;
  }
}

initialize();
