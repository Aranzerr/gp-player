# GP Player (iPad)

A SwiftUI + WKWebView shell app for practicing guitar from Guitar Pro tab files
(.gp / .gp3 / .gp4 / .gp5 / .gpx), rendered and played back with the AlphaTab
library. Built for an iPad Pro 12.9" with a free Apple ID (self-signed,
re-sign every 7 days).

## Features

- Import a GP file straight from the iPad Files app
- Notation + tablature rendering with a synced playback cursor (tap/click
  anywhere in the score to jump playback to that position)
- Variable playback speed
- A-B section looping, with two extra draggable fine-tune handles on the
  loop markers for precise adjustment (tap to set a rough point, then nudge
  the handle)
- Metronome, synced to the song's tempo
- Per-track mute / solo, with independent volume sliders and instant
  switching of the displayed notation to the selected track (e.g. mute the
  guitar track and view the bass tab while you play along)
- Playback only - no tab editing

## Versioning & install

Every CI run bumps `MARKETING_VERSION` to `1.0.<run number>` and
`CURRENT_PROJECT_VERSION` to the run number (see
`.github/workflows/build-ipa.yml`), so each build you download has a
higher version than the last. That lets a sideload installer treat it as
a normal update and overwrite the old copy in place instead of refusing
to install - no uninstall needed, and app history is preserved.

## Structure

- `project.yml` - XcodeGen spec. The `.xcodeproj` itself is not committed; CI
  (and any local Mac build) regenerates it with `xcodegen generate`.
- `Sources/GPPlayer/` - native Swift shell: a WKWebView host, a custom URL
  scheme handler that serves the bundled web assets, and a document picker
  that imports GP files from the iPad Files app.
- `WebAssets/www/` - the actual player UI and logic (HTML/CSS/JS) running
  inside the WebView: AlphaTab rendering, transport controls, the A-B loop
  and fine-tune handles, metronome, and the per-track mute/solo/volume
  panel. `vendor/alphaTab/` is generated (not committed) by
  `npm install && npm run copy-assets`.
- `.github/workflows/build-ipa.yml` - CI that builds an unsigned `.ipa` on a
  macOS GitHub Actions runner (code signing disabled in `project.yml`), for
  sideloading with a free Apple ID.

## Status

Feature-complete for the intended practice workflow: import, playback
speed, A-B loop with fine-tune handles, metronome, per-track
mute/solo/volume, and a playback cursor with tap-to-seek. Built and
verified on iPad Pro 12.9" (2021). No further work planned unless an
issue comes up.
