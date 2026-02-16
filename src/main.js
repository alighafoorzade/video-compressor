import { FFmpeg } from "@ffmpeg/ffmpeg";
import { fetchFile } from "@ffmpeg/util";

// Serve core from same origin to avoid CORS (files copied to public/ffmpeg-core by postinstall)
const BASE_URL = import.meta.env.BASE_URL + "ffmpeg-core";

const ffmpeg = new FFmpeg();

const fileInput = document.getElementById("fileInput");
const dropzone = document.getElementById("dropzone");
const fileName = document.getElementById("fileName");
const optionsCard = document.getElementById("optionsCard");
const qualitySelect = document.getElementById("quality");
const formatSelect = document.getElementById("format");
const compressBtn = document.getElementById("compressBtn");
const clearBtn = document.getElementById("clearBtn");
const progressCard = document.getElementById("progressCard");
const progressFill = document.getElementById("progressFill");
const progressText = document.getElementById("progressText");
const progressLog = document.getElementById("progressLog");
const resultCard = document.getElementById("resultCard");
const resultStats = document.getElementById("resultStats");
const downloadBtn = document.getElementById("downloadBtn");
const compressAnotherBtn = document.getElementById("compressAnotherBtn");
const loadCard = document.getElementById("loadCard");
const loadFfmpegBtn = document.getElementById("loadFfmpegBtn");
const loadStatus = document.getElementById("loadStatus");

let selectedFile = null;
let ffmpegLoaded = false;

const OUTPUT_MP4 = "output.mp4";
const OUTPUT_WEBM = "output.webm";

function formatBytes(bytes) {
  if (bytes === 0) return "0 B";
  const k = 1024;
  const sizes = ["B", "KB", "MB", "GB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${(bytes / Math.pow(k, i)).toFixed(2)} ${sizes[i]}`;
}

function getExtension(filename) {
  const i = filename.lastIndexOf(".");
  return i >= 0 ? filename.slice(i) : "";
}

async function loadFFmpeg() {
  loadFfmpegBtn.disabled = true;
  loadStatus.textContent = "Loading FFmpeg…";
  loadStatus.classList.remove("error", "success");
  try {
    const coreURL = new URL(`${BASE_URL}/ffmpeg-core.js`, window.location.origin).href;
    const wasmURL = new URL(`${BASE_URL}/ffmpeg-core.wasm`, window.location.origin).href;
    await ffmpeg.load({ coreURL, wasmURL });
    ffmpegLoaded = true;
    loadStatus.textContent = "Ready. You can compress videos now.";
    loadStatus.classList.add("success");
    loadFfmpegBtn.hidden = true;
    if (selectedFile) compressBtn.disabled = false;
  } catch (e) {
    loadStatus.textContent = `Failed to load: ${e.message}`;
    loadStatus.classList.add("error");
    loadFfmpegBtn.disabled = false;
  }
}

function showOptions() {
  optionsCard.hidden = false;
  compressBtn.disabled = !ffmpegLoaded;
}

function showProgress() {
  progressCard.hidden = false;
  progressFill.style.width = "0%";
  progressText.textContent = "0%";
  progressLog.textContent = "";
  progressLog.classList.remove("error");
  progressCard.querySelector("[role=progressbar]").setAttribute("aria-valuenow", 0);
}

function updateProgress(percent, logLine = "") {
  const p = Math.min(100, Math.max(0, percent));
  progressFill.style.width = `${p}%`;
  progressText.textContent = `${Math.round(p)}%`;
  progressCard.querySelector("[role=progressbar]").setAttribute("aria-valuenow", p);
  if (logLine) progressLog.textContent = logLine;
}

function showResult(blob, originalSize, compressedSize, outputName) {
  progressCard.hidden = true;
  resultCard.hidden = false;
  const saved = ((1 - compressedSize / originalSize) * 100).toFixed(1);
  resultStats.innerHTML = `
    Original: <strong>${formatBytes(originalSize)}</strong><br>
    Compressed: <strong>${formatBytes(compressedSize)}</strong><br>
    Saved: <strong>${saved}%</strong>
  `;
  downloadBtn.href = URL.createObjectURL(blob);
  downloadBtn.download = outputName;
}

function hideResult() {
  if (downloadBtn.href) URL.revokeObjectURL(downloadBtn.href);
  downloadBtn.href = "";
  downloadBtn.download = "";
  resultCard.hidden = true;
}

function getOutputName() {
  const base = selectedFile.name.replace(/\.[^.]+$/, "");
  const format = formatSelect.value;
  return `${base}_compressed.${format}`;
}

function getInputName() {
  const ext = getExtension(selectedFile.name);
  return "input" + (ext || ".mp4");
}

function getFFmpegArgs(inputName) {
  const quality = qualitySelect.value;
  const format = formatSelect.value;
  const crf = quality === "high" ? 23 : quality === "medium" ? 28 : 33;
  if (format === "mp4") {
    return [
      "-i", inputName,
      "-c:v", "libx264",
      "-crf", String(crf),
      "-preset", "medium",
      "-c:a", "aac",
      "-b:a", "128k",
      "-movflags", "+faststart",
      OUTPUT_MP4,
    ];
  }
  return [
    "-i", inputName,
    "-c:v", "libvpx-vp9",
    "-crf", String(crf + 10),
    "-b:v", "0",
    "-c:a", "libopus",
    "-b:a", "96k",
    OUTPUT_WEBM,
  ];
}

async function compress() {
  if (!selectedFile || !ffmpegLoaded) return;
  const outputName = getOutputName();
  const outputFile = formatSelect.value === "mp4" ? OUTPUT_MP4 : OUTPUT_WEBM;
  const originalSize = selectedFile.size;

  showProgress();
  compressBtn.disabled = true;

  ffmpeg.on("progress", ({ progress, time }) => {
    const p = progress >= 0 ? progress * 100 : 0;
    updateProgress(p, time !== undefined ? `Time: ${(time / 1e6).toFixed(1)}s` : "");
  });
  ffmpeg.on("log", ({ message }) => {
    progressLog.textContent = message.trim().split("\n").pop() || progressLog.textContent;
  });

  try {
    const inputName = getInputName();
    await ffmpeg.writeFile(inputName, await fetchFile(selectedFile));
    const args = getFFmpegArgs(inputName);
    await ffmpeg.exec(args);

    const data = await ffmpeg.readFile(outputFile);
    const blob = new Blob([data.buffer], { type: formatSelect.value === "mp4" ? "video/mp4" : "video/webm" });
    const compressedSize = blob.size;

    try {
      await ffmpeg.deleteFile(inputName);
      await ffmpeg.deleteFile(outputFile);
    } catch (_) {}

    showResult(blob, originalSize, compressedSize, outputName);
  } catch (e) {
    updateProgress(0);
    progressLog.textContent = `Error: ${e.message}`;
    progressLog.classList.add("error");
  } finally {
    compressBtn.disabled = false;
    ffmpeg.off("progress");
    ffmpeg.off("log");
  }
}

function clearFile() {
  selectedFile = null;
  fileInput.value = "";
  fileName.textContent = "";
  fileName.classList.remove("has-file");
  optionsCard.hidden = true;
  hideResult();
}

dropzone.addEventListener("click", () => fileInput.click());
dropzone.addEventListener("dragover", (e) => {
  e.preventDefault();
  dropzone.style.borderColor = "var(--accent)";
});
dropzone.addEventListener("dragleave", () => {
  dropzone.style.borderColor = "";
});
dropzone.addEventListener("drop", (e) => {
  e.preventDefault();
  dropzone.style.borderColor = "";
  const file = e.dataTransfer?.files?.[0];
  if (file?.type.startsWith("video/")) {
    selectedFile = file;
    fileName.textContent = file.name;
    fileName.classList.add("has-file");
    showOptions();
  }
});

fileInput.addEventListener("change", () => {
  const file = fileInput.files?.[0];
  if (file) {
    selectedFile = file;
    fileName.textContent = file.name;
    fileName.classList.add("has-file");
    showOptions();
  }
});

compressBtn.addEventListener("click", compress);
clearBtn.addEventListener("click", clearFile);
loadFfmpegBtn.addEventListener("click", loadFFmpeg);
compressAnotherBtn.addEventListener("click", () => {
  hideResult();
  clearFile();
});
