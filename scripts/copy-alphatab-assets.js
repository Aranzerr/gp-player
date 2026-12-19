const fs = require("fs");
const path = require("path");

const pkgDir = path.join(__dirname, "..", "node_modules", "@coderline", "alphatab");
const distDir = path.join(pkgDir, "dist");
const destDir = path.join(__dirname, "..", "WebAssets", "www", "vendor", "alphaTab");

if (!fs.existsSync(distDir)) {
  console.error("alphaTab package not found at " + distDir + ". Run npm install first.");
  process.exit(1);
}

fs.rmSync(destDir, { recursive: true, force: true });
fs.mkdirSync(destDir, { recursive: true });

// Only the files actually referenced by WebAssets/www are copied, to keep
// the app bundle (and the resulting .ipa) small. We load the minified
// browser bundle directly (no workers/worklets, see core.useWorkers=false
// in app.js), the Bravura notation font, and the default soundfont.
const filesToCopy = [
  "alphaTab.min.js"
];

for (const file of filesToCopy) {
  fs.copyFileSync(path.join(distDir, file), path.join(destDir, file));
}

function copyDir(name, filter) {
  const src = path.join(distDir, name);
  const dest = path.join(destDir, name);
  if (!fs.existsSync(src)) {
    return;
  }
  fs.mkdirSync(dest, { recursive: true });
  for (const entry of fs.readdirSync(src)) {
    if (filter && !filter(entry)) {
      continue;
    }
    fs.copyFileSync(path.join(src, entry), path.join(dest, entry));
  }
}

copyDir("font", function (name) {
  return !name.toLowerCase().endsWith(".txt");
});

copyDir("soundfont", function (name) {
  return name === "sonivox.sf2";
});

console.log("Copied trimmed alphaTab assets to " + destDir);