import axios from "axios";

const API_PORT = "8000";
const configuredApiUrl = import.meta.env.VITE_API_URL?.trim();
const fallbackHost = ["localhost", "127.0.0.1"].includes(window.location.hostname)
  ? "localhost"
  : window.location.hostname;

export const API_BASE =
  configuredApiUrl || `${window.location.protocol}//${fallbackHost}:${API_PORT}`;

console.log("[API] Backend ->", API_BASE);

const api = axios.create({
  baseURL: API_BASE,
});

export const getAutomationStatus = async () => {
  const { data } = await api.get("/automation/status");
  return data;
};

// Returns { job_id, status } - backend queues the pipeline and returns immediately.
export const startAutomation = async () => {
  const { data } = await api.post("/automation/start");
  return data;
};

export const stopAutomation = async () => {
  const { data } = await api.post("/automation/stop");
  return data;
};

/**
 * Trigger a single reel with an optional explicit topic.
 * If topic is empty/undefined the backend uses the saved niche from Settings.
 * Returns { job_id, status, topic }
 */
export const generateReel = async (topic) => {
  const payload = { topic: topic?.trim() || "" };
  const { data } = await api.post("/automation/generate", payload);
  return data;
};

export const generateBatchReels = async (count) => {
  const { data } = await api.post("/automation/generate-batch", { count });
  return data;
};

export const getReels = async () => {
  const { data } = await api.get("/reels");
  return data;
};

export const getLogs = async () => {
  const { data } = await api.get("/logs");
  return data;
};

export const getSettings = async () => {
  const { data } = await api.get("/settings");
  return data;
};

export const updateSettings = async (payload) => {
  const { data } = await api.post("/settings", payload);
  return data;
};

// Poll a running job for live logs and final status.
export const getJobStatus = async (jobId) => {
  const { data } = await api.get(`/jobs/${jobId}`);
  return data;
};

/**
 * Returns the URL for in-browser <video> streaming of a completed reel.
 * Use this as the `src` of a <video> element.
 */
export const getVideoUrl = (jobId) => `${API_BASE}/jobs/${jobId}/video`;

/**
 * Download a video file that works on iOS Safari.
 *
 * iOS Safari ignores the `download` attribute on cross-origin links.
 * Fetch the file as a Blob, create a same-origin blob URL, then click a
 * temporary download link pointed at that blob URL.
 *
 * @param {string} url - Full URL of the video to download
 * @param {string} filename - Suggested filename, e.g. "reel_20260501.mp4"
 * @param {function} [onProgress] - Optional (loaded, total) callback
 */
export async function blobDownload(url, filename, onProgress) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`Download failed: HTTP ${response.status}`);

  const contentLength = response.headers.get("content-length");
  const total = contentLength ? parseInt(contentLength, 10) : 0;

  const reader = response.body.getReader();
  const chunks = [];
  let loaded = 0;

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    chunks.push(value);
    loaded += value.length;
    if (onProgress && total) onProgress(loaded, total);
  }

  const blob = new Blob(chunks, { type: "video/mp4" });
  const blobUrl = URL.createObjectURL(blob);

  const a = document.createElement("a");
  a.href = blobUrl;
  a.download = filename;
  a.style.display = "none";
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);

  setTimeout(() => URL.revokeObjectURL(blobUrl), 10_000);
}

/**
 * Returns the download URL for a completed reel.
 * Use this as the `href` of an <a download> element.
 */
export const getDownloadUrl = (jobId) => `${API_BASE}/jobs/${jobId}/download`;

/**
 * Fetch the last 5 completed reels from persistent history.
 * Returns { reels: [...] } and never throws.
 */
export const getReelHistory = async () => {
  try {
    const { data } = await api.get("/reels/history");
    return data?.reels ?? [];
  } catch {
    return [];
  }
};
