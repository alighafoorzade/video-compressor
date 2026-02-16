const fs = require("fs");
const path = require("path");

const coreDir = path.join(
  process.cwd(),
  "node_modules",
  "@ffmpeg",
  "core",
  "dist",
  "esm"
);
const outDir = path.join(process.cwd(), "public", "ffmpeg-core");

if (!fs.existsSync(coreDir)) {
  console.warn("copy-ffmpeg-core: @ffmpeg/core not found, skipping.");
  process.exit(0);
}

fs.mkdirSync(outDir, { recursive: true });
for (const name of fs.readdirSync(coreDir)) {
  const src = path.join(coreDir, name);
  if (fs.statSync(src).isFile()) {
    fs.copyFileSync(src, path.join(outDir, name));
  }
}
console.log("copy-ffmpeg-core: copied to public/ffmpeg-core");
