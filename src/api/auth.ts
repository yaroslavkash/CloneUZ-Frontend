import api from "./axios";

export interface AuthUser {
    id: string;
    firstName: string;
    lastName: string;
    email: string;
    role?: string;
}

export interface AuthResponse {
    accessToken: string;
    expiresAtUtc: string;
    userId: string;
    email: string;
    firstName: string;
    lastName: string;
    role: string;
    refreshToken: string;
    refreshTokenExpiresAtUtc: string;
}

export interface LoginData {
    email: string;
    password: string;
    rememberMe: boolean;
}

export interface RegisterData {
    firstName: string;
    lastName: string;
    email: string;
    password: string;
}

export interface GoogleLoginData {
    idToken: string;
    rememberMe?: boolean;
}

const saveToken = (token: string) => {
    localStorage.setItem("trainroute:accessToken", token);
};

export const login = async (data: LoginData): Promise<AuthResponse> => {
    const response = await api.post<AuthResponse>("/api/auth/login", data);
    saveToken(response.data.accessToken);
    return response.data;
};

export const loginWithGoogle = async (
    data: GoogleLoginData
): Promise<AuthResponse> => {
    const response = await api.post<AuthResponse>("/api/auth/google", data, {
        withCredentials: true,
    });

    saveToken(response.data.accessToken);

    return response.data;
};

export const register = async (data: RegisterData): Promise<AuthResponse> => {
    const response = await api.post<AuthResponse>("/api/auth/register", data);
    saveToken(response.data.accessToken);
    return response.data;
};

export const getCurrentUser = async (): Promise<AuthUser> => {
    const response = await api.get<AuthUser>("/api/auth/me");
    return response.data;
};

export const refreshToken = async (): Promise<AuthResponse> => {
    const response = await api.post<AuthResponse>("/api/auth/refresh", {});
    saveToken(response.data.accessToken);
    return response.data;
};

export const logout = async (): Promise<void> => {
    try {
        await api.post("/api/auth/logout", {});
    } finally {
        localStorage.removeItem("trainroute:accessToken");
    }
};