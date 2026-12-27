import axios from "axios";

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL?.trim() || "http://localhost:5000/api";

const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 10000,
  headers: {
    "Content-Type": "application/json",
  },
});

/**
 * Normalizes Axios errors into a clean, user-friendly message and optional validation list.
 */
function extractError(error) {
  if (error.response?.data) {
    const { message, errors } = error.response.data;
    const formatted = new Error(message || "Request failed. Please try again.");
    formatted.status = error.response.status;
    formatted.details = Array.isArray(errors) ? errors : [];
    return formatted;
  }

  if (error.code === "ECONNABORTED") {
    const timeoutErr = new Error(
      "The server took too long to respond. Please check that the backend is running."
    );
    timeoutErr.isNetworkError = true;
    return timeoutErr;
  }

  const networkErr = new Error(
    "Unable to reach the DevTrack backend API. Make sure the server is running on port 5000."
  );
  networkErr.isNetworkError = true;
  return networkErr;
}

export async function checkHealth() {
  try {
    const response = await apiClient.get("/health");
    return response.data;
  } catch (error) {
    throw extractError(error);
  }
}

export async function fetchTasks({ search = "", status = "All", priority = "All" } = {}) {
  try {
    const params = {};
    if (search.trim()) params.search = search.trim();
    if (status && status !== "All") params.status = status;
    if (priority && priority !== "All") params.priority = priority;

    const response = await apiClient.get("/tasks", { params });
    return response.data.data || [];
  } catch (error) {
    throw extractError(error);
  }
}

export async function fetchTaskById(id) {
  try {
    const response = await apiClient.get(`/tasks/${id}`);
    return response.data.data;
  } catch (error) {
    throw extractError(error);
  }
}

export async function fetchTaskStats() {
  try {
    const response = await apiClient.get("/tasks/stats");
    return response.data.data;
  } catch (error) {
    throw extractError(error);
  }
}

export async function createTask(payload) {
  try {
    const response = await apiClient.post("/tasks", payload);
    return response.data;
  } catch (error) {
    throw extractError(error);
  }
}

export async function updateTask(id, payload) {
  try {
    const response = await apiClient.put(`/tasks/${id}`, payload);
    return response.data;
  } catch (error) {
    throw extractError(error);
  }
}

export async function deleteTask(id) {
  try {
    const response = await apiClient.delete(`/tasks/${id}`);
    return response.data;
  } catch (error) {
    throw extractError(error);
  }
}
