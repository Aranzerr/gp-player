# GP Player (iPad)

A SwiftUI + WKWebView shell app for practicing guitar using Guitar Pro tab files
(.gp / .gp3 / .gp4 / .gp5 / .gpx), rendered and played back with the AlphaTab
library, targeting an iPad Pro 12.9" with a self-signed free Apple ID.

## Structure

- `project.yml` - XcodeGen spec. The `.xcodeproj` itself is not committed; CI
  (and any local Mac build) regenerates it with `xcodegen generate`.
- `Sources/GPPlayer/` - native Swift shell: a WKWebView host, a custom URL
  scheme handler that serves the bundled web assets, and a document picker
  that imports GP files from the iPad Files app.
- `WebAssets/www/` - the actual player UI and logic (HTML/CSS/JS) running
  inside the WebView. `vendor/alphaTab/` is generated (not committed) by
  `npm install && npm run copy-assets`.
- `.github/workflows/` - CI that builds an unsigned `.ipa` on a macOS GitHub
  Actions runner, for sideloading with a free Apple ID (e.g. via Sideloadly).

## Features (planned scope)

- Import a GP file from the Files app
- Render notation + tablature, synced playback cursor
- Variable playback speed
- A-B section looping
- Metronome
- Per-track mute / solo (e.g. mute guitar to practice along)
- No editing - playback/practice only

## Status

Scaffold stage - native shell and player UI logic written. Next steps: verify
the AlphaTab asset pipeline, wire up CI, produce and test the first IPA on
device.
