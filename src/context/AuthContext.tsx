import {
    createContext,
    useContext,
    useEffect,
    useState,
    type ReactNode,
} from "react";
import axios from "axios";
import {
    type AuthResponse,
    type AuthUser,
    type GoogleLoginData,
    type LoginData,
    type RegisterData,
    getCurrentUser,
    login as loginRequest,
    loginWithGoogle as loginWithGoogleRequest,
    logout as logoutRequest,
    register as registerRequest,
} from "../api/auth";

interface AuthContextType {
    user: AuthUser | null;
    isLoading: boolean;
    isAuthenticated: boolean;
    login: (data: LoginData) => Promise<void>;
    loginWithGoogle: (data: GoogleLoginData) => Promise<void>;
    register: (data: RegisterData) => Promise<void>;
    logout: () => Promise<void>;
    refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const mapAuthResponseToUser = (response: AuthResponse): AuthUser => ({
    id: response.userId,
    firstName: response.firstName,
    lastName: response.lastName,
    email: response.email,
    role: response.role,
});

export function AuthProvider({ children }: { children: ReactNode }) {
    const [user, setUser] = useState<AuthUser | null>(null);
    const [isLoading, setIsLoading] = useState(true);

    const refreshUser = async () => {
        const token = localStorage.getItem("trainroute:accessToken");

        if (!token) {
            setUser(null);
            return;
        }

        try {
            const currentUser = await getCurrentUser();
            setUser(currentUser);
        } catch (error) {
            if (axios.isAxiosError(error) && error.response?.status === 401) {
                localStorage.removeItem("trainroute:accessToken");
                setUser(null);
                return;
            }

            console.error("Помилка запиту /api/auth/me:", error);
            setUser(null);
        }
    };

    const login = async (data: LoginData) => {
        const response = await loginRequest(data);
        setUser(mapAuthResponseToUser(response));
    };

    const loginWithGoogle = async (data: GoogleLoginData) => {
        const response = await loginWithGoogleRequest(data);
        setUser(mapAuthResponseToUser(response));
    };

    const register = async (data: RegisterData) => {
        const response = await registerRequest(data);
        setUser(mapAuthResponseToUser(response));
    };

    const logout = async () => {
        try {
            await logoutRequest();
        } finally {
            setUser(null);
        }
    };

    useEffect(() => {
        refreshUser().finally(() => setIsLoading(false));
    }, []);

    return (
        <AuthContext.Provider
            value={{
                user,
                isLoading,
                isAuthenticated: !!user,
                login,
                loginWithGoogle,
                register,
                logout,
                refreshUser,
            }}
        >
            {children}
        </AuthContext.Provider>
    );
}

export function useAuth() {
    const context = useContext(AuthContext);

    if (!context) {
        throw new Error("useAuth must be used inside AuthProvider");
    }

    return context;
}