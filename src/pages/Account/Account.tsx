import { useEffect, useMemo, useState, type FormEvent } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import {
    ArrowUpRight,
    Bell,
    Check,
    ChevronDown,
    ChevronRight,
    LogOut,
    Ticket,
    UserRound,
} from "lucide-react";
import Header from "../../components/Header/Header";
import { useAuth } from "../../context/AuthContext";
import { stations } from "../../data/mockData";
import CompactFooter from "../../components/CompactFooter/CompactFooter";
import ChangePasswordModal from "../../components/ChangePasswordModal/ChangePasswordModal";
import {
    DOCUMENT_RULES,
    DOCUMENT_TYPES,
    isDocumentType,
    resolveSavedDocument,
    type DocumentType,
} from "../../api/documents";
import "./Account.css";

type AccountTab = "profile" | "trips" | "notifications";
type TripTab = "upcoming" | "past";

interface ProfileForm {
    firstName: string;
    lastName: string;
    email: string;
    phone: string;
    birthDate: string;
    citizenship: string;
    documentType: DocumentType;
    documentNumber: string;
    documentExpiry: string;
}

interface StoredProfile extends Partial<ProfileForm> {
    document?: string;
}

interface AccountPreferences {
    language: string;
    emailNotifications: boolean;
}

interface AccountStorageData {
    profile: StoredProfile;
    preferences: AccountPreferences;
}

interface StoredTicket {
    id: string;
    tripId?: string;
    departureIso: string;
    dateLabel: string;
    year: string;
    fromCity: string;
    toCity: string;
    trainMeta: string;
    timeRange: string;
    seatMeta: string;
    price: number;
    passengersLabel: string;
    createdAt?: string;
}

interface TripItem {
    id: string;
    dateLabel: string;
    year: string;
    status: TripTab;
    statusLabel: string;
    fromCity: string;
    toCity: string;
    trainMeta: string;
    timeRange: string;
    seatMeta: string;
    price: number;
    passengersLabel: string;
}

const CITIZENSHIPS = ["Україна", "Польща", "Німеччина", "Інше"];
const LANGUAGES = ["Українська", "English"];

// Демо-дані, доки не підключено API історії замовлень
const MOCK_TRIPS: TripItem[] = [
    {
        id: "trip-705",
        dateLabel: "18 жовтня 2026",
        year: "2026",
        status: "past",
        statusLabel: "Завершено",
        fromCity: "Київ",
        toCity: "Львів",
        trainMeta: "№ 705К · Інтерсіті+",
        timeRange: "06:30 — 11:45",
        seatMeta: "2 клас · місце 24",
        price: 745,
        passengersLabel: "1 пасажир",
    },
    {
        id: "trip-026",
        dateLabel: "02 вересня 2026",
        year: "2026",
        status: "past",
        statusLabel: "Завершено",
        fromCity: "Львів",
        toCity: "Одеса",
        trainMeta: "№ 026Л · Нічний експрес",
        timeRange: "20:10 — 07:35",
        seatMeta: "Купе · місце 12",
        price: 890,
        passengersLabel: "1 пасажир",
    },
    {
        id: "trip-715",
        dateLabel: "14 серпня 2026",
        year: "2026",
        status: "past",
        statusLabel: "Завершено",
        fromCity: "Київ",
        toCity: "Вінниця",
        trainMeta: "№ 715К · Інтерсіті+",
        timeRange: "08:05 — 10:28",
        seatMeta: "2 клас · місце 18",
        price: 385,
        passengersLabel: "1 пасажир",
    },
];

const formatDateInput = (value: string) => {
    const digits = value.replace(/\D/g, "").slice(0, 8);
    if (digits.length <= 2) return digits;
    if (digits.length <= 4) return `${digits.slice(0, 2)}.${digits.slice(2)}`;
    return `${digits.slice(0, 2)}.${digits.slice(2, 4)}.${digits.slice(4)}`;
};

const getDefaultProfile = (user?: {
    firstName?: string;
    lastName?: string;
    email?: string;
}): ProfileForm => ({
    firstName: user?.firstName ?? "",
    lastName: user?.lastName ?? "",
    email: user?.email ?? "",
    phone: "",
    birthDate: "",
    citizenship: "Україна",
    documentType: DOCUMENT_TYPES[0],
    documentNumber: "",
    documentExpiry: "",
});

const DEFAULT_PREFERENCES: AccountPreferences = {
    language: "Українська",
    emailNotifications: true,
};

function resolveTripStatus(departureIso: string): TripTab {
    const tripDate = new Date(departureIso);
    if (Number.isNaN(tripDate.getTime())) return "upcoming";

    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);

    return tripDate.getTime() >= todayStart.getTime() ? "upcoming" : "past";
}

function Account() {
    const navigate = useNavigate();
    const location = useLocation();
    const { user, isLoading, isAuthenticated, logout } = useAuth();

    const locationState = location.state as { tab?: AccountTab } | null;
    const [activeTab, setActiveTab] = useState<AccountTab>(
        locationState?.tab ?? "profile"
    );
    const [tripTab, setTripTab] = useState<TripTab>("upcoming");
    const [selectedYear, setSelectedYear] = useState("all");
    const [isPasswordModalOpen, setIsPasswordModalOpen] = useState(false);

    const [savedProfile, setSavedProfile] = useState<ProfileForm>(() =>
        getDefaultProfile()
    );
    const [form, setForm] = useState<ProfileForm>(() => getDefaultProfile());
    const [preferences, setPreferences] =
        useState<AccountPreferences>(DEFAULT_PREFERENCES);
    const [purchasedTickets, setPurchasedTickets] = useState<TripItem[]>([]);
    const [saveMessage, setSaveMessage] = useState("");
    const [formError, setFormError] = useState("");
    const [docError, setDocError] = useState("");

    const storageKey = user ? `trainroute:account:${user.id}` : null;
    const ticketsStorageKey = user ? `trainroute:tickets:${user.id}` : null;

    useEffect(() => {
        if (locationState?.tab) {
            setActiveTab(locationState.tab);
        }
    }, [locationState?.tab]);

    useEffect(() => {
        if (!user || !ticketsStorageKey) {
            setPurchasedTickets([]);
            return;
        }

        try {
            const raw = localStorage.getItem(ticketsStorageKey);
            if (!raw) {
                setPurchasedTickets([]);
                return;
            }

            const parsed = JSON.parse(raw) as StoredTicket[];
            if (!Array.isArray(parsed)) {
                setPurchasedTickets([]);
                return;
            }

            const mapped: TripItem[] = parsed.map((ticket) => {
                const status = resolveTripStatus(ticket.departureIso);
                return {
                    id: ticket.id,
                    dateLabel: ticket.dateLabel,
                    year: ticket.year,
                    status,
                    statusLabel: status === "upcoming" ? "Активний" : "Завершено",
                    fromCity: ticket.fromCity,
                    toCity: ticket.toCity,
                    trainMeta: ticket.trainMeta,
                    timeRange: ticket.timeRange,
                    seatMeta: ticket.seatMeta,
                    price: ticket.price,
                    passengersLabel: ticket.passengersLabel,
                };
            });

            setPurchasedTickets(mapped);
        } catch {
            setPurchasedTickets([]);
        }
    }, [user, ticketsStorageKey]);

    useEffect(() => {
        if (!user || !storageKey) return;

        const fallbackProfile = getDefaultProfile(user);

        try {
            const raw = localStorage.getItem(storageKey);
            if (raw) {
                const parsed = JSON.parse(raw) as Partial<AccountStorageData>;
                const stored = parsed.profile ?? {};

                const savedDocType = isDocumentType(stored.documentType)
                    ? stored.documentType
                    : undefined;
                const savedDocNumber =
                    typeof stored.documentNumber === "string"
                        ? stored.documentNumber
                        : "";

                const fallbackDoc =
                    !savedDocNumber && stored.document
                        ? resolveSavedDocument(stored.document)
                        : {};

                const resolvedDocType =
                    savedDocType ?? fallbackDoc.documentType ?? DOCUMENT_TYPES[0];
                const resolvedDocNumber = DOCUMENT_RULES[resolvedDocType].normalize(
                    savedDocNumber || fallbackDoc.documentNumber || ""
                );

                const hydratedProfile: ProfileForm = {
                    ...fallbackProfile,
                    ...stored,
                    firstName: stored.firstName || fallbackProfile.firstName,
                    lastName: stored.lastName || fallbackProfile.lastName,
                    email: stored.email || fallbackProfile.email,
                    citizenship: stored.citizenship || fallbackProfile.citizenship,
                    documentType: resolvedDocType,
                    documentNumber: resolvedDocNumber,
                    documentExpiry: stored.documentExpiry
                        ? formatDateInput(stored.documentExpiry)
                        : "",
                };

                setSavedProfile(hydratedProfile);
                setForm(hydratedProfile);
                setPreferences({
                    ...DEFAULT_PREFERENCES,
                    ...parsed.preferences,
                });
                return;
            }
        } catch {
            // Якщо localStorage пошкоджено — беремо дані з AuthContext
        }

        setSavedProfile(fallbackProfile);
        setForm(fallbackProfile);
        setPreferences(DEFAULT_PREFERENCES);
    }, [user, storageKey]);

    const persistAccount = (
        nextProfile: ProfileForm,
        nextPreferences: AccountPreferences
    ) => {
        if (!storageKey) return;

        const storedProfile: StoredProfile = {
            ...nextProfile,
            document: nextProfile.documentNumber
                ? `${nextProfile.documentType} · ${nextProfile.documentNumber}`
                : "",
        };

        localStorage.setItem(
            storageKey,
            JSON.stringify({
                profile: storedProfile,
                preferences: nextPreferences,
            })
        );
    };

    const updateField = <K extends keyof ProfileForm>(
        field: K,
        value: ProfileForm[K]
    ) => {
        setForm((current) => ({ ...current, [field]: value }));
        if (saveMessage) setSaveMessage("");
        if (formError) setFormError("");
    };

    const handleDocumentTypeChange = (nextType: DocumentType) => {
        setForm((current) => ({
            ...current,
            documentType: nextType,
            documentNumber: "",
        }));
        setDocError("");
        if (saveMessage) setSaveMessage("");
        if (formError) setFormError("");
    };

    const handleDocumentNumberChange = (rawValue: string) => {
        const rule = DOCUMENT_RULES[form.documentType];
        const nextValue = rule.normalize(rawValue);

        setForm((current) => ({ ...current, documentNumber: nextValue }));
        if (saveMessage) setSaveMessage("");
        if (formError) setFormError("");

        if (!nextValue) {
            setDocError("");
            return;
        }

        if (docError || nextValue.length === rule.maxLength) {
            setDocError(rule.validate(nextValue));
        }
    };

    const handleDocumentNumberBlur = () => {
        if (!form.documentNumber) {
            setDocError("");
            return;
        }
        setDocError(DOCUMENT_RULES[form.documentType].validate(form.documentNumber));
    };

    const handleSave = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        setSaveMessage("");
        setFormError("");
        setDocError("");

        const trimmedEmail = form.email.trim();
        if (!form.firstName.trim() || !form.lastName.trim()) {
            setFormError("Вкажіть ім’я та прізвище.");
            return;
        }

        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
            setFormError("Вкажіть коректну електронну пошту.");
            return;
        }

        const docRule = DOCUMENT_RULES[form.documentType];
        const cleanedDocNumber = docRule.normalize(form.documentNumber);
        if (cleanedDocNumber) {
            const nextDocError = docRule.validate(cleanedDocNumber);
            if (nextDocError) {
                setDocError(nextDocError);
                document.getElementById("acc-doc-number")?.focus();
                return;
            }
        }

        const cleanedExpiry = form.documentExpiry.trim();
        if (cleanedExpiry && !/^\d{2}\.\d{2}\.\d{4}$/.test(cleanedExpiry)) {
            setFormError("Вкажіть строк дії документа у форматі ДД.ММ.РРРР.");
            return;
        }

        const cleanedProfile: ProfileForm = {
            ...form,
            firstName: form.firstName.trim(),
            lastName: form.lastName.trim(),
            email: trimmedEmail,
            phone: form.phone.trim(),
            documentNumber: cleanedDocNumber,
            documentExpiry: cleanedExpiry,
        };

        setSavedProfile(cleanedProfile);
        setForm(cleanedProfile);
        persistAccount(cleanedProfile, preferences);
        setSaveMessage("Зміни збережено локально.");
    };

    const handleCancel = () => {
        setForm(savedProfile);
        setFormError("");
        setDocError("");
        setSaveMessage("");
    };

    const handleLanguageChange = (language: string) => {
        const nextPrefs = { ...preferences, language };
        setPreferences(nextPrefs);
        persistAccount(savedProfile, nextPrefs);
    };

    const handleToggleNotifications = () => {
        const nextPrefs = {
            ...preferences,
            emailNotifications: !preferences.emailNotifications,
        };
        setPreferences(nextPrefs);
        persistAccount(savedProfile, nextPrefs);
    };

    const handleLogout = async () => {
        await logout();
        navigate("/");
    };

    const handleRepeatRoute = (fromCity: string, toCity: string) => {
        const fromStation = stations.find((station) => station.city === fromCity);
        const toStation = stations.find((station) => station.city === toCity);

        if (fromStation && toStation) {
            navigate(`/search?from=${fromStation.id}&to=${toStation.id}`);
            return;
        }

        navigate("/search");
    };

    const allTrips = useMemo(
        () => [...purchasedTickets, ...MOCK_TRIPS],
        [purchasedTickets]
    );

    const pastTrips = useMemo(
        () => allTrips.filter((trip) => trip.status === "past"),
        [allTrips]
    );
    const upcomingTrips = useMemo(
        () => allTrips.filter((trip) => trip.status === "upcoming"),
        [allTrips]
    );
    const availableYears = useMemo(
        () => Array.from(new Set(allTrips.map((trip) => trip.year))).sort().reverse(),
        [allTrips]
    );
    const uniqueCitiesCount = useMemo(() => {
        const cities = new Set<string>();
        allTrips.forEach((trip) => {
            cities.add(trip.fromCity);
            cities.add(trip.toCity);
        });
        return cities.size;
    }, [allTrips]);

    const visibleTrips = useMemo(() => {
        const source = tripTab === "past" ? pastTrips : upcomingTrips;
        if (selectedYear === "all") return source;
        return source.filter((trip) => trip.year === selectedYear);
    }, [tripTab, pastTrips, upcomingTrips, selectedYear]);

    if (isLoading) {
        return (
            <>
                <Header />
                <main className="account-page">
                    <div className="account-loading">Завантаження кабінету...</div>
                </main>
            </>
        );
    }

    if (!isAuthenticated || !user) {
        return <Navigate to="/login" state={{ from: "/account" }} replace />;
    }

    const displayName = savedProfile.firstName || user.firstName || "пасажире";
    const fullName =
        [
            savedProfile.firstName || user.firstName,
            savedProfile.lastName || user.lastName,
        ]
            .filter(Boolean)
            .join(" ") || "Користувач";
    const displayEmail = savedProfile.email || user.email || "";
    const displayPhone = savedProfile.phone.trim();
    const docRule = DOCUMENT_RULES[form.documentType];

    const tripsSection = (
        <section className="account-trips" aria-labelledby="account-trips-title">
            <div className="account-trips-head">
                <h2 id="account-trips-title">Мої подорожі та квитки</h2>
                <Link to="/search" className="account-trips-new">
                    <span>Знайти нову подорож</span>
                    <ArrowUpRight size={15} strokeWidth={2.2} />
                </Link>
            </div>

            <div className="account-trips-controls">
                <div className="account-trip-tabs" role="tablist">
                    <button
                        type="button"
                        role="tab"
                        aria-selected={tripTab === "upcoming"}
                        className={`account-trip-tab ${tripTab === "upcoming" ? "active" : ""
                            }`}
                        onClick={() => setTripTab("upcoming")}
                    >
                        Активні / Майбутні · {upcomingTrips.length}
                    </button>
                    <button
                        type="button"
                        role="tab"
                        aria-selected={tripTab === "past"}
                        className={`account-trip-tab ${tripTab === "past" ? "active" : ""
                            }`}
                        onClick={() => setTripTab("past")}
                    >
                        Минулі · {pastTrips.length}
                    </button>
                </div>

                <div className="account-year-wrap">
                    <select
                        aria-label="Фільтр за роком"
                        value={selectedYear}
                        onChange={(event) => setSelectedYear(event.target.value)}
                    >
                        <option value="all">Усі роки</option>
                        {availableYears.map((year) => (
                            <option key={year} value={year}>
                                {year}
                            </option>
                        ))}
                    </select>
                    <ChevronDown size={14} className="account-select-icon" />
                </div>
            </div>

            {visibleTrips.length === 0 ? (
                <div className="account-empty-card">
                    <Ticket size={24} strokeWidth={1.8} />
                    <p>
                        {tripTab === "upcoming"
                            ? "Активних квитків поки немає. Тут з’являтимуться електронні квитки з QR-кодом."
                            : "За обраним фільтром подорожей не знайдено."}
                    </p>
                    <Link to="/search" className="account-btn-primary">
                        Знайти квитки
                    </Link>
                </div>
            ) : (
                <div className="account-trip-list">
                    {visibleTrips.map((trip) => (
                        <article className="account-trip-card" key={trip.id}>
                            <div className="account-trip-col">
                                <span className="account-trip-muted">{trip.dateLabel}</span>
                                <strong>{trip.statusLabel}</strong>
                            </div>

                            <div className="account-trip-col">
                                <strong className="account-trip-route">
                                    {trip.fromCity} → {trip.toCity}
                                </strong>
                                <span className="account-trip-muted">{trip.trainMeta}</span>
                            </div>

                            <div className="account-trip-col">
                                <strong className="account-trip-time">{trip.timeRange}</strong>
                                <span className="account-trip-muted">{trip.seatMeta}</span>
                            </div>

                            <div className="account-trip-col">
                                <strong className="account-trip-price">{trip.price} ₴</strong>
                                <span className="account-trip-muted">
                                    {trip.passengersLabel}
                                </span>
                            </div>

                            <div className="account-trip-actions">
                                <button
                                    type="button"
                                    className="account-trip-details"
                                    onClick={() => setActiveTab("trips")}
                                >
                                    <span>Деталі</span>
                                    <ArrowUpRight size={14} strokeWidth={2.2} />
                                </button>
                                <button
                                    type="button"
                                    className="account-trip-repeat"
                                    onClick={() => handleRepeatRoute(trip.fromCity, trip.toCity)}
                                >
                                    Повторити маршрут
                                </button>
                            </div>
                        </article>
                    ))}
                </div>
            )}
        </section>
    );

    return (
        <>
            <Header />

            <main className="account-page">
                <div className="account-container">
                    {/* Хлібні крихти */}
                    <nav className="account-breadcrumb" aria-label="Навігаційний шлях">
                        <Link to="/">Головна</Link>
                        <ChevronRight size={13} />
                        <span aria-current="page">Особистий кабінет</span>
                    </nav>

                    {/* Заголовок */}
                    <header className="account-heading">
                        <h1>Мої подорожі починаються тут</h1>
                        <p>Ваші дані, квитки та улюблені маршрути — в одному місці.</p>
                    </header>

                    {/* Основна сітка */}
                    <div className="account-layout">
                        {/* Ліве меню */}
                        <aside className="account-sidebar" aria-label="Розділи кабінету">
                            <div className="account-nav-group">
                                <span className="account-sidebar-title">МІЙ КАБІНЕТ</span>

                                <button
                                    type="button"
                                    className={activeTab === "profile" ? "active" : ""}
                                    onClick={() => setActiveTab("profile")}
                                >
                                    <UserRound size={17} strokeWidth={1.9} />
                                    <span>Особисті дані</span>
                                </button>

                                <button
                                    type="button"
                                    className={activeTab === "trips" ? "active" : ""}
                                    onClick={() => setActiveTab("trips")}
                                >
                                    <Ticket size={17} strokeWidth={1.9} />
                                    <span>Мої подорожі та квитки</span>
                                </button>

                                <button
                                    type="button"
                                    className={activeTab === "notifications" ? "active" : ""}
                                    onClick={() => setActiveTab("notifications")}
                                >
                                    <Bell size={17} strokeWidth={1.9} />
                                    <span>Сповіщення</span>
                                </button>

                                <button
                                    type="button"
                                    className="account-logout"
                                    onClick={handleLogout}
                                >
                                    <LogOut size={17} strokeWidth={1.9} />
                                    <span>Вийти з акаунта</span>
                                </button>
                            </div>

                            <div className="account-user-card">
                                <strong>{fullName}</strong>
                                {displayEmail && <span>{displayEmail}</span>}
                                {displayPhone && <span>{displayPhone}</span>}
                            </div>

                            <div className="account-help">
                                <strong>Потрібна допомога?</strong>
                                <p>Ми поруч у кожній подорожі.</p>
                                <Link to="/faq">
                                    <span>Написати в підтримку</span>
                                    <ArrowUpRight size={14} strokeWidth={2.2} />
                                </Link>
                            </div>
                        </aside>

                        {activeTab === "profile" && (
                            <>
                                {/* Центральна картка форми */}
                                <section className="account-panel">
                                    <h2>Особисті дані</h2>
                                    <p className="account-subtitle">
                                        Оновлюйте дані, щоб купувати квитки швидше.
                                    </p>

                                    <form
                                        className="account-form"
                                        onSubmit={handleSave}
                                        noValidate
                                    >
                                        <div className="account-form-grid">
                                            <div className="account-field">
                                                <label htmlFor="acc-first-name">Ім’я</label>
                                                <input
                                                    id="acc-first-name"
                                                    type="text"
                                                    maxLength={50}
                                                    placeholder="Олена"
                                                    value={form.firstName}
                                                    onChange={(e) =>
                                                        updateField("firstName", e.target.value)
                                                    }
                                                />
                                            </div>

                                            <div className="account-field">
                                                <label htmlFor="acc-last-name">Прізвище</label>
                                                <input
                                                    id="acc-last-name"
                                                    type="text"
                                                    maxLength={50}
                                                    placeholder="Коваль"
                                                    value={form.lastName}
                                                    onChange={(e) =>
                                                        updateField("lastName", e.target.value)
                                                    }
                                                />
                                            </div>

                                            <div className="account-field">
                                                <label htmlFor="acc-email">Електронна пошта</label>
                                                <input
                                                    id="acc-email"
                                                    type="email"
                                                    maxLength={100}
                                                    placeholder="olena.koval@example.com"
                                                    value={form.email}
                                                    onChange={(e) => updateField("email", e.target.value)}
                                                />
                                            </div>

                                            <div className="account-field">
                                                <label htmlFor="acc-phone">Номер телефону</label>
                                                <input
                                                    id="acc-phone"
                                                    type="tel"
                                                    maxLength={18}
                                                    placeholder="+380 67 123 45 67"
                                                    value={form.phone}
                                                    onChange={(e) =>
                                                        updateField(
                                                            "phone",
                                                            e.target.value
                                                                .replace(/[^\d+\s()-]/g, "")
                                                                .slice(0, 18)
                                                        )
                                                    }
                                                />
                                            </div>

                                            <div className="account-field">
                                                <label htmlFor="acc-birth">Дата народження</label>
                                                <input
                                                    id="acc-birth"
                                                    type="text"
                                                    inputMode="numeric"
                                                    maxLength={10}
                                                    placeholder="18.05.1994"
                                                    value={form.birthDate}
                                                    onChange={(e) =>
                                                        updateField(
                                                            "birthDate",
                                                            formatDateInput(e.target.value)
                                                        )
                                                    }
                                                />
                                            </div>

                                            <div className="account-field">
                                                <label htmlFor="acc-citizenship">Громадянство</label>
                                                <div className="account-select-wrap">
                                                    <select
                                                        id="acc-citizenship"
                                                        value={form.citizenship}
                                                        onChange={(e) =>
                                                            updateField("citizenship", e.target.value)
                                                        }
                                                    >
                                                        {CITIZENSHIPS.map((country) => (
                                                            <option key={country} value={country}>
                                                                {country}
                                                            </option>
                                                        ))}
                                                    </select>
                                                    <ChevronDown
                                                        size={16}
                                                        className="account-select-icon"
                                                    />
                                                </div>
                                            </div>

                                            <div className="account-field account-field--full">
                                                <label htmlFor="acc-doc-type">Тип документа</label>
                                                <div className="account-select-wrap">
                                                    <select
                                                        id="acc-doc-type"
                                                        value={form.documentType}
                                                        onChange={(e) =>
                                                            handleDocumentTypeChange(
                                                                e.target.value as DocumentType
                                                            )
                                                        }
                                                    >
                                                        {DOCUMENT_TYPES.map((type) => (
                                                            <option key={type} value={type}>
                                                                {type}
                                                            </option>
                                                        ))}
                                                    </select>
                                                    <ChevronDown
                                                        size={16}
                                                        className="account-select-icon"
                                                    />
                                                </div>
                                            </div>

                                            <div className="account-field">
                                                <label htmlFor="acc-doc-number">Номер документа</label>
                                                <input
                                                    id="acc-doc-number"
                                                    type="text"
                                                    inputMode={docRule.inputMode}
                                                    minLength={docRule.minLength}
                                                    maxLength={docRule.maxLength}
                                                    autoComplete="off"
                                                    className={docError ? "account-input--error" : ""}
                                                    aria-invalid={Boolean(docError)}
                                                    aria-describedby="acc-doc-hint"
                                                    placeholder={docRule.placeholder}
                                                    value={form.documentNumber}
                                                    onChange={(e) =>
                                                        handleDocumentNumberChange(e.target.value)
                                                    }
                                                    onBlur={handleDocumentNumberBlur}
                                                />
                                                <span
                                                    id="acc-doc-hint"
                                                    className={
                                                        docError
                                                            ? "account-field__error"
                                                            : "account-field__hint"
                                                    }
                                                >
                                                    {docError ||
                                                        `${docRule.hint} (${form.documentNumber.length}/${docRule.maxLength})`}
                                                </span>
                                            </div>

                                            <div className="account-field">
                                                <label htmlFor="acc-expiry">Дійсний до</label>
                                                <input
                                                    id="acc-expiry"
                                                    type="text"
                                                    inputMode="numeric"
                                                    maxLength={10}
                                                    placeholder="18.05.2031"
                                                    value={form.documentExpiry}
                                                    onChange={(e) =>
                                                        updateField(
                                                            "documentExpiry",
                                                            formatDateInput(e.target.value)
                                                        )
                                                    }
                                                />
                                                <span className="account-field__hint">
                                                    Якщо документ має строк дії
                                                </span>
                                            </div>
                                        </div>

                                        <p className="account-info-note">
                                            Дані документа бачите лише ви. Використовуємо їх для
                                            квитків.
                                        </p>

                                        {formError && (
                                            <p className="account-feedback account-feedback--error">
                                                {formError}
                                            </p>
                                        )}
                                        {saveMessage && (
                                            <p className="account-feedback account-feedback--ok">
                                                {saveMessage}
                                            </p>
                                        )}

                                        <div className="account-form-actions">
                                            <button type="submit" className="account-btn-primary">
                                                Зберегти зміни
                                            </button>
                                            <button
                                                type="button"
                                                className="account-btn-secondary"
                                                onClick={handleCancel}
                                            >
                                                Скасувати
                                            </button>
                                        </div>
                                    </form>
                                </section>

                                {/* Права колонка */}
                                <aside className="account-right">
                                    <div className="account-welcome">
                                        <h3>Раді бачити, {displayName}!</h3>
                                        <p>З нами з березня 2024</p>
                                        <div className="account-stats">
                                            <div>
                                                <strong>{allTrips.length}</strong>
                                                <span>подорожей</span>
                                            </div>
                                            <div>
                                                <strong>{uniqueCitiesCount}</strong>
                                                <span>міст України</span>
                                            </div>
                                        </div>
                                    </div>

                                    <div className="account-side-card">
                                        <h3>Безпека акаунта</h3>
                                        <p>Пароль</p>
                                        <div className="account-password-row">
                                            <span className="account-password-mask">••••••••••</span>
                                            <button
                                                type="button"
                                                className="account-inline-link"
                                                onClick={() => setIsPasswordModalOpen(true)}
                                            >
                                                Змінити
                                            </button>
                                        </div>
                                        <div className="account-verified-row">
                                            <Check size={14} strokeWidth={2.5} />
                                            <span>Пошту підтверджено</span>
                                        </div>
                                    </div>

                                    <div className="account-side-card">
                                        <h3>Ваші налаштування</h3>
                                        <label
                                            htmlFor="acc-lang"
                                            className="account-side-label"
                                        >
                                            Мова інтерфейсу
                                        </label>
                                        <div className="account-select-wrap account-select-wrap--plain">
                                            <select
                                                id="acc-lang"
                                                value={preferences.language}
                                                onChange={(e) => handleLanguageChange(e.target.value)}
                                            >
                                                {LANGUAGES.map((lang) => (
                                                    <option key={lang} value={lang}>
                                                        {lang}
                                                    </option>
                                                ))}
                                            </select>
                                            <ChevronDown size={15} className="account-select-icon" />
                                        </div>

                                        <div className="account-setting-row">
                                            <div>
                                                <strong>Квитки та зміни рейсів</strong>
                                                <span>На електронну пошту</span>
                                            </div>
                                            <button
                                                type="button"
                                                role="switch"
                                                aria-checked={preferences.emailNotifications}
                                                aria-label="Сповіщення про квитки та зміни рейсів"
                                                className={`account-toggle ${preferences.emailNotifications ? "enabled" : ""
                                                    }`}
                                                onClick={handleToggleNotifications}
                                            >
                                                <span />
                                            </button>
                                        </div>
                                    </div>
                                </aside>

                                {/* Секція «Мої подорожі та квитки» на ширину 2-ї та 3-ї колонок */}
                                <div className="account-span-right">{tripsSection}</div>
                            </>
                        )}

                        {activeTab === "trips" && (
                            <div className="account-span-right">{tripsSection}</div>
                        )}

                        {activeTab === "notifications" && (
                            <section className="account-panel account-span-right">
                                <h2>Сповіщення</h2>
                                <p className="account-subtitle">
                                    Керуйте повідомленнями про посадки, затримки та зміни колії.
                                </p>
                                <div className="account-setting-row account-setting-row--card">
                                    <div>
                                        <strong>Квитки та зміни рейсів на електронну пошту</strong>
                                        <span>{savedProfile.email || user.email}</span>
                                    </div>
                                    <button
                                        type="button"
                                        role="switch"
                                        aria-checked={preferences.emailNotifications}
                                        aria-label="Сповіщення на електронну пошту"
                                        className={`account-toggle ${preferences.emailNotifications ? "enabled" : ""
                                            }`}
                                        onClick={handleToggleNotifications}
                                    >
                                        <span />
                                    </button>
                                </div>
                            </section>
                        )}
                    </div>

                    <CompactFooter />
                </div>
            </main>

            <ChangePasswordModal
                isOpen={isPasswordModalOpen}
                onClose={() => setIsPasswordModalOpen(false)}
                forgotPasswordPath="/forgot-password"
            />
        </>
    );
}

export default Account;