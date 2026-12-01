import axios from "axios";

// Production build is served by the API itself, so the same-origin "/api" works.
export const API_URL = (
  import.meta.env.VITE_API_URL || (import.meta.env.PROD ? "/api" : "http://localhost:5000/api")
).replace(/\/$/, "");
// Origin of the API, used to build URLs for locally stored images
export const API_ORIGIN = API_URL.replace(/\/api$/, "");

export const api = axios.create({
  baseURL: API_URL,
  withCredentials: true,
  timeout: 30000,
});

let onUnauthorized = () => {};
export const setUnauthorizedHandler = (fn) => {
  onUnauthorized = fn;
};

api.interceptors.response.use(
  (res) => res,
  (error) => {
    const status = error.response?.status;
    const message =
      error.response?.data?.message ||
      (error.code === "ECONNABORTED"
        ? "The server is taking too long. Please try again."
        : !error.response
          ? "Can't reach the server. Check your connection."
          : "Something went wrong");
    // Session expired / logged out elsewhere: clear local auth state
    if (status === 401 && !error.config?.url?.startsWith("/auth/login")) onUnauthorized();
    const err = new Error(message);
    err.status = status;
    err.errors = error.response?.data?.errors;
    return Promise.reject(err);
  },
);

/** Calls the API and returns just the response body. */
export const get = (url, params) => api.get(url, { params }).then((r) => r.data);
export const post = (url, body) => api.post(url, body).then((r) => r.data);
export const put = (url, body) => api.put(url, body).then((r) => r.data);
export const patch = (url, body) => api.patch(url, body).then((r) => r.data);
export const del = (url) => api.delete(url).then((r) => r.data);
