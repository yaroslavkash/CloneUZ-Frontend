import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { GoogleLogin, type CredentialResponse } from "@react-oauth/google";
import {
    ArrowLeft,
    ArrowRight,
    ArrowUpRight,
    Check,
    Eye,
    EyeOff,
} from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import "../Auth/Auth.css";

function Login() {
    const navigate = useNavigate();
    const { login: loginUser, loginWithGoogle } = useAuth();

    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [rememberMe, setRememberMe] = useState(false);
    const [showPassword, setShowPassword] = useState(false);
    const [error, setError] = useState("");
    const [isLoading, setIsLoading] = useState(false);

    const handleSubmit = async (event: React.FormEvent) => {
        event.preventDefault();
        setError("");

        if (!email.trim() || !password.trim()) {
            setError("Введіть електронну пошту та пароль.");
            return;
        }

        try {
            setIsLoading(true);

            await loginUser({
                email,
                password,
                rememberMe,
            });

            navigate("/");
        } catch (err: unknown) {
            if (
                typeof err === "object" &&
                err !== null &&
                "response" in err
            ) {
                const response = (
                    err as {
                        response?: {
                            data?: { message?: string; title?: string };
                        };
                    }
                ).response;

                setError(
                    response?.data?.message ||
                    response?.data?.title ||
                    "Неправильна пошта або пароль."
                );
            } else {
                setError("Не вдалося підключитися до сервера.");
            }
        } finally {
            setIsLoading(false);
        }
    };

    const handleGoogleSuccess = async (
        credentialResponse: CredentialResponse
    ) => {
        setError("");

        if (!credentialResponse.credential) {
            setError("Google не повернув токен авторизації.");
            return;
        }

        try {
            setIsLoading(true);

            await loginWithGoogle({
                idToken: credentialResponse.credential,
                rememberMe,
            });

            navigate("/");
        } catch (err: unknown) {
            if (
                typeof err === "object" &&
                err !== null &&
                "response" in err
            ) {
                const response = (
                    err as {
                        response?: {
                            data?: { message?: string; title?: string };
                        };
                    }
                ).response;

                setError(
                    response?.data?.message ||
                    response?.data?.title ||
                    "Не вдалося увійти через Google."
                );
            } else {
                setError("Не вдалося підключитися до сервера.");
            }
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="auth-page">
            <div className="auth-container">
                <aside className="auth-brand-panel">
                    <div className="auth-brand-top">
                        <Link to="/" className="auth-logo">
                            <img
                                src="/images/newlogo/logoyellow.svg"
                                alt="Strimko"
                                className="auth-logo-img"
                            />
                        </Link>

                        <span className="auth-eyebrow">
                            БЛИЖЧЕ ДО МІСТ. БЛИЖЧЕ ДО СВОЇХ.
                        </span>
                        <h1>
                            Один акаунт.
                            <br />
                            Безліч подорожей.
                        </h1>
                        <p className="auth-brand-desc">
                            Зберігайте квитки, плануйте маршрути та повертайтеся до улюблених
                            місць.
                        </p>

                        <Link to="/search?from=1&to=2" className="auth-promo-card">
                            <span className="auth-promo-label">ВАША НАСТУПНА ІСТОРІЯ</span>
                            <div className="auth-promo-route">Київ → Львів</div>
                            <div className="auth-promo-meta">
                                Інтерсіті+ · Без пересадок
                            </div>
                            <div className="auth-promo-divider" />
                            <div className="auth-promo-footer">
                                <span>Квитки завжди під рукою</span>
                                <ArrowUpRight size={18} strokeWidth={2} />
                            </div>
                        </Link>

                        <ul className="auth-features">
                            <li>
                                <Check size={16} strokeWidth={2.5} />
                                <span>Усі квитки в одному місці</span>
                            </li>
                            <li>
                                <Check size={16} strokeWidth={2.5} />
                                <span>Швидке оформлення без зайвих полів</span>
                            </li>
                            <li>
                                <Check size={16} strokeWidth={2.5} />
                                <span>Історія ваших маршрутів</span>
                            </li>
                        </ul>
                    </div>

                    <p className="auth-brand-footnote">
                        Щодня. По всій Україні.
                    </p>
                </aside>

                <main className="auth-form-panel">
                    <div className="auth-form-wrapper">
                        <Link to="/" className="auth-back-link">
                            <ArrowLeft size={15} />
                            <span>На головну</span>
                        </Link>

                        <div className="auth-heading">
                            <h2>З поверненням!</h2>
                            <p>Увійдіть, щоб продовжити свою подорож.</p>
                        </div>

                        <form className="auth-form" onSubmit={handleSubmit} noValidate>
                            <div className="auth-field">
                                <label htmlFor="login-email">
                                    Електронна пошта
                                </label>
                                <input
                                    id="login-email"
                                    type="email"
                                    placeholder="you@example.com"
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                />
                            </div>

                            <div className="auth-field">
                                <label htmlFor="login-password">Пароль</label>
                                <div className="auth-password-wrap">
                                    <input
                                        id="login-password"
                                        type={showPassword ? "text" : "password"}
                                        placeholder="Введіть пароль"
                                        value={password}
                                        onChange={(e) => setPassword(e.target.value)}
                                    />
                                    <button
                                        type="button"
                                        className="auth-eye-btn"
                                        onClick={() =>
                                            setShowPassword((prev) => !prev)
                                        }
                                        aria-label={
                                            showPassword
                                                ? "Сховати пароль"
                                                : "Показати пароль"
                                        }
                                    >
                                        {showPassword
                                            ? <EyeOff size={18} />
                                            : <Eye size={18} />}
                                    </button>
                                </div>
                            </div>

                            <div className="auth-options-row">
                                <label className="auth-checkbox auth-checkbox--inline">
                                    <input
                                        type="checkbox"
                                        checked={rememberMe}
                                        onChange={(e) =>
                                            setRememberMe(e.target.checked)
                                        }
                                    />
                                    <span>Запам’ятати мене</span>
                                </label>

                                <Link
                                    to="/forgot-password"
                                    className="auth-forgot-link"
                                >
                                    Забули пароль?
                                </Link>
                            </div>

                            {error && (
                                <p className="auth-error">{error}</p>
                            )}

                            <button
                                type="submit"
                                className="auth-submit-btn"
                                disabled={isLoading}
                            >
                                <span>
                                    {isLoading ? "Входимо..." : "Увійти"}
                                </span>
                                {!isLoading && (
                                    <ArrowRight size={17} strokeWidth={2.2} />
                                )}
                            </button>

                            <div className="auth-divider">або</div>

                            <div style={{ display: "flex", justifyContent: "center" }}>
                                <GoogleLogin
                                    onSuccess={handleGoogleSuccess}
                                    onError={() =>
                                        setError("Не вдалося виконати вхід через Google.")
                                    }
                                    text="continue_with"
                                    shape="rectangular"
                                    size="large"
                                    width="360"
                                />
                            </div>
                        </form>

                        <div className="auth-switch">
                            <span>Ще не маєте акаунта?</span>
                            <Link to="/register">Створити акаунт</Link>
                        </div>
                    </div>
                </main>
            </div>
        </div>
    );
}

export default Login;