const API_ENDPOINT = "https://ascension-riches-selected.ngrok-free.dev/predict";

const uploadInput = document.getElementById("audio-file-input");
const uploadZone = document.getElementById("upload-zone");
const audioPreview = document.getElementById("audio-preview");
const audioPlayer = document.getElementById("audio-player");
const audioFileName = document.getElementById("audio-file-name");
const audioFileSize = document.getElementById("audio-file-size");
const btnDetect = document.getElementById("btn-detect");
const btnChangeFile = document.getElementById("btn-change-file");
const btnReset = document.getElementById("btn-reset");
const detectLoading = document.getElementById("detect-loading");
const detectResult = document.getElementById("detect-result");
const resultStatusText = document.querySelector(".result-status-text");
const resultStatusTitle = document.querySelector(".result-status-title");

// Elemen UI lama (Emotional & Cognitive) disesuaikan dengan Output Kelas Audio
const cognitiveLabelEl = document.getElementById("result-cognitive-label");
const cognitiveSubEl = document.getElementById("result-cognitive-sub");
const cognitivePctEl = document.getElementById("result-cognitive-pct");
const barCognitive = document.getElementById("bar-cognitive");
const cognitiveLevelsEl = document.getElementById("cognitive-levels");

let selectedFile = null;
let objectUrl = null;

function formatFileSize(bytes) {
  if (!bytes) return "0 KB";
  const sizes = ["Bytes", "KB", "MB", "GB"];
  const i = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), sizes.length - 1);
  return `${(bytes / Math.pow(1024, i)).toFixed(i === 0 ? 0 : 1)} ${sizes[i]}`;
}

function showPreview(file) {
  if (!file) return;
  if (objectUrl) URL.revokeObjectURL(objectUrl);
  objectUrl = URL.createObjectURL(file);
  audioPlayer.src = objectUrl;
  audioFileName.textContent = file.name;
  audioFileSize.textContent = formatFileSize(file.size);
  audioPreview.style.display = "block";
  uploadZone.style.display = "none";
}

function showUploadState() {
  audioPreview.style.display = "none";
  uploadZone.style.display = "block";
  if (objectUrl) URL.revokeObjectURL(objectUrl);
  objectUrl = null;
  audioPlayer.removeAttribute("src");
  audioPlayer.load();
  audioFileName.textContent = "file.wav";
  audioFileSize.textContent = "0 KB";
  uploadInput.value = "";
  selectedFile = null;
}

function setLoading(active) {
  detectLoading.style.display = active ? "block" : "none";
  detectResult.style.display = active ? "none" : "block";
}

function renderLevelBadges(container, level) {
  const normalized = String(level || "unknown").toLowerCase();
  const label =
    normalized.includes("high") || normalized.includes("tinggi") || normalized.includes("severe") || normalized.includes("2")
      ? "High"
      : normalized.includes("medium") || normalized.includes("sedang") || normalized.includes("moderate") || normalized.includes("1")
        ? "Medium"
        : normalized.includes("low") || normalized.includes("rendah") || normalized.includes("minor") || normalized.includes("0")
          ? "Low"
          : "Unknown";

  const badges = [
    { text: "Low", active: label === "Low" },
    { text: "Medium", active: label === "Medium" },
    { text: "High", active: label === "High" },
  ];

  container.innerHTML = badges
    .map(
      (item) => `
    <span style="padding:0.35rem 0.7rem; border-radius:999px; font-size:0.72rem; font-weight:600; ${item.active ? "background:rgba(59,130,246,0.18); color:#60a5fa; border:1px solid rgba(59,130,246,0.3);" : "background:rgba(148,163,184,0.14); color:#94a3b8; border:1px solid rgba(148,163,184,0.2);"}">${item.text}</span>
  `,
    )
    .join("");
}

// MAPPING UTAMA KE BACKEND AUDIO
function updateResult(payload) {
  if (!payload || payload.success === false) {
    throw new Error(payload?.error || "Gagal melakukan klasifikasi audio.");
  }

  const numericLabel = payload?.label ?? "Unknown";
  const confidenceRaw = payload?.confidence ?? 0;
  const classLabels = ["Low", "Medium", "High"];
  const stringLabel = typeof numericLabel === 'number' ? (classLabels[numericLabel] || "Unknown") : String(numericLabel);
  const confidencePct = confidenceRaw > 1 ? Math.round(confidenceRaw) : Math.round(Number(confidenceRaw) * 100);

  cognitiveLabelEl.textContent = stringLabel;
  cognitiveSubEl.textContent = "Single-output model";
  cognitivePctEl.textContent = `${confidencePct}%`;
  barCognitive.style.width = `${confidencePct}%`;
  renderLevelBadges(cognitiveLevelsEl, stringLabel);

  resultStatusText.textContent = "Deteksi Selesai";
  resultStatusTitle.textContent = "Hasil analisis tingkat kelelahan via suara";

  try {
    let debugEl = document.getElementById('debug-response');
    if (!debugEl) {
      debugEl = document.createElement('pre');
      debugEl.id = 'debug-response';
      debugEl.style.cssText = 'margin-top:1rem; background:#0b1220; color:#cbd5e1; padding:12px; border-radius:8px; overflow:auto; max-height:220px; font-size:12px; white-space:pre-wrap;';
      detectResult.appendChild(debugEl);
    }
    debugEl.textContent = JSON.stringify(payload, null, 2);
  } catch (e) {
    console.warn('Gagal menampilkan debug response', e);
  }
}

async function sendAudioToApi(file) {
  const formData = new FormData();
  // Menggunakan key 'file' agar dibaca oleh `request.files['file']` di Flask
  formData.append("file", file, file.name);

  const response = await fetch(API_ENDPOINT, {
    method: "POST",
    body: formData, 
  });

  const contentType = response.headers.get("content-type") || "";
  if (!contentType.includes("application/json")) {
    const text = await response.text();
    throw new Error(text || "Respons server bukan JSON");
  }

  return response.json();
}

async function handleDetect() {
  if (!selectedFile) {
    alert("Pilih file audio terlebih dahulu.");
    return;
  }

  setLoading(true);

  try {
    const data = await sendAudioToApi(selectedFile);
    console.log("Struktur JSON Server:", data);
    updateResult(data);
    setLoading(false);
  } catch (error) {
    console.error(error);
    resultStatusText.textContent = "Gagal menghubungi server";
    resultStatusTitle.textContent = error.message || "Coba cek koneksi atau endpoint ngrok Anda.";
    
    // Reset state jika error
    cognitiveLabelEl.textContent = "Error";
    cognitiveSubEl.textContent = "Tingkat: Error";
    cognitivePctEl.textContent = "0%";
    barCognitive.style.width = "0%";
    setLoading(false);
  }
}

// Event Listeners
uploadInput?.addEventListener("change", (event) => {
  const file = event.target.files?.[0];
  if (!file) return;
  selectedFile = file;
  showPreview(file);
});

btnDetect?.addEventListener("click", handleDetect);
btnChangeFile?.addEventListener("click", () => uploadInput?.click());
btnReset?.addEventListener("click", () => {
  showUploadState();
  detectResult.style.display = "none";
});

uploadZone?.addEventListener("click", () => uploadInput?.click());

["dragenter", "dragover"].forEach((eventName) => {
  uploadZone?.addEventListener(eventName, (event) => {
    event.preventDefault();
    uploadZone.classList.add("dragover");
  });
});

["dragleave", "dragend", "drop"].forEach((eventName) => {
  uploadZone?.addEventListener(eventName, (event) => {
    event.preventDefault();
    uploadZone.classList.remove("dragover");
  });
});

uploadZone?.addEventListener("drop", (event) => {
  const file = event.dataTransfer?.files?.[0];
  if (!file) return;
  selectedFile = file;
  showPreview(file);
});

showUploadState();