import axios from "axios";

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL?.trim() || "http://localhost:5000/api";

const TOKEN_STORAGE_KEY = "devtrack_auth_token";

let unauthorizedHandler = null;

export function getStoredToken() {
  try {
    return window.localStorage.getItem(TOKEN_STORAGE_KEY) || "";
  } catch {
    return "";
  }
}

export function setStoredToken(token) {
  try {
    if (token) {
      window.localStorage.setItem(TOKEN_STORAGE_KEY, token);
    } else {
      window.localStorage.removeItem(TOKEN_STORAGE_KEY);
    }
  } catch {
    // Ignore storage errors (e.g., restricted private mode)
  }
}

export function clearStoredToken() {
  setStoredToken("");
}

export function setUnauthorizedHandler(handler) {
  unauthorizedHandler = handler;
}

const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 10000,
  headers: {
    "Content-Type": "application/json",
  },
});

// Automatically attach the JWT Bearer token to outgoing requests when signed in
apiClient.interceptors.request.use((config) => {
  const token = getStoredToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Automatically notify App when a protected call receives 401 (expired/invalid session)
apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    const requestUrl = error.config?.url || "";
    const isAuthAttempt =
      requestUrl.includes("/auth/login") || requestUrl.includes("/auth/register");

    if (error.response?.status === 401 && !isAuthAttempt && typeof unauthorizedHandler === "function") {
      unauthorizedHandler(error.response?.data?.message || "Session expired. Please sign in again.");
    }
    return Promise.reject(error);
  }
);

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
    "Unable to reach the DevTrack backend API. Make sure the server is running."
  );
  networkErr.isNetworkError = true;
  return networkErr;
}

// ---------- Authentication API ----------

export async function registerUser({ name, email, password }) {
  try {
    const response = await apiClient.post("/auth/register", { name, email, password });
    return response.data;
  } catch (error) {
    throw extractError(error);
  }
}

export async function loginUser({ email, password }) {
  try {
    const response = await apiClient.post("/auth/login", { email, password });
    return response.data;
  } catch (error) {
    throw extractError(error);
  }
}

export async function fetchCurrentUser() {
  try {
    const response = await apiClient.get("/auth/me");
    return response.data.data.user;
  } catch (error) {
    throw extractError(error);
  }
}

// ---------- Health & Tasks API ----------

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

// ---------- Daily Study Timetable API ----------

export async function fetchTimetableSlots({ day = "All" } = {}) {
  try {
    const params = {};
    if (day && day !== "All") params.day = day;
    const response = await apiClient.get("/timetable", { params });
    return response.data.data || [];
  } catch (error) {
    throw extractError(error);
  }
}

export async function createTimetableSlot(payload) {
  try {
    const response = await apiClient.post("/timetable", payload);
    return response.data;
  } catch (error) {
    throw extractError(error);
  }
}

export async function updateTimetableSlot(id, payload) {
  try {
    const response = await apiClient.put(`/timetable/${id}`, payload);
    return response.data;
  } catch (error) {
    throw extractError(error);
  }
}

export async function deleteTimetableSlot(id) {
  try {
    const response = await apiClient.delete(`/timetable/${id}`);
    return response.data;
  } catch (error) {
    throw extractError(error);
  }
}
