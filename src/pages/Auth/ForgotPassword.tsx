import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { Check, ChevronLeft, Send } from "lucide-react";
import "./Auth.css";

function ForgotPassword() {
    const [email, setEmail] = useState("");
    const [error, setError] = useState("");
    const [isSubmitted, setIsSubmitted] = useState(false);

    const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        setError("");

        const trimmedEmail = email.trim();

        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
            setError("Вкажіть коректну електронну пошту.");
            return;
        }

        // Тут підключиш запит до бекенду, коли endpoint буде готовий:
        // await api.post("/api/auth/forgot-password", { email: trimmedEmail });
        setEmail(trimmedEmail);
        setIsSubmitted(true);
    };

    return (
        <div className="auth-page">
            <div className="auth-container">
                {/* Ліва темна панель */}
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
                            <div className="auth-promo-meta">Інтерсіті+ · Без пересадок</div>
                            <div className="auth-promo-divider" />
                            <div className="auth-promo-footer">
                                <span>Квитки завжди під рукою</span>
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

                    <p className="auth-brand-footnote">Щодня. По всій Україні.</p>
                </aside>

                {/* Права панель із формою */}
                <main className="auth-form-panel">
                    <div className="auth-form-wrapper auth-form-wrapper--spaced">
                        <Link to="/login" className="auth-back-link">
                            <ChevronLeft size={16} />
                            <span>Назад</span>
                        </Link>

                        <div className="auth-form-content">
                            <div className="auth-heading">
                                <h2>Забули пароль?</h2>
                                <p>
                                    {isSubmitted
                                        ? "Перевірте пошту — туди прийде інструкція для відновлення доступу."
                                        : "Вкажіть електронну пошту, і ми надішлемо посилання для відновлення доступу."}
                                </p>
                            </div>

                            {isSubmitted ? (
                                <div className="auth-success-box" role="status">
                                    <strong>Лист надіслано (демо)</strong>
                                    <p>
                                        Якщо акаунт із поштою <strong>{email}</strong> існує, ми
                                        надіслали на неї посилання для скидання пароля.
                                    </p>
                                    <button
                                        type="button"
                                        className="auth-google-btn"
                                        onClick={() => setIsSubmitted(false)}
                                    >
                                        Вказати іншу пошту
                                    </button>
                                </div>
                            ) : (
                                <form className="auth-form" onSubmit={handleSubmit} noValidate>
                                    <div className="auth-field">
                                        <label htmlFor="forgot-email">Електронна пошта</label>
                                        <input
                                            id="forgot-email"
                                            type="email"
                                            maxLength={100}
                                            autoComplete="email"
                                            placeholder="you@example.com"
                                            value={email}
                                            onChange={(event) => {
                                                setEmail(event.target.value);
                                                if (error) setError("");
                                            }}
                                        />
                                    </div>

                                    {error && (
                                        <p className="auth-error" role="alert">
                                            {error}
                                        </p>
                                    )}

                                    <button type="submit" className="auth-submit-btn">
                                        <span>Надіслати посилання</span>
                                        <Send size={16} strokeWidth={2} />
                                    </button>
                                </form>
                            )}

                            <div className="auth-switch">
                                <span>Згадали пароль?</span>
                                <Link to="/login">Увійти</Link>
                            </div>
                        </div>

                        <p className="auth-security-note">
                            Ваші дані захищені та доступні лише вам.
                        </p>
                    </div>
                </main>
            </div>
        </div>
    );
}

export default ForgotPassword;