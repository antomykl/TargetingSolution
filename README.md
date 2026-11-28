# Coordinate System Samples

Static demos for coordinate systems and aircraft controls.

## Structure

- `index.html` (root landing page)
- `CoordinateSystem/index.html`
- `CoordinateSystem/svg-sample.html`
- `CoordinateSystem/canvas-sample.html`
- `CoordinateSystem/frame-hierarchy-sample.html` — NED, ENU, body and camera frames, transformation walkthrough, rotation-order animation, attitude plots, noise illustration, shareable scenarios, presets, 3D aircraft view and exercises
- `learning-paths.html` — beginner, intermediate and advanced guided sequences
- `FlightControls/index.html` — interactive, illustrative 3D flight controls and ArduPilot overview
- `FlightControls/feedback-loop.html` — detailed guide to the command-to-response feedback loop

Serve the repository root with a static HTTP server, for example
`python3 -m http.server 8000`, then open `http://localhost:8000/`.
The 3D views use the included Three.js 0.160.1 distribution (MIT license in
`vendor/three/LICENSE`) and require WebGL, but not a CDN connection. Google
Fonts are optional; system fonts are used offline. The explanations remain
available if the 3D view cannot load.
The view is an educational illustration, not a flight dynamics simulator
or an ArduPilot connection.

Choose English or Ukrainian in the navigation bar. The selection is saved in
browser storage and applies across the site. Changing language asks for
confirmation, reloads the current page and resets unsaved interactive state,
including replay files.

The frame demo compares rotation-only directions with translated positions on an
illustrative FOV plane, and explores quaternions and Euler gimbal lock. Its
synthetic noise plot includes a first-order exponential filter; lower alpha
smooths more but adds lag. These examples are not sensor fusion or measurements.

The local CSV attitude replay accepts files up to 2 MB with the exact header
`time_s,roll_deg,pitch_deg,yaw_deg`, followed by at least two numeric rows.
Times must be nonnegative and strictly increasing; the first timestamp becomes
playback time zero. Roll must be within ±45°, pitch within ±40° and yaw within
±180°. Fields cannot be quoted. Replay linearly interpolates roll and pitch,
uses the shortest yaw arc, and rounds to the demo's one-degree sliders. It does
not upload files. Try `CoordinateSystem/example-attitude.csv`.

Run the focused tests with `node --test tests/*.test.cjs`.
Scenario links contain frame, view, model, noise and filter settings, not plot
history, random samples, replay files or the independent quaternion controls;
the recipient needs access to the same site URL. Version 1 links remain supported
and use the default filter alpha of 0.20.

## Deploy with GitHub Pages

This repository includes `.github/workflows/deploy-pages.yml` to publish on each push to `main`.

Expected site URL after first successful deployment:

`https://<your-github-username>.github.io/<repository-name>/`
