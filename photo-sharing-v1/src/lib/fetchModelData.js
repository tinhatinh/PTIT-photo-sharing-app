const TOKEN_STORAGE_KEY = "photo_sharing_auth_token";

/**
 * Resolve backend API base URL.
 * Supports REACT_APP_API_URL, local development (localhost:8081),
 * and GitHub Codespaces forwarded port URLs automatically.
 */
function resolveApiBase() {
  if (process.env.REACT_APP_API_URL) {
    return process.env.REACT_APP_API_URL.replace(/\/+$/, "");
  }

  if (typeof window !== "undefined" && window.location) {
    const { protocol, hostname } = window.location;
    // GitHub Codespaces pattern: <name>-3000.app.github.dev -> <name>-8081.app.github.dev
    if (hostname.endsWith(".app.github.dev") && hostname.includes("-3000.")) {
      return `${protocol}//${hostname.replace("-3000.", "-8081.")}`;
    }
  }

  return "http://localhost:8081";
}

export const API_BASE = resolveApiBase();

let unauthorizedHandler = null;

export function setUnauthorizedHandler(handler) {
  unauthorizedHandler = handler;
}

export function getAuthToken() {
  try {
    return window.sessionStorage.getItem(TOKEN_STORAGE_KEY);
  } catch (error) {
    return null;
  }
}

export function setAuthToken(token) {
  try {
    if (token) {
      window.sessionStorage.setItem(TOKEN_STORAGE_KEY, token);
    } else {
      window.sessionStorage.removeItem(TOKEN_STORAGE_KEY);
    }
  } catch (error) {
    // Ignore storage errors in restricted environments.
  }
}

export function clearAuthToken() {
  setAuthToken(null);
}

export function getImageUrl(fileName) {
  if (!fileName) {
    return "";
  }
  return `${API_BASE}/images/${encodeURIComponent(fileName)}`;
}

function buildAuthHeaders(extraHeaders = {}) {
  const headers = { ...extraHeaders };
  const token = getAuthToken();
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  return headers;
}

async function parseErrorMessage(response) {
  const contentType = response.headers.get("content-type") || "";
  try {
    if (contentType.includes("application/json")) {
      const data = await response.json();
      return data.message || data.error || JSON.stringify(data);
    }
    const text = await response.text();
    return text || `Request failed with status ${response.status}`;
  } catch (error) {
    return `Request failed with status ${response.status}`;
  }
}

/**
 * fetchModel - Fetch a model from the web server via HTTP GET.
 *
 * @param {string} url  API path (e.g. "/user/list", "/user/:id", "/photosOfUser/:id")
 * @returns {Promise<any>} Parsed JSON response from the backend server.
 */
async function fetchModel(url) {
  const normalizedUrl = url.startsWith("http")
    ? url
    : `${API_BASE}${url.startsWith("/") ? url : `/${url}`}`;

  const response = await fetch(normalizedUrl, {
    method: "GET",
    credentials: "include",
    headers: buildAuthHeaders({
      Accept: "application/json",
    }),
  });

  if (response.status === 401) {
    if (unauthorizedHandler && !url.includes("/admin/session")) {
      unauthorizedHandler();
    }
    const err = new Error(await parseErrorMessage(response));
    err.status = 401;
    throw err;
  }

  if (!response.ok) {
    const err = new Error(await parseErrorMessage(response));
    err.status = response.status;
    throw err;
  }

  return response.json();
}

/**
 * apiPost - Issue an HTTP POST request with a JSON body.
 */
export async function apiPost(url, body = {}) {
  const normalizedUrl = url.startsWith("http")
    ? url
    : `${API_BASE}${url.startsWith("/") ? url : `/${url}`}`;

  const response = await fetch(normalizedUrl, {
    method: "POST",
    credentials: "include",
    headers: buildAuthHeaders({
      "Content-Type": "application/json",
      Accept: "application/json",
    }),
    body: JSON.stringify(body),
  });

  if (response.status === 401 && unauthorizedHandler) {
    unauthorizedHandler();
  }

  if (!response.ok) {
    const err = new Error(await parseErrorMessage(response));
    err.status = response.status;
    throw err;
  }

  const contentType = response.headers.get("content-type") || "";
  if (contentType.includes("application/json")) {
    return response.json();
  }
  return response.text();
}

/**
 * apiUpload - Issue a multipart/form-data HTTP POST request for file uploads.
 */
export async function apiUpload(url, formData) {
  const normalizedUrl = url.startsWith("http")
    ? url
    : `${API_BASE}${url.startsWith("/") ? url : `/${url}`}`;

  const response = await fetch(normalizedUrl, {
    method: "POST",
    credentials: "include",
    headers: buildAuthHeaders(),
    body: formData,
  });

  if (response.status === 401 && unauthorizedHandler) {
    unauthorizedHandler();
  }

  if (!response.ok) {
    const err = new Error(await parseErrorMessage(response));
    err.status = response.status;
    throw err;
  }

  return response.json();
}

export default fetchModel;
