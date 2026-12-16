import axios from "axios";
import { API_BASE_URL } from "./apiBase.js";

const api = axios.create({
    baseURL: API_BASE_URL,
});

// ==========================================
// AUTOMATIC JWT AUTHORIZATION
// ==========================================

api.interceptors.request.use(
    (config) => {

        if (typeof window !== "undefined") {

            const token =
                localStorage.getItem("access_token");

            if (token) {

                config.headers.Authorization =
                    `Bearer ${token}`;

            }

        }

        return config;
    },

    (error) => {
        return Promise.reject(error);
    }
);

export default api;