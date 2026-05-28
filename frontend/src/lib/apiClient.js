import axios from "axios";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
export const API = `${BACKEND_URL}/api`;

export const api = axios.create({
  baseURL: API,
});

// Settings
export const getSettings = () => api.get("/settings").then((r) => r.data);
export const updateSettings = (data) => api.put("/settings", data).then((r) => r.data);
export const uploadImage = (data) => api.post("/settings/upload", data).then((r) => r.data);

// Dates
export const calculateDates = (final_date) =>
  api.post("/calculate-dates", { final_date }).then((r) => r.data);

// AI
export const generateStakeholders = (data) =>
  api.post("/ai/stakeholders", data).then((r) => r.data);
export const generateDraft = (data) => api.post("/ai/draft", data).then((r) => r.data);

// Documents
export const listDocuments = (params = {}) =>
  api.get("/documents", { params }).then((r) => r.data);
export const getDocument = (id) => api.get(`/documents/${id}`).then((r) => r.data);
export const createDocument = (data) => api.post("/documents", data).then((r) => r.data);
export const updateDocument = (id, data) =>
  api.put(`/documents/${id}`, data).then((r) => r.data);
export const deleteDocument = (id) => api.delete(`/documents/${id}`).then((r) => r.data);
export const duplicateDocument = (id) =>
  api.post(`/documents/${id}/duplicate`).then((r) => r.data);
export const getNextNumber = (type) =>
  api.get(`/documents/next-number/${type}`).then((r) => r.data);

// Templates
export const listTemplates = (params = {}) =>
  api.get("/templates", { params }).then((r) => r.data);
export const createTemplate = (data) => api.post("/templates", data).then((r) => r.data);
export const deleteTemplate = (id) => api.delete(`/templates/${id}`).then((r) => r.data);
