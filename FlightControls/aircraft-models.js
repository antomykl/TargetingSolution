export function setOrbitCamera(camera, azimuth, elevation, distance, targetHeight = 1.8) {
  const az = azimuth * Math.PI / 180;
  const el = elevation * Math.PI / 180;
  const horizontal = distance * Math.cos(el);
  camera.position.set(horizontal * Math.cos(az), targetHeight + distance * Math.sin(el), horizontal * Math.sin(az));
  camera.lookAt(0, targetHeight, 0);
}

export function createAircraftModels(THREE) {
  const white = new THREE.MeshStandardMaterial({ color: 0xf9fcf8, roughness: 0.65 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x243b39, roughness: 0.6 });
  const accent = new THREE.MeshStandardMaterial({ color: 0x168568, roughness: 0.55 });
  const metal = new THREE.MeshStandardMaterial({ color: 0x899e99, metalness: 0.65, roughness: 0.4 });
  const glass = new THREE.MeshStandardMaterial({ color: 0x406d75, metalness: 0.3, roughness: 0.2 });
  const propMaterial = new THREE.MeshStandardMaterial({ color: 0x283934, roughness: 0.7 });

  function ellipsoid(parent, material, x, y, z, width, height, depth) {
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 16), material);
    mesh.position.set(x, y, z);
    mesh.scale.set(width, height, depth);
    parent.add(mesh);
    return mesh;
  }

  function rod(parent, start, end, radius, material) {
    const a = new THREE.Vector3(...start);
    const b = new THREE.Vector3(...end);
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, a.distanceTo(b), 10), material);
    mesh.position.copy(a).add(b).multiplyScalar(0.5);
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.sub(a).normalize());
    parent.add(mesh);
    return mesh;
  }

  function surface(parent, points, thickness, material, y) {
    const shape = new THREE.Shape();
    points.forEach(([x, z], index) => {
      if (index === 0) shape.moveTo(x, -z);
      else shape.lineTo(x, -z);
    });
    shape.closePath();
    const mesh = new THREE.Mesh(new THREE.ExtrudeGeometry(shape, { depth: thickness, bevelEnabled: false }), material);
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.y = y;
    parent.add(mesh);
  }

  const plane = new THREE.Group();
  ellipsoid(plane, white, 0, 0, 0, 1.65, 0.29, 0.31);
  ellipsoid(plane, glass, 0.28, 0.24, 0, 0.6, 0.2, 0.24);
  surface(plane, [[0.55, -0.25], [0.18, -2.35], [-0.38, -2.35], [-0.55, -0.25],
    [-0.55, 0.25], [-0.38, 2.35], [0.18, 2.35], [0.55, 0.25]], 0.1, white, 0);
  surface(plane, [[-0.3, -2.18], [-0.4, -2.18], [-0.5, -0.95], [-0.4, -0.95]], 0.025, accent, 0.1);
  surface(plane, [[-0.3, 2.18], [-0.4, 2.18], [-0.5, 0.95], [-0.4, 0.95]], 0.025, accent, 0.1);
  surface(plane, [[-1.05, -0.18], [-1.25, -0.95], [-1.55, -0.95], [-1.55, 0.95],
    [-1.25, 0.95], [-1.05, 0.18]], 0.07, white, 0.12);
  const fin = new THREE.Shape();
  fin.moveTo(-1.55, 0.1);
  fin.lineTo(-1.48, 0.75);
  fin.lineTo(-1.26, 0.75);
  fin.lineTo(-0.95, 0.1);
  fin.closePath();
  const finMesh = new THREE.Mesh(new THREE.ExtrudeGeometry(fin, { depth: 0.07, bevelEnabled: false }), accent);
  finMesh.position.z = -0.035;
  plane.add(finMesh);
  [[0.35, -0.48], [0.35, 0.48], [-1.2, 0]].forEach(([x, z]) => {
    rod(plane, [x, -0.18, z * 0.6], [x, -0.48, z], 0.035, metal);
    const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.09, 16), dark);
    wheel.rotation.x = Math.PI / 2;
    wheel.position.set(x, -0.48, z);
    plane.add(wheel);
  });
  const planeProp = new THREE.Group();
  planeProp.position.x = 1.67;
  ellipsoid(planeProp, metal, 0, 0, 0, 0.13, 0.1, 0.1);
  ellipsoid(planeProp, propMaterial, 0, 0.35, 0, 0.035, 0.38, 0.09);
  ellipsoid(planeProp, propMaterial, 0, -0.35, 0, 0.035, 0.38, 0.09);
  plane.add(planeProp);

  const copter = new THREE.Group();
  ellipsoid(copter, dark, 0, 0, 0, 0.67, 0.23, 0.5);
  ellipsoid(copter, accent, 0.12, 0.15, 0, 0.52, 0.16, 0.4);
  ellipsoid(copter, glass, 0.46, 0.03, 0, 0.17, 0.12, 0.2);
  for (const z of [-0.42, 0.42]) {
    rod(copter, [-0.55, -0.55, z], [0.55, -0.55, z], 0.035, dark);
    rod(copter, [-0.4, -0.12, z * 0.65], [-0.4, -0.55, z], 0.03, metal);
    rod(copter, [0.4, -0.12, z * 0.65], [0.4, -0.55, z], 0.03, metal);
  }
  const rotors = [];
  [[1.05, 1.05], [1.05, -1.05], [-1.05, -1.05], [-1.05, 1.05]].forEach(([x, z]) => {
    rod(copter, [0, 0, 0], [x, 0, z], 0.075, dark);
    const motor = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.19, 16), metal);
    motor.position.set(x, 0.1, z);
    copter.add(motor);
    const rotor = new THREE.Group();
    rotor.position.set(x, 0.22, z);
    ellipsoid(rotor, propMaterial, 0.29, 0, 0, 0.31, 0.025, 0.08);
    ellipsoid(rotor, propMaterial, -0.29, 0, 0, 0.31, 0.025, 0.08);
    ellipsoid(rotor, dark, 0, 0.025, 0, 0.09, 0.05, 0.09);
    copter.add(rotor);
    rotors.push(rotor);
  });
  return { plane, copter, planeProp, rotors };
}
