function initFrameLessons(render) {
  const t = SiteI18n.t;
  const byId = id => document.getElementById(id);
  const qInputs = ["yaw", "pitch", "roll", "offset"].map(name => byId("q-" + name));
  const wrap = angle => ((angle + 540) % 360) - 180;
  const formatQuaternion = q => "[" + q.map(value => value.toFixed(4)).join(", ") + "]";

  function drawAxes(group, rotation, centerX) {
    group.replaceChildren();
    const colors = ["#d94f45", "#16875d", "#356fcf"];
    const labels = ["X", "Y", "Z"];
    for (let i = 0; i < 3; i++) {
      const axis = rotation.map(row => row[i]);
      const x = centerX + 55 * (axis[1] - axis[0] * 0.5);
      const y = 105 + 55 * (axis[2] - axis[0] * 0.3);
      const line = document.createElementNS("http://www.w3.org/2000/svg", "line");
      line.setAttribute("x1", centerX); line.setAttribute("y1", 105);
      line.setAttribute("x2", x); line.setAttribute("y2", y);
      line.setAttribute("stroke", colors[i]); line.setAttribute("stroke-width", "3");
      const text = document.createElementNS("http://www.w3.org/2000/svg", "text");
      text.setAttribute("x", x); text.setAttribute("y", y);
      text.setAttribute("fill", colors[i]); text.setAttribute("font-size", "12");
      text.textContent = labels[i];
      group.append(line, text);
    }
  }

  function updateQuaternion() {
    const [yaw, pitch, roll, offset] = qInputs.map(input => Number(input.value));
    qInputs.forEach(input => { byId(input.id + "-value").value = input.value + "°"; });
    const adjustedYaw = wrap(yaw + offset);
    const adjustedRoll = wrap(roll + (pitch >= 0 ? offset : -offset));
    const a = FrameMath.quaternionFromEuler(yaw, pitch, roll);
    const b = FrameMath.quaternionFromEuler(adjustedYaw, pitch, adjustedRoll);
    drawAxes(byId("q-axes-a"), FrameMath.bodyToNed(yaw, pitch, roll), 125);
    drawAxes(byId("q-axes-b"), FrameMath.bodyToNed(adjustedYaw, pitch, adjustedRoll), 375);
    byId("quaternion-readout").textContent =
      t("Original (yaw, pitch, roll):", "Початкові (рискання, тангаж, крен):") + ` (${yaw}°, ${pitch}°, ${roll}°)\n` +
      t("Quaternion:", "Кватерніон:") + ` ${formatQuaternion(a)}\n` +
      t("Adjusted (yaw, pitch, roll):", "Змінені (рискання, тангаж, крен):") + ` (${adjustedYaw}°, ${pitch}°, ${adjustedRoll}°)\n` +
      t("Quaternion:", "Кватерніон:") + ` ${formatQuaternion(b)}\n` +
      t("Orientation difference:", "Різниця орієнтацій:") + ` ${FrameMath.quaternionDistance(a, b).toFixed(3)}°`;
  }
  qInputs.forEach(input => input.addEventListener("input", updateQuaternion));
  byId("q-lock").addEventListener("click", () => { byId("q-pitch").value = "90"; updateQuaternion(); });
  updateQuaternion();

  const file = byId("telemetry-file"), play = byId("telemetry-play"), restart = byId("telemetry-restart");
  const seek = byId("telemetry-seek"), timeLabel = byId("telemetry-time"), status = byId("telemetry-status");
  const attitude = ["droneRoll", "dronePitch", "droneYaw"].map(byId);
  let samples = null, playing = false, position = 0, lastTime = null, frame = 0, loadId = 0;

  function stop() {
    playing = false;
    lastTime = null;
    cancelAnimationFrame(frame);
    play.textContent = t("Play", "Відтворити");
  }

  function showPosition() {
    const value = Telemetry.interpolate(samples, position);
    [value.roll, value.pitch, value.yaw].forEach((angle, i) => { attitude[i].value = String(Math.round(angle)); });
    seek.value = String(position);
    timeLabel.value = `${position.toFixed(2)} / ${samples[samples.length - 1].time.toFixed(2)}` + t(" s", " с");
    render();
  }

  function tick(now) {
    if (!playing) return;
    if (lastTime !== null) position = Math.min(samples[samples.length - 1].time, position + (now - lastTime) / 1000);
    lastTime = now;
    showPosition();
    if (position >= samples[samples.length - 1].time) {
      stop();
      status.textContent = t("Replay complete.", "Відтворення завершено.");
    } else frame = requestAnimationFrame(tick);
  }

  file.addEventListener("change", async () => {
    const currentLoad = ++loadId;
    stop();
    samples = null;
    play.disabled = restart.disabled = seek.disabled = true;
    position = 0;
    timeLabel.value = "0.00 / 0.00" + t(" s", " с");
    if (!file.files.length) { status.textContent = t("No file loaded.", "Файл не завантажено."); return; }
    try {
      if (file.files[0].size > 2 * 1024 * 1024) throw new Error(t("File exceeds the 2 MB limit.", "Розмір файлу перевищує 2 МБ."));
      const parsed = Telemetry.parse(await file.files[0].text());
      if (currentLoad !== loadId) return;
      samples = parsed;
      seek.max = String(samples[samples.length - 1].time);
      play.disabled = restart.disabled = seek.disabled = false;
      showPosition();
      status.textContent = t(`Loaded ${samples.length} samples. Ready to play.`, `Завантажено значень: ${samples.length}. Готово до відтворення.`);
    } catch (error) {
      if (currentLoad !== loadId) return;
      console.error("Could not load telemetry:", error);
      let detail = error.message;
      if (SiteI18n.language === "uk") {
        const messages = {
          "Expected header: time_s,roll_deg,pitch_deg,yaw_deg.": "Очікується заголовок: time_s,roll_deg,pitch_deg,yaw_deg.",
          "At least two samples are required.": "Потрібно щонайменше два рядки даних.",
          "expected four numeric fields.": "очікується чотири числові поля.",
          "time or attitude is outside the supported range.": "час або кути поза підтримуваним діапазоном.",
          "times must increase strictly.": "час має строго зростати."
        };
        const match = /^Line (\d+): (.+)$/.exec(detail);
        detail = match ? `Рядок ${match[1]}: ${messages[match[2]] || match[2]}` : (messages[detail] || detail);
      }
      status.textContent = t("Could not load CSV: ", "Не вдалося завантажити CSV: ") + detail;
    }
  });
  play.addEventListener("click", () => {
    if (playing) { stop(); status.textContent = t("Replay paused.", "Відтворення призупинено."); return; }
    if (position >= samples[samples.length - 1].time) position = 0;
    playing = true;
    play.textContent = t("Pause", "Пауза");
    status.textContent = t("Replaying attitude.", "Відтворюється орієнтація.");
    frame = requestAnimationFrame(tick);
  });
  restart.addEventListener("click", () => {
    stop(); position = 0; showPosition(); status.textContent = t("Replay restarted and paused.", "Відтворення повернуто на початок і призупинено.");
  });
  seek.addEventListener("input", () => {
    stop(); position = Number(seek.value); showPosition(); status.textContent = t("Replay paused at selected time.", "Відтворення призупинено на вибраному часі.");
  });
  attitude.forEach(input => input.addEventListener("input", () => {
    if (playing) { stop(); status.textContent = t("Replay paused after manual attitude change.", "Відтворення призупинено після ручної зміни орієнтації."); }
  }));
  document.addEventListener("visibilitychange", () => {
    if (document.hidden && playing) { stop(); status.textContent = t("Replay paused while the page was hidden.", "Відтворення призупинено, доки сторінка прихована."); }
  });
}
