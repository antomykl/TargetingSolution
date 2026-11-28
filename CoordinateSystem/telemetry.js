(function (root) {
  const numberPattern = /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/;

  function parse(text) {
    const lines = text.replace(/^\uFEFF/, "").split(/\r?\n/);
    while (lines.length && !lines[lines.length - 1].trim()) lines.pop();
    if (!lines.length || lines[0].trim() !== "time_s,roll_deg,pitch_deg,yaw_deg") {
      throw new Error("Expected header: time_s,roll_deg,pitch_deg,yaw_deg.");
    }
    const samples = lines.slice(1).map((line, index) => {
      const fields = line.split(",").map(value => value.trim());
      if (fields.length !== 4 || fields.some(value => !numberPattern.test(value))) {
        throw new Error(`Line ${index + 2}: expected four numeric fields.`);
      }
      const [time, roll, pitch, yaw] = fields.map(Number);
      if (![time, roll, pitch, yaw].every(Number.isFinite) || time < 0 ||
          roll < -45 || roll > 45 || pitch < -40 || pitch > 40 || yaw < -180 || yaw > 180) {
        throw new Error(`Line ${index + 2}: time or attitude is outside the supported range.`);
      }
      return { time, roll, pitch, yaw };
    });
    if (samples.length < 2) throw new Error("At least two samples are required.");
    for (let i = 1; i < samples.length; i++) {
      if (samples[i].time <= samples[i - 1].time) throw new Error(`Line ${i + 2}: times must increase strictly.`);
    }
    const start = samples[0].time;
    samples.forEach(sample => { sample.time -= start; });
    return samples;
  }

  function interpolate(samples, time) {
    if (time <= samples[0].time) return samples[0];
    if (time >= samples[samples.length - 1].time) return samples[samples.length - 1];
    let left = 0, right = samples.length - 1;
    while (right - left > 1) {
      const middle = Math.floor((left + right) / 2);
      if (samples[middle].time <= time) left = middle;
      else right = middle;
    }
    const a = samples[left], b = samples[right];
    const t = (time - a.time) / (b.time - a.time);
    const yawDelta = ((b.yaw - a.yaw + 540) % 360) - 180;
    const yaw = ((a.yaw + yawDelta * t + 540) % 360) - 180;
    return { time, roll: a.roll + (b.roll - a.roll) * t, pitch: a.pitch + (b.pitch - a.pitch) * t, yaw };
  }

  const telemetry = { parse, interpolate };
  if (typeof module !== "undefined" && module.exports) module.exports = telemetry;
  else root.Telemetry = telemetry;
})(globalThis);
