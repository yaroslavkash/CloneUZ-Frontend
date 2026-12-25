import axios, {
    type AxiosError,
    type InternalAxiosRequestConfig,
} from "axios";

const TOKEN_KEY = "trainroute:accessToken";

const AUTH_PATHS = [
    "/api/auth/login",
    "/api/auth/register",
    "/api/auth/refresh",
    "/api/auth/logout",
];

interface RetryableRequestConfig extends InternalAxiosRequestConfig {
    _retry?: boolean;
}

const api = axios.create({
    baseURL: import.meta.env.VITE_API_URL,
    headers: {
        "Content-Type": "application/json",
    },
    timeout: 10000,
    withCredentials: true,
});

api.interceptors.request.use((config) => {
    const token = localStorage.getItem(TOKEN_KEY);

    if (token) {
        config.headers.Authorization = `Bearer ${token}`;
    }

    return config;
});

let refreshPromise: Promise<string> | null = null;

const requestNewAccessToken = async (): Promise<string> => {
    const response = await axios.post<{ accessToken: string }>(
        "/api/auth/refresh",
        {},
        {
            baseURL: import.meta.env.VITE_API_URL,
            headers: { "Content-Type": "application/json" },
            timeout: 10000,
            withCredentials: true,
        }
    );

    const newToken = response.data.accessToken;
    if (!newToken) {
        throw new Error("Refresh response did not include accessToken");
    }

    localStorage.setItem(TOKEN_KEY, newToken);
    return newToken;
};

api.interceptors.response.use(
    (response) => response,
    async (error: AxiosError) => {
        const originalRequest = error.config as
            | RetryableRequestConfig
            | undefined;

        if (!originalRequest || error.response?.status !== 401) {
            return Promise.reject(error);
        }

        const isAuthRoute = AUTH_PATHS.some((path) =>
            originalRequest.url?.includes(path)
        );

        if (isAuthRoute || originalRequest._retry) {
            return Promise.reject(error);
        }

        originalRequest._retry = true;

        try {
            if (!refreshPromise) {
                refreshPromise = requestNewAccessToken().finally(() => {
                    refreshPromise = null;
                });
            }

            const newToken = await refreshPromise;
            originalRequest.headers.Authorization = `Bearer ${newToken}`;

            return api(originalRequest);
        } catch (refreshError) {
            localStorage.removeItem(TOKEN_KEY);
            return Promise.reject(refreshError);
        }
    }
);

export default api;