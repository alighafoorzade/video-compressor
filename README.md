# Video Compressor

Compress videos entirely in your browser. No server, no uploads, and no software to install on your system — everything runs client-side using FFmpeg compiled to WebAssembly.

## How to run

1. Install dependencies: `npm install`
2. Start the dev server: `npm run dev`
3. Open the URL shown (usually http://localhost:5173) in your browser.

## Usage

1. Click **Load FFmpeg** once. This downloads the FFmpeg WebAssembly core (~31 MB) and keeps it in memory for the session.
2. Choose a video (or drag and drop) — MP4, WebM, MOV, etc.
3. Pick **Quality** (High / Medium / Low) and **Output format** (MP4 or WebM).
4. Click **Compress video** and wait. Progress is shown in the browser.
5. When done, click **Download compressed video**.

Your video is never sent to any server; compression runs locally in the browser.

## Build for production

- `npm run build` — outputs to `dist/`
- `npm run preview` — serve the built app locally

## Tech

- [FFmpeg.wasm](https://github.com/ffmpegwasm/ffmpeg.wasm) — FFmpeg in the browser via WebAssembly  
- [Vite](https://vitejs.dev/) — dev server and build
