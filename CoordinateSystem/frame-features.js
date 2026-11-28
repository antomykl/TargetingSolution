function initFrameFeatures({ getZoom, setZoom }) {
  const t = SiteI18n.t;
  const ids = [
    "droneYaw", "dronePitch", "droneRoll", "droneAltitude", "camTilt",
    "frontFov", "frontFoh", "bottomFov", "bottomFoh",
    "viewAzimuth", "viewElevation", "fovResolution",
    "frontPixelX", "frontPixelY", "bottomPixelX", "bottomPixelY",
    "showDrone", "showFrontCam", "showBottomCam", "showCamAxes", "squareView",
    "walk-camera", "model-type", "model-orbit", "model-elevation", "model-distance",
    "noise-amplitude", "filter-alpha"
  ];
  const shareStatus = document.getElementById("share-status");
  const shareLink = document.getElementById("share-link");

  function captureScenario() {
    const values = {};
    ids.forEach(id => {
      const input = document.getElementById(id);
      values[id] = input.type === "checkbox" ? input.checked :
        input.type === "range" || input.type === "number" ? Number(input.value) : input.value;
    });
    return { version: 2, values, zoom: getZoom() };
  }

  function validateScenario(scenario) {
    if (!scenario || ![1, 2].includes(scenario.version) || !scenario.values || typeof scenario.values !== "object" ||
        typeof scenario.zoom !== "number" || !Number.isFinite(scenario.zoom) || scenario.zoom < 0.45 || scenario.zoom > 2.8) {
      throw new Error("Unsupported or incomplete scenario.");
    }
    const values = scenario.values;
    const resolution = /^(\d+)x(\d+)$/.exec(values.fovResolution);
    for (const id of ids) {
      const input = document.getElementById(id);
      const value = id === "filter-alpha" && scenario.version === 1 ? 0.2 : values[id];
      if (input.type === "checkbox") {
        if (typeof value !== "boolean") throw new Error("Invalid " + id + ".");
      } else if (input.type === "range" || input.type === "number") {
        let max = Number(input.max);
        if (id.startsWith("frontPixel") || id.startsWith("bottomPixel")) {
          if (!resolution) throw new Error("Invalid resolution.");
          max = Number(resolution[id.endsWith("X") ? 1 : 2]) - 1;
        }
        const min = Number(input.min);
        const step = input.step === "any" ? null : Number(input.step || 1);
        if (typeof value !== "number" || !Number.isFinite(value) || value < min || value > max ||
            (step !== null && Math.abs((value - min) / step - Math.round((value - min) / step)) > 1e-8)) {
          throw new Error("Invalid " + id + ".");
        }
      } else if (typeof value !== "string" || !Array.from(input.options).some(option => option.value === value)) {
        throw new Error("Invalid " + id + ".");
      }
    }
  }

  function restoreScenario() {
    const encoded = new URLSearchParams(location.search).get("scenario");
    if (encoded === null) return;
    try {
      const scenario = JSON.parse(encoded);
      validateScenario(scenario);
      ids.forEach(id => {
        const input = document.getElementById(id);
        if (input.type === "checkbox") input.checked = scenario.values[id];
        else input.value = String(id === "filter-alpha" && scenario.version === 1 ? 0.2 : scenario.values[id]);
      });
      setZoom(scenario.zoom);
      shareStatus.textContent = t("Scenario loaded from the link.", "Сценарій завантажено з посилання.");
    } catch (error) {
      console.error("Could not load scenario:", error);
      shareStatus.textContent = t("The scenario link is invalid or unsupported. Default settings were retained.", "Посилання на сценарій недійсне або не підтримується. Збережено типові налаштування.");
    }
  }

  restoreScenario();
  function invalidateLink() {
    if (shareLink.value) {
      shareLink.value = "";
      shareStatus.textContent = t("Settings changed. Create a new link.", "Налаштування змінено. Створіть нове посилання.");
    }
  }
  document.addEventListener("frame-state-change", invalidateLink);
  ids.forEach(id => document.getElementById(id).addEventListener("input", invalidateLink));
  document.getElementById("model-reset").addEventListener("click", invalidateLink);
  document.getElementById("share-create").addEventListener("click", () => {
    const scenario = captureScenario();
    try {
      validateScenario(scenario);
      const url = new URL(location.href);
      url.search = "";
      url.searchParams.set("scenario", JSON.stringify(scenario));
      url.hash = "";
      shareLink.value = url.href;
      shareStatus.textContent = t("Link created. Copy it to share the current settings.", "Посилання створено. Скопіюйте його, щоб поділитися поточними налаштуваннями.");
    } catch (error) {
      console.error("Could not create scenario link:", error);
      shareStatus.textContent = t("Cannot create a link: check that all settings are valid.", "Не вдалося створити посилання: перевірте правильність усіх налаштувань.");
    }
  });
  document.getElementById("share-copy").addEventListener("click", async () => {
    if (!shareLink.value) {
      shareStatus.textContent = t("Create a link first.", "Спочатку створіть посилання.");
      return;
    }
    try {
      if (!navigator.clipboard) throw new Error("Clipboard API unavailable.");
      await navigator.clipboard.writeText(shareLink.value);
      shareStatus.textContent = t("Scenario link copied.", "Посилання на сценарій скопійовано.");
    } catch (error) {
      console.error("Could not copy scenario link:", error);
      shareLink.focus();
      shareLink.select();
      shareStatus.textContent = t("Clipboard unavailable. The link is selected; copy it manually.", "Буфер обміну недоступний. Посилання виділено; скопіюйте його вручну.");
    }
  });

  const samples = [];
  const maxSamples = 120;
  const amplitude = document.getElementById("noise-amplitude");
  const noiseValue = document.getElementById("noise-value");
  const alpha = document.getElementById("filter-alpha");
  const filterValue = document.getElementById("filter-value");
  amplitude.addEventListener("input", () => { noiseValue.value = amplitude.value + "°"; });
  alpha.addEventListener("input", () => { filterValue.value = Number(alpha.value).toFixed(2); });
  noiseValue.value = amplitude.value + "°";
  filterValue.value = Number(alpha.value).toFixed(2);

  function plot(id, key, limit) {
    const points = samples.map((sample, index) => {
      const x = 30 + (maxSamples - samples.length + index) * 550 / (maxSamples - 1);
      const y = 85 - sample[key] / limit * 68;
      return x.toFixed(1) + "," + y.toFixed(1);
    });
    if (points.length === 1) points.unshift((Number(points[0].split(",")[0]) - 1) + "," + points[0].split(",")[1]);
    document.getElementById(id).setAttribute("points", points.join(" "));
  }

  function sample() {
    const yaw = Number(document.getElementById("droneYaw").value);
    const pitch = Number(document.getElementById("dronePitch").value);
    const roll = Number(document.getElementById("droneRoll").value);
    const noisy = roll + (Math.random() * 2 - 1) * Number(amplitude.value);
    const filtered = samples.length ? FrameMath.lowPass(samples[samples.length - 1].filtered, noisy, Number(alpha.value)) : noisy;
    samples.push({ yaw, pitch, roll, noisy, filtered });
    if (samples.length > maxSamples) samples.shift();
    plot("plot-yaw", "yaw", 180);
    plot("plot-pitch", "pitch", 180);
    plot("plot-roll", "roll", 180);
    plot("plot-ideal", "roll", 60);
    plot("plot-noisy", "noisy", 60);
    plot("plot-filtered", "filtered", 60);
    document.getElementById("attitude-values").textContent = t(`Yaw ${yaw}° · Pitch ${pitch}° · Roll ${roll}°`, `Рискання ${yaw}° · Тангаж ${pitch}° · Крен ${roll}°`);
    document.getElementById("noise-reading").textContent = t(`Ideal: ${roll.toFixed(1)}° · Synthetic: ${noisy.toFixed(1)}° · Filtered: ${filtered.toFixed(1)}°`, `Ідеальне: ${roll.toFixed(1)}° · Синтетичне: ${noisy.toFixed(1)}° · Відфільтроване: ${filtered.toFixed(1)}°`);
  }
  document.getElementById("clear-plots").addEventListener("click", () => {
    samples.length = 0;
    sample();
  });
  sample();
  setInterval(() => { if (!document.hidden) sample(); }, 250);
}
