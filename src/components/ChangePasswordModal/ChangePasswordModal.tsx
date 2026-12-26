import { useState, type SyntheticEvent } from "react";
import { useNavigate } from "react-router-dom";
import { X } from "lucide-react";
import "./ChangePasswordModal.css";

interface ChangePasswordModalProps {
    isOpen: boolean;
    onClose: () => void;
    forgotPasswordPath?: string;
    onSubmit?: (data: {
        currentPassword: string;
        newPassword: string;
    }) => Promise<void> | void;
}

function ChangePasswordModal({
    isOpen,
    onClose,
    forgotPasswordPath = "/forgot-password",
    onSubmit,
}: ChangePasswordModalProps) {
    const navigate = useNavigate();

    const [currentPassword, setCurrentPassword] = useState("");
    const [newPassword, setNewPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");
    const [error, setError] = useState<string | null>(null);
    const [success, setSuccess] = useState(false);
    const [submitting, setSubmitting] = useState(false);

    if (!isOpen) return null;

    const resetAndClose = () => {
        setCurrentPassword("");
        setNewPassword("");
        setConfirmPassword("");
        setError(null);
        setSuccess(false);
        onClose();
    };

    const handleForgotPassword = () => {
        resetAndClose();
        navigate(forgotPasswordPath);
    };

    const handleSubmit = async (e: SyntheticEvent<HTMLFormElement>) => {
        e.preventDefault();
        setError(null);
        setSuccess(false);

        if (!currentPassword.trim()) {
            setError("Введіть поточний пароль.");
            return;
        }

        const hasMinLength = newPassword.length >= 8;
        const hasLetter = /[a-zA-Zа-яА-ЯіІїЇєЄґҐ]/.test(newPassword);
        const hasDigit = /\d/.test(newPassword);

        if (!hasMinLength || !hasLetter || !hasDigit) {
            setError("Новий пароль має містити щонайменше 8 символів, літери та цифри.");
            return;
        }

        if (newPassword !== confirmPassword) {
            setError("Паролі не збігаються.");
            return;
        }

        setSubmitting(true);
        try {
            if (onSubmit) {
                await onSubmit({ currentPassword, newPassword });
            }
            setSuccess(true);
            setTimeout(() => {
                resetAndClose();
            }, 900);
        } catch (err: unknown) {
            const message =
                (err as { response?: { data?: { message?: string; error?: string } } })
                    ?.response?.data?.message ||
                (err as { response?: { data?: { message?: string; error?: string } } })
                    ?.response?.data?.error ||
                "Не вдалося змінити пароль. Перевірте поточний пароль.";
            setError(message);
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <div
            className="cpm-backdrop"
            role="dialog"
            aria-modal="true"
            aria-labelledby="cpm-title"
            onClick={resetAndClose}
        >
            <div className="cpm-dialog" onClick={(e) => e.stopPropagation()}>
                <button
                    type="button"
                    className="cpm-close"
                    onClick={resetAndClose}
                    aria-label="Закрити"
                >
                    <X size={20} strokeWidth={2.2} />
                </button>

                <h2 id="cpm-title" className="cpm-title">
                    Зміна пароля
                </h2>
                <p className="cpm-subtitle">
                    Введіть поточний пароль і придумайте новий.
                </p>

                <form className="cpm-form" onSubmit={handleSubmit} noValidate>
                    <div className="cpm-field">
                        <div className="cpm-label-row">
                            <label htmlFor="cpm-current">Поточний пароль</label>
                            <button
                                type="button"
                                className="cpm-forgot-link"
                                onClick={handleForgotPassword}
                            >
                                Забули пароль?
                            </button>
                        </div>
                        <input
                            id="cpm-current"
                            type="password"
                            autoComplete="current-password"
                            value={currentPassword}
                            onChange={(e) => setCurrentPassword(e.target.value)}
                            disabled={submitting}
                        />
                    </div>

                    <div className="cpm-field">
                        <label htmlFor="cpm-new">Новий пароль</label>
                        <input
                            id="cpm-new"
                            type="password"
                            autoComplete="new-password"
                            value={newPassword}
                            onChange={(e) => setNewPassword(e.target.value)}
                            disabled={submitting}
                        />
                        <span className="cpm-hint">
                            Щонайменше 8 символів, літери та цифри.
                        </span>
                    </div>

                    <div className="cpm-field">
                        <label htmlFor="cpm-confirm">Повторіть новий пароль</label>
                        <input
                            id="cpm-confirm"
                            type="password"
                            autoComplete="new-password"
                            value={confirmPassword}
                            onChange={(e) => setConfirmPassword(e.target.value)}
                            disabled={submitting}
                        />
                    </div>

                    {error && (
                        <p className="cpm-error" role="alert">
                            {error}
                        </p>
                    )}

                    {success && (
                        <p className="cpm-success" role="status">
                            Пароль успішно змінено!
                        </p>
                    )}

                    <div className="cpm-actions">
                        <button
                            type="submit"
                            className="cpm-btn cpm-btn--primary"
                            disabled={submitting}
                        >
                            {submitting ? "Збереження..." : "Змінити пароль"}
                        </button>
                        <button
                            type="button"
                            className="cpm-btn cpm-btn--secondary"
                            onClick={resetAndClose}
                            disabled={submitting}
                        >
                            Скасувати
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}

export default ChangePasswordModal;