const fs = require("fs");
const path = require("path");

const pkgDir = path.join(__dirname, "..", "node_modules", "@coderline", "alphatab");
const destDir = path.join(__dirname, "..", "WebAssets", "www", "vendor", "alphaTab");

function copyRecursive(src, dest) {
  if (!fs.existsSync(src)) {
    return;
  }
  const stat = fs.statSync(src);
  if (stat.isDirectory()) {
    fs.mkdirSync(dest, { recursive: true });
    for (const entry of fs.readdirSync(src)) {
      copyRecursive(path.join(src, entry), path.join(dest, entry));
    }
  } else {
    fs.copyFileSync(src, dest);
  }
}

if (!fs.existsSync(pkgDir)) {
  console.error("alphaTab package not found at " + pkgDir + ". Run npm install first.");
  process.exit(1);
}

fs.rmSync(destDir, { recursive: true, force: true });
fs.mkdirSync(destDir, { recursive: true });

// NOTE: exact dist layout is verified/adjusted in the next step once the
// package is actually installed and inspected.
copyRecursive(path.join(pkgDir, "dist"), destDir);

console.log("Copied alphaTab assets to " + destDir);
