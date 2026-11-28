const test = require('node:test');
const assert = require('node:assert/strict');
const { parse, interpolate } = require('../CoordinateSystem/telemetry.js');

test('parses timestamps relative to first sample and interpolates across yaw wrap', () => {
  const samples = parse('time_s,roll_deg,pitch_deg,yaw_deg\n5,0,-10,170\n7,20,10,-170\n');
  assert.deepEqual(interpolate(samples, 0), { time: 0, roll: 0, pitch: -10, yaw: 170 });
  assert.deepEqual(interpolate(samples, 1), { time: 1, roll: 10, pitch: 0, yaw: -180 });
  assert.deepEqual(interpolate(samples, 5), { time: 2, roll: 20, pitch: 10, yaw: -170 });
});

test('rejects malformed, unordered and out-of-range telemetry', () => {
  const header = 'time_s,roll_deg,pitch_deg,yaw_deg\n';
  for (const input of [
    'wrong\n0,0,0,0\n1,0,0,0',
    header + '0,0,0,0',
    header + '0,0,0,0\n0,0,0,0',
    header + '0,0,0,0\n1,,0,0',
    header + '0,0,0,0\n1,46,0,0',
    header + '0,0,0,0\n1,0,41,0',
    header + '0,0,0,0\n1,0,0,181',
    header + '0,0,0,0\n1,0,0,1e999'
  ]) assert.throws(() => parse(input));
});
