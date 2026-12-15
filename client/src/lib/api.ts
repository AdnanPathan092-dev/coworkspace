
import axios from "axios";

const API_BASE_URL = (
    process.env.NEXT_PUBLIC_API_URL ||
    "http://localhost:5000/api"
).replace(/\/+$/, "");

// Ensure the backend URL contains /api exactly once.
const normalizedBaseURL = API_BASE_URL.endsWith("/api")
    ? API_BASE_URL
    : `${API_BASE_URL}/api`;

const api = axios.create({
    baseURL: normalizedBaseURL,
});

// Attach authentication token to requests.
api.interceptors.request.use((config) => {
    if (typeof window !== "undefined") {
        const token = localStorage.getItem("token");

        if (token) {
            config.headers.Authorization = `Bearer ${token}`;
        }
    }

    return config;
});

// Handle authentication errors.
api.interceptors.response.use(
    (response) => response,
    (error) => {
        if (
            error.response?.status === 401 &&
            typeof window !== "undefined"
        ) {
            localStorage.removeItem("token");
            localStorage.removeItem("user");

            if (window.location.pathname !== "/login") {
                window.location.href = "/login";
            }
        }

        return Promise.reject(error);
    }
);

export default api;
