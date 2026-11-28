(function (root) {
  function degToRad(deg) {
    return deg * Math.PI / 180;
  }

  function add(a, b) {
    return [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
  }

  function mulMatVec(m, v) {
    return m.map(row => row[0] * v[0] + row[1] * v[1] + row[2] * v[2]);
  }

  function mulMatMat(a, b) {
    return a.map(row => b[0].map((_, column) =>
      row[0] * b[0][column] + row[1] * b[1][column] + row[2] * b[2][column]));
  }

  function rx(a) {
    const c = Math.cos(a), s = Math.sin(a);
    return [[1, 0, 0], [0, c, -s], [0, s, c]];
  }

  function ry(a) {
    const c = Math.cos(a), s = Math.sin(a);
    return [[c, 0, s], [0, 1, 0], [-s, 0, c]];
  }

  function rz(a) {
    const c = Math.cos(a), s = Math.sin(a);
    return [[c, -s, 0], [s, c, 0], [0, 0, 1]];
  }

  function bodyToNed(yaw, pitch, roll) {
    return mulMatMat(rz(degToRad(yaw)), mulMatMat(ry(degToRad(pitch)), rx(degToRad(roll))));
  }

  function transposeMatrix(m) {
    return m[0].map((_, i) => m.map(row => row[i]));
  }

  function normalizeVec(v) {
    const len = Math.hypot(v[0], v[1], v[2]);
    return len > 1e-9 ? v.map(value => value / len) : [0, 0, 0];
  }

  function cameraPixelLocal(range, fovDeg, fohDeg, pixelX, pixelY, resWidth, resHeight) {
    const halfWidth = range * Math.tan(degToRad(fovDeg / 2));
    const halfHeight = range * Math.tan(degToRad(fohDeg / 2));
    return [
      range,
      ((pixelX + 0.5) / resWidth * 2 - 1) * halfWidth,
      ((pixelY + 0.5) / resHeight * 2 - 1) * halfHeight
    ];
  }

  function nedToEnu(vector) {
    return [vector[1], vector[0], -vector[2]];
  }

  function transformPoint(rotation, translation, point) {
    return add(mulMatVec(rotation, point), translation);
  }

  function quaternionFromEuler(yaw, pitch, roll) {
    const [y, p, r] = [yaw, pitch, roll].map(angle => degToRad(angle) / 2);
    const [cy, sy, cp, sp, cr, sr] = [Math.cos(y), Math.sin(y), Math.cos(p), Math.sin(p), Math.cos(r), Math.sin(r)];
    return [cr * cp * cy + sr * sp * sy, sr * cp * cy - cr * sp * sy,
      cr * sp * cy + sr * cp * sy, cr * cp * sy - sr * sp * cy];
  }

  function quaternionDistance(a, b) {
    const dot = Math.abs(a.reduce((sum, value, i) => sum + value * b[i], 0));
    return 2 * Math.acos(Math.min(1, dot)) * 180 / Math.PI;
  }

  function lowPass(previous, reading, alpha) {
    return previous + alpha * (reading - previous);
  }

  const math = { degToRad, add, mulMatVec, mulMatMat, rx, ry, rz, bodyToNed, transposeMatrix, normalizeVec, cameraPixelLocal, nedToEnu, transformPoint, quaternionFromEuler, quaternionDistance, lowPass };
  if (typeof module !== "undefined" && module.exports) module.exports = math;
  else root.FrameMath = math;
})(globalThis);
