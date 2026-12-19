import axios from "axios";

export const API_URL = (import.meta.env.VITE_API_URL || "http://localhost:8000").replace(/\/+$/, "");

const api = axios.create({
  baseURL: `${API_URL}/api`,
  timeout: 60000,
});

export function resolveMediaUrl(url) {
  if (!url) return "";
  if (url.startsWith("http://") || url.startsWith("https://")) {
    return url;
  }
  return `${API_URL}${url.startsWith("/") ? "" : "/"}${url}`;
}

export async function checkHealth() {
  const { data } = await api.get("/health/");
  return data;
}

export async function listMeetings(query = "") {
  const params = query.trim() ? { q: query.trim() } : {};
  const { data } = await api.get("/meetings/", { params });
  return data;
}

export async function getMeeting(meetingId) {
  const { data } = await api.get(`/meetings/${meetingId}/`);
  return data;
}

export async function createMeeting(payload) {
  const { data } = await api.post("/meetings/", payload);
  return data;
}

export async function updateMeeting(meetingId, payload) {
  const { data } = await api.patch(`/meetings/${meetingId}/`, payload);
  return data;
}

export async function deleteMeeting(meetingId) {
  await api.delete(`/meetings/${meetingId}/`);
}

export async function uploadMeetingAudio(meetingId, file) {
  const formData = new FormData();
  formData.append("file", file);
  const { data } = await api.post(`/meetings/${meetingId}/audio/`, formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return data;
}

export async function transcribeMeetingAudio(meetingId) {
  const { data } = await api.post(`/meetings/${meetingId}/transcribe/`);
  return data;
}

export async function generateMeetingNotes(meetingId) {
  const { data } = await api.post(`/meetings/${meetingId}/generate-notes/`);
  return data;
}

export async function createTask(meetingId, payload) {
  const { data } = await api.post(`/meetings/${meetingId}/tasks/`, payload);
  return data;
}

export async function updateTask(taskId, payload) {
  const { data } = await api.patch(`/tasks/${taskId}/`, payload);
  return data;
}

export async function deleteTask(taskId) {
  await api.delete(`/tasks/${taskId}/`);
}

export default api;
