const test = require('node:test');
const assert = require('node:assert/strict');
const { bodyToNed, cameraPixelLocal, degToRad, lowPass, mulMatMat, mulMatVec, nedToEnu, normalizeVec, quaternionFromEuler, quaternionDistance, ry, transformPoint, transposeMatrix } = require('../CoordinateSystem/frame-math.js');

function close(actual, expected) {
  assert.equal(actual.length, expected.length);
  actual.forEach((value, i) => assert.ok(Math.abs(value - expected[i]) < 1e-10, `${value} != ${expected[i]}`));
}

test('NED and ENU swap horizontal axes and invert vertical, including round trips', () => {
  close(nedToEnu([2, -3, 4]), [-3, 2, -4]);
  close(nedToEnu(nedToEnu([2, -3, 4])), [2, -3, 4]);
});

test('level and 90 degree yaw map body forward to north and east', () => {
  close(mulMatVec(bodyToNed(0, 0, 0), [1, 0, 0]), [1, 0, 0]);
  close(mulMatVec(bodyToNed(90, 0, 0), [1, 0, 0]), [0, 1, 0]);
});

test('rotation inverse and composition preserve vector direction and length', () => {
  const body = bodyToNed(60, 20, 30);
  const camera = ry(degToRad(-90));
  const vector = normalizeVec([1, 0.3, -0.2]);
  const sequential = mulMatVec(body, mulMatVec(camera, vector));
  close(mulMatVec(mulMatMat(body, camera), vector), sequential);
  close(mulMatVec(transposeMatrix(body), mulMatVec(body, vector)), vector);
  assert.ok(Math.abs(Math.hypot(...sequential) - 1) < 1e-10);
  close(mulMatVec(camera, [1, 0, 0]), [0, 0, 1]);
});

test('camera pixel centers have the expected axis signs and symmetry', () => {
  close(cameraPixelLocal(2, 90, 90, 0, 0, 1, 1), [2, 0, 0]);
  const topLeft = cameraPixelLocal(2, 90, 60, 0, 0, 4, 4);
  const bottomRight = cameraPixelLocal(2, 90, 60, 3, 3, 4, 4);
  assert.ok(topLeft[1] < 0 && topLeft[2] < 0);
  close(topLeft, [bottomRight[0], -bottomRight[1], -bottomRight[2]]);
});

test('points translate while directions only rotate', () => {
  const rotation = bodyToNed(90, 0, 0);
  close(mulMatVec(rotation, [1, 0, 0]), [0, 1, 0]);
  close(transformPoint(rotation, [3, 4, 5], [1, 0, 0]), [3, 5, 5]);
});

test('quaternion comparison captures gimbal lock and sign equivalence', () => {
  for (const pitch of [-90, 90]) {
    const original = quaternionFromEuler(30, pitch, 10);
    const adjusted = quaternionFromEuler(75, pitch, 10 + Math.sign(pitch) * 45);
    assert.ok(quaternionDistance(original, adjusted) < 1e-5);
    assert.ok(quaternionDistance(original, original.map(value => -value)) < 1e-5);
    const near = quaternionFromEuler(30, pitch - Math.sign(pitch), 10);
    const nearAdjusted = quaternionFromEuler(75, pitch - Math.sign(pitch), 10 + Math.sign(pitch) * 45);
    const difference = quaternionDistance(near, nearAdjusted);
    assert.ok(difference > 0.7 && difference < 0.8, String(difference));
  }
});

test('low-pass filter smooths changes and alpha one follows the input', () => {
  assert.equal(lowPass(0, 10, 0.2), 2);
  assert.equal(lowPass(2, 10, 0.2), 3.6);
  assert.equal(lowPass(2, 10, 1), 10);
});
