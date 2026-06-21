import axios from "axios";

const api = axios.create({
  baseURL: "/api",
  timeout: 60000, // 60s for AI calls
});

// Attach JWT token to every request
api.interceptors.request.use((config) => {
  const token = localStorage.getItem("dd_token");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Handle 401 globally
api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401) {
      localStorage.removeItem("dd_token");
      window.location.href = "/login";
    }
    return Promise.reject(err);
  }
);

export default api;
