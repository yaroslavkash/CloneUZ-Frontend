import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import {
  Link,
  useLocation,
  useNavigate,
  useSearchParams,
} from "react-router-dom";
import { ArrowRight, Check, ChevronDown, ChevronRight } from "lucide-react";
import Header from "../../components/Header/Header";
import { routes } from "../../data/mockData";
import { useAuth } from "../../context/AuthContext";
import CompactFooter from "../../components/CompactFooter/CompactFooter";
import "./Passengers.css";

type SelectedSeat = {
  wagonNumber: number;
  seatNumber: number;
};

const DOCUMENT_TYPES = [
  "ID-картка",
  "Паспорт громадянина України",
  "Закордонний паспорт",
  "Свідоцтво про народження",
  "Водійське посвідчення",
] as const;

type DocumentType = (typeof DOCUMENT_TYPES)[number];

type DocumentRule = {
  placeholder: string;
  hint: string;
  minLength: number;
  maxLength: number;
  inputMode: "numeric" | "text";
  normalize: (value: string) => string;
  validate: (value: string) => string;
};

const DOCUMENT_RULES: Record<DocumentType, DocumentRule> = {
  "ID-картка": {
    placeholder: "000024821",
    hint: "Рівно 9 цифр без пробілів",
    minLength: 9,
    maxLength: 9,
    inputMode: "numeric",
    normalize: (value) => value.replace(/\D/g, "").slice(0, 9),
    validate: (value) =>
      /^\d{9}$/.test(value)
        ? ""
        : "Номер ID-картки має містити рівно 9 цифр.",
  },
  "Паспорт громадянина України": {
    placeholder: "АА123456",
    hint: "2 українські літери та 6 цифр (8 символів)",
    minLength: 8,
    maxLength: 8,
    inputMode: "text",
    normalize: (value) =>
      value
        .toUpperCase()
        .replace(/[^А-ЩЬЮЯҐЄІЇ0-9]/g, "")
        .slice(0, 8),
    validate: (value) =>
      /^[А-ЩЬЮЯҐЄІЇ]{2}\d{6}$/.test(value)
        ? ""
        : "Формат: 2 українські літери та 6 цифр (наприклад, АА123456).",
  },
  "Закордонний паспорт": {
    placeholder: "FA123456",
    hint: "2 латинські літери та 6 цифр (8 символів)",
    minLength: 8,
    maxLength: 8,
    inputMode: "text",
    normalize: (value) =>
      value
        .toUpperCase()
        .replace(/[^A-Z0-9]/g, "")
        .slice(0, 8),
    validate: (value) =>
      /^[A-Z]{2}\d{6}$/.test(value)
        ? ""
        : "Формат: 2 латинські літери та 6 цифр (наприклад, FA123456).",
  },
  "Свідоцтво про народження": {
    placeholder: "І-БК123456",
    hint: "Римська цифра, дефіс, 2 українські літери та 6 цифр",
    minLength: 9,
    maxLength: 12,
    inputMode: "text",
    normalize: (value) =>
      value
        .toUpperCase()
        .replace(/\s+/g, "")
        .replace(/[^А-ЩЬЮЯҐЄІЇIVX0-9-]/g, "")
        .slice(0, 12),
    validate: (value) =>
      /^[IІVX1]{1,3}-?[А-ЩЬЮЯҐЄІЇ]{2}\d{6}$/.test(value)
        ? ""
        : "Формат: І-БК123456 (римська цифра, дефіс, 2 літери та 6 цифр).",
  },
  "Водійське посвідчення": {
    placeholder: "ВХТ123456",
    hint: "3 літери серії та 6 цифр (9 символів)",
    minLength: 9,
    maxLength: 9,
    inputMode: "text",
    normalize: (value) =>
      value
        .toUpperCase()
        .replace(/[^А-ЩЬЮЯҐЄІЇA-Z0-9]/g, "")
        .slice(0, 9),
    validate: (value) =>
      /^[А-ЩЬЮЯҐЄІЇA-Z]{3}\d{6}$/.test(value)
        ? ""
        : "Формат: 3 літери та 6 цифр (наприклад, ВХТ123456).",
  },
};

const TICKET_TYPES = [
  "Дорослий · повний тариф",
  "Студентський",
  "Дитячий",
  "Пільговий",
];

const BENEFITS = [
  "Без пільги",
  "Студентський квиток",
  "Посвідчення особи з інвалідністю",
  "Учасник бойових дій",
  "Пенсійне посвідчення",
];

const STEPS = [
  { number: 1, label: "Маршрут", status: "done" },
  { number: 2, label: "Місця", status: "done" },
  { number: 3, label: "Пасажир", status: "active" },
  { number: 4, label: "Оплата", status: "upcoming" },
  { number: 5, label: "Квиток", status: "upcoming" },
] as const;

type Passenger = {
  firstName: string;
  lastName: string;
  documentType: DocumentType;
  documentNumber: string;
  birthDate: string;
  ticketType: string;
  savePassenger: boolean;
};

const formatBirthDate = (value: string) => {
  const digits = value.replace(/\D/g, "").slice(0, 8);
  if (digits.length <= 2) return digits;
  if (digits.length <= 4) return `${digits.slice(0, 2)}.${digits.slice(2)}`;
  return `${digits.slice(0, 2)}.${digits.slice(2, 4)}.${digits.slice(4)}`;
};

const validateBirthDate = (value: string) => {
  const match = /^(\d{2})\.(\d{2})\.(\d{4})$/.exec(value);
  if (!match) return "Вкажіть дату у форматі ДД.ММ.РРРР.";

  const day = Number(match[1]);
  const month = Number(match[2]);
  const year = Number(match[3]);
  const currentYear = new Date().getFullYear();

  if (year < 1900 || year > currentYear) {
    return "Вкажіть коректний рік народження.";
  }

  const parsedDate = new Date(year, month - 1, day);
  const isRealDate =
    parsedDate.getFullYear() === year &&
    parsedDate.getMonth() === month - 1 &&
    parsedDate.getDate() === day;

  if (!isRealDate) return "Такої дати не існує.";

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  if (parsedDate > today) return "Дата народження не може бути в майбутньому.";

  return "";
};

const getPassengerLabel = (count: number) => {
  if (count === 1) return "1 пасажир";
  if (count >= 2 && count <= 4) return `${count} пасажири`;
  return `${count} пасажирів`;
};
type SavedAccountProfile = {
  firstName?: string;
  lastName?: string;
  email?: string;
  phone?: string;
  birthDate?: string;
  document?: string;
};

const resolveSavedDocument = (
  rawDocument?: string
): { documentType?: DocumentType; documentNumber?: string } => {
  const raw = rawDocument?.trim();
  // Замаскований приклад типу "•••• 4821" пропускаємо, щоб не вставляти невалідний номер
  if (!raw || /[•*]/.test(raw)) {
    return {};
  }

  const lower = raw.toLowerCase();
  let hintedType: DocumentType | undefined;

  if (/(id[\s-]?карт|id[\s-]?card|\bid\b)/i.test(lower)) {
    hintedType = "ID-картка";
  } else if (lower.includes("закордон")) {
    hintedType = "Закордонний паспорт";
  } else if (lower.includes("свідоцтв")) {
    hintedType = "Свідоцтво про народження";
  } else if (lower.includes("водій")) {
    hintedType = "Водійське посвідчення";
  } else if (lower.includes("паспорт")) {
    hintedType = "Паспорт громадянина України";
  }

  const cleanedRaw = raw
    .replace(
      /id[\s-]?картка|id[\s-]?card|паспорт громадянина україни|закордонний паспорт|паспорт|свідоцтво про народження|водійське посвідчення/gi,
      ""
    )
    .replace(/^[\s·№:,–—-]+/, "")
    .replace(/\s+/g, "")
    .toUpperCase();

  if (hintedType) {
    const normalized = DOCUMENT_RULES[hintedType].normalize(cleanedRaw);
    if (normalized) {
      return { documentType: hintedType, documentNumber: normalized };
    }
  }

  const orderedTypes: DocumentType[] = cleanedRaw.includes("-")
    ? [
      "Свідоцтво про народження",
      "ID-картка",
      "Паспорт громадянина України",
      "Закордонний паспорт",
      "Водійське посвідчення",
    ]
    : [
      "ID-картка",
      "Паспорт громадянина України",
      "Закордонний паспорт",
      "Водійське посвідчення",
      "Свідоцтво про народження",
    ];

  for (const type of orderedTypes) {
    const normalized = DOCUMENT_RULES[type].normalize(cleanedRaw);
    if (!DOCUMENT_RULES[type].validate(normalized)) {
      return { documentType: type, documentNumber: normalized };
    }
  }

  return {};
};
function Passengers() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const location = useLocation();
  const { user, isAuthenticated } = useAuth();

  const route =
    routes.find((item) => item.id === params.get("routeId")) ?? routes[0];

  const seats = params.get("seats") || "";
  const travelDate = params.get("date") || "";

  let selectedSeats: SelectedSeat[] = [];

  try {
    const savedSeats = sessionStorage.getItem("trainroute:selectedSeats");
    const parsed = savedSeats ? JSON.parse(savedSeats) : [];
    selectedSeats = Array.isArray(parsed) ? parsed : [];
  } catch {
    selectedSeats = [];
  }

  const passengerCount = Math.max(
    1,
    Math.min(4, selectedSeats.length || seats.split(",").filter(Boolean).length)
  );

  const [passengers, setPassengers] = useState<Passenger[]>(() =>
    Array.from({ length: passengerCount }, () => ({
      firstName: "",
      lastName: "",
      documentType: DOCUMENT_TYPES[0],
      documentNumber: "",
      birthDate: "",
      ticketType: TICKET_TYPES[0],
      savePassenger: true,
    }))
  );

  const [benefitOpen, setBenefitOpen] = useState(false);
  const [selectedBenefit, setSelectedBenefit] = useState(BENEFITS[0]);
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!user) return;

    let savedProfile: SavedAccountProfile = {};
    const storageKey = `trainroute:account:${user.id}`;

    try {
      const raw = localStorage.getItem(storageKey);
      if (raw) {
        const parsed = JSON.parse(raw) as { profile?: SavedAccountProfile };
        savedProfile = parsed.profile ?? {};
      }
    } catch {
      savedProfile = {};
    }

    const parsedDoc = resolveSavedDocument(savedProfile.document);

    setPassengers((current) =>
      current.map((passenger, index) => {
        if (index !== 0) return passenger;

        const nextDocType = passenger.documentNumber
          ? passenger.documentType
          : parsedDoc.documentType ?? passenger.documentType;

        return {
          ...passenger,
          firstName:
            passenger.firstName || savedProfile.firstName || user.firstName || "",
          lastName:
            passenger.lastName || savedProfile.lastName || user.lastName || "",
          birthDate:
            passenger.birthDate ||
            (savedProfile.birthDate
              ? formatBirthDate(savedProfile.birthDate)
              : ""),
          documentType: nextDocType,
          documentNumber:
            passenger.documentNumber ||
            (parsedDoc.documentNumber
              ? DOCUMENT_RULES[nextDocType].normalize(parsedDoc.documentNumber)
              : ""),
        };
      })
    );

    setEmail((current) => current || savedProfile.email || user.email || "");
    setPhone((current) => current || savedProfile.phone || "");
  }, [user]);

  const clearError = (key: string) => {
    setErrors((current) => {
      if (!current[key]) return current;
      const next = { ...current };
      delete next[key];
      return next;
    });
  };

  const updatePassenger = <K extends keyof Passenger>(
    index: number,
    field: K,
    value: Passenger[K]
  ) => {
    setPassengers((current) =>
      current.map((passenger, i) =>
        i === index ? { ...passenger, [field]: value } : passenger
      )
    );
  };

  const handleDocumentTypeChange = (index: number, nextType: DocumentType) => {
    setPassengers((current) =>
      current.map((passenger, i) =>
        i === index
          ? { ...passenger, documentType: nextType, documentNumber: "" }
          : passenger
      )
    );
    clearError(`doc-number-${index}`);
  };

  const handleSelectBenefit = (benefit: string) => {
    setSelectedBenefit(benefit);
    setBenefitOpen(false);

    const nextTicketType =
      benefit === "Студентський квиток"
        ? "Студентський"
        : benefit === "Без пільги"
          ? "Дорослий · повний тариф"
          : "Пільговий";

    updatePassenger(0, "ticketType", nextTicketType);
  };

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (passengers.length !== passengerCount) return;

    const nextErrors: Record<string, string> = {};

    passengers.forEach((passenger, index) => {
      if (!passenger.firstName.trim()) {
        nextErrors[`first-name-${index}`] = "Вкажіть ім’я пасажира.";
      }
      if (!passenger.lastName.trim()) {
        nextErrors[`last-name-${index}`] = "Вкажіть прізвище пасажира.";
      }

      const rule = DOCUMENT_RULES[passenger.documentType];
      const docError = rule.validate(passenger.documentNumber);
      if (docError) {
        nextErrors[`doc-number-${index}`] = docError;
      }

      const birthError = validateBirthDate(passenger.birthDate);
      if (birthError) {
        nextErrors[`birth-date-${index}`] = birthError;
      }
    });

    const trimmedEmail = email.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      nextErrors["contact-email"] = "Вкажіть коректну електронну пошту.";
    }

    const phoneDigits = phone.replace(/\D/g, "");
    if (phoneDigits.length < 10 || phoneDigits.length > 15) {
      nextErrors["contact-phone"] = "Вкажіть коректний номер телефону.";
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      const firstErrorId = Object.keys(nextErrors)[0];
      document.getElementById(firstErrorId)?.focus();
      return;
    }

    setErrors({});

    const cleanedPassengers = passengers.map((passenger, index) => ({
      ...passenger,
      firstName: passenger.firstName.trim(),
      lastName: passenger.lastName.trim(),
      documentNumber: passenger.documentNumber.trim(),
      ...(index === 0 ? { benefit: selectedBenefit } : {}),
    }));

    sessionStorage.setItem(
      "trainroute:passengers",
      JSON.stringify(cleanedPassengers)
    );

    sessionStorage.setItem(
      "trainroute:contact",
      JSON.stringify({ email: trimmedEmail, phone: phone.trim() })
    );

    // тимчасова сумісність зі старою версією Payment.tsx
    sessionStorage.setItem(
      "trainroute:passenger",
      JSON.stringify({
        ...cleanedPassengers[0],
        email: trimmedEmail,
        phone: phone.trim(),
      })
    );
    if (user && cleanedPassengers[0]?.savePassenger) {
      const storageKey = `trainroute:account:${user.id}`;
      try {
        const raw = localStorage.getItem(storageKey);
        const existing = raw
          ? (JSON.parse(raw) as {
            profile?: SavedAccountProfile & Record<string, unknown>;
            preferences?: Record<string, unknown>;
          })
          : {};

        localStorage.setItem(
          storageKey,
          JSON.stringify({
            ...existing,
            profile: {
              ...(existing.profile ?? {}),
              firstName: cleanedPassengers[0].firstName,
              lastName: cleanedPassengers[0].lastName,
              email: trimmedEmail,
              phone: phone.trim(),
              birthDate: cleanedPassengers[0].birthDate,
              document: `${cleanedPassengers[0].documentType} · ${cleanedPassengers[0].documentNumber}`,
            },
          })
        );
      } catch {
        // Не блокуємо перехід до оплати при помилці localStorage
      }
    }
    navigate(`/payment?routeId=${route.id}&seats=${encodeURIComponent(seats)}`);
  };

  const seatLabels = selectedSeats.length
    ? selectedSeats
      .map(
        (seat) =>
          `${String(seat.wagonNumber).padStart(2, "0")} / ${seat.seatNumber}`
      )
      .join(", ")
    : seats || "Не вибрані";

  const filledPassengerNames = passengers
    .map((p) => [p.firstName.trim(), p.lastName.trim()].filter(Boolean).join(" "))
    .filter(Boolean);

  const totalPrice = route.price * passengerCount;
  const seatsPath = `/seats?routeId=${route.id}&passengers=${passengerCount}`;

  return (
    <>
      <Header />

      <main className="passengers-page">
        <div className="passengers-shell">
          {/* Хлібні крихти та степер */}
          <div className="passengers-topbar">
            <nav
              className="passengers-breadcrumbs"
              aria-label="Навігаційний шлях"
            >
              <Link to="/">Головна</Link>
              <ChevronRight size={13} />
              <Link to="/search">Пошук квитків</Link>
              <ChevronRight size={13} />
              <span aria-current="page">Дані пасажира</span>
            </nav>

            <ol className="passengers-steps" aria-label="Етапи оформлення">
              {STEPS.map((step) => (
                <li
                  key={step.number}
                  className={`passengers-step passengers-step--${step.status}`}
                  aria-current={step.status === "active" ? "step" : undefined}
                >
                  <span className="passengers-step__circle">
                    {step.status === "done" ? (
                      <Check size={14} strokeWidth={2.8} />
                    ) : (
                      step.number
                    )}
                  </span>
                  <span className="passengers-step__label">{step.label}</span>
                </li>
              ))}
            </ol>
          </div>

          {/* Заголовок */}
          <header className="passengers-heading">
            <h1>Хто вирушає в подорож?</h1>
            <p>Вкажіть дані так, як у документі, який візьмете із собою.</p>
          </header>

          {/* Смужка обраного рейсу */}
          <section className="trip-strip" aria-label="Обраний рейс">
            <span className="trip-strip__route">
              {route.from.city} → {route.to.city}
            </span>
            {travelDate && <span className="trip-strip__meta">{travelDate}</span>}
            <span className="trip-strip__meta">
              {getPassengerLabel(passengerCount)}
            </span>
            <span className="trip-strip__meta trip-strip__meta--strong">
              Поїзд {route.trainNumber}
            </span>
            <Link to={seatsPath} className="trip-strip__edit">
              Змінити
            </Link>
          </section>

          {/* Основна сітка: форми + замовлення */}
          <form className="passengers-layout" onSubmit={submit} noValidate>
            <div className="passengers-main">
              {!isAuthenticated && (
                <div className="login-prompt">
                  <div className="login-prompt__text">
                    <strong>Уже подорожували з нами?</strong>
                    <span>Увійдіть, щоб підставити збережені дані.</span>
                  </div>
                  <Link
                    to="/login"
                    state={{ from: `${location.pathname}${location.search}` }}
                    className="login-prompt__link"
                  >
                    Увійти
                  </Link>
                </div>
              )}

              {passengers.map((passenger, index) => {
                const docRule = DOCUMENT_RULES[passenger.documentType];
                const docErrorKey = `doc-number-${index}`;
                const birthErrorKey = `birth-date-${index}`;
                const firstNameKey = `first-name-${index}`;
                const lastNameKey = `last-name-${index}`;

                return (
                  <section className="passenger-card" key={index}>
                    <div className="passenger-card__header">
                      <h2>Пасажир {index + 1}</h2>
                      <span className="passenger-card__note">
                        Дані мають збігатися з документом.
                      </span>
                    </div>

                    <div className="passenger-grid">
                      <div className="passenger-field">
                        <label htmlFor={firstNameKey}>Ім’я *</label>
                        <input
                          id={firstNameKey}
                          required
                          maxLength={50}
                          autoComplete="given-name"
                          className={
                            errors[firstNameKey] ? "passenger-input--error" : ""
                          }
                          aria-invalid={Boolean(errors[firstNameKey])}
                          value={passenger.firstName}
                          onChange={(event) => {
                            updatePassenger(
                              index,
                              "firstName",
                              event.target.value
                            );
                            clearError(firstNameKey);
                          }}
                          placeholder="Олена"
                        />
                        {errors[firstNameKey] && (
                          <span className="passenger-field__error">
                            {errors[firstNameKey]}
                          </span>
                        )}
                      </div>

                      <div className="passenger-field">
                        <label htmlFor={lastNameKey}>Прізвище *</label>
                        <input
                          id={lastNameKey}
                          required
                          maxLength={50}
                          autoComplete="family-name"
                          className={
                            errors[lastNameKey] ? "passenger-input--error" : ""
                          }
                          aria-invalid={Boolean(errors[lastNameKey])}
                          value={passenger.lastName}
                          onChange={(event) => {
                            updatePassenger(
                              index,
                              "lastName",
                              event.target.value
                            );
                            clearError(lastNameKey);
                          }}
                          placeholder="Коваль"
                        />
                        {errors[lastNameKey] && (
                          <span className="passenger-field__error">
                            {errors[lastNameKey]}
                          </span>
                        )}
                      </div>

                      <div className="passenger-field">
                        <label htmlFor={`doc-type-${index}`}>
                          Тип документа *
                        </label>
                        <div className="passenger-select-wrap">
                          <select
                            id={`doc-type-${index}`}
                            value={passenger.documentType}
                            onChange={(event) =>
                              handleDocumentTypeChange(
                                index,
                                event.target.value as DocumentType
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
                            size={18}
                            className="passenger-select-icon"
                          />
                        </div>
                      </div>

                      <div className="passenger-field">
                        <label htmlFor={docErrorKey}>Номер документа *</label>
                        <input
                          id={docErrorKey}
                          required
                          type="text"
                          inputMode={docRule.inputMode}
                          minLength={docRule.minLength}
                          maxLength={docRule.maxLength}
                          autoComplete="off"
                          className={
                            errors[docErrorKey] ? "passenger-input--error" : ""
                          }
                          aria-invalid={Boolean(errors[docErrorKey])}
                          aria-describedby={`doc-hint-${index}`}
                          value={passenger.documentNumber}
                          onChange={(event) => {
                            updatePassenger(
                              index,
                              "documentNumber",
                              docRule.normalize(event.target.value)
                            );
                            clearError(docErrorKey);
                          }}
                          placeholder={docRule.placeholder}
                        />
                        <span
                          id={`doc-hint-${index}`}
                          className={
                            errors[docErrorKey]
                              ? "passenger-field__error"
                              : "passenger-field__hint"
                          }
                        >
                          {errors[docErrorKey] ||
                            `${docRule.hint} (${passenger.documentNumber.length}/${docRule.maxLength})`}
                        </span>
                      </div>

                      <div className="passenger-field">
                        <label htmlFor={birthErrorKey}>Дата народження *</label>
                        <input
                          id={birthErrorKey}
                          required
                          type="text"
                          inputMode="numeric"
                          maxLength={10}
                          className={
                            errors[birthErrorKey]
                              ? "passenger-input--error"
                              : ""
                          }
                          aria-invalid={Boolean(errors[birthErrorKey])}
                          value={passenger.birthDate}
                          onChange={(event) => {
                            updatePassenger(
                              index,
                              "birthDate",
                              formatBirthDate(event.target.value)
                            );
                            clearError(birthErrorKey);
                          }}
                          placeholder="18.05.1994"
                        />
                        {errors[birthErrorKey] && (
                          <span className="passenger-field__error">
                            {errors[birthErrorKey]}
                          </span>
                        )}
                      </div>

                      <div className="passenger-field">
                        <label htmlFor={`ticket-type-${index}`}>
                          Тип квитка
                        </label>
                        <div className="passenger-select-wrap">
                          <select
                            id={`ticket-type-${index}`}
                            value={passenger.ticketType}
                            onChange={(event) =>
                              updatePassenger(
                                index,
                                "ticketType",
                                event.target.value
                              )
                            }
                          >
                            {TICKET_TYPES.map((type) => (
                              <option key={type} value={type}>
                                {type}
                              </option>
                            ))}
                          </select>
                          <ChevronDown
                            size={18}
                            className="passenger-select-icon"
                          />
                        </div>
                      </div>
                    </div>

                    <label className="passenger-checkbox">
                      <input
                        type="checkbox"
                        checked={passenger.savePassenger}
                        onChange={(event) =>
                          updatePassenger(
                            index,
                            "savePassenger",
                            event.target.checked
                          )
                        }
                      />
                      <span
                        className="passenger-checkbox__box"
                        aria-hidden="true"
                      >
                        {passenger.savePassenger && (
                          <Check size={13} strokeWidth={3} />
                        )}
                      </span>
                      <span>Зберегти пасажира для наступних подорожей</span>
                    </label>
                  </section>
                );
              })}

              {/* Пільговий проїзд */}
              <section className="benefit-bar">
                <div className="benefit-bar__row">
                  <strong>
                    Маєте право на пільговий проїзд?
                    {selectedBenefit !== BENEFITS[0] && (
                      <span className="benefit-bar__selected">
                        {" "}
                        ({selectedBenefit})
                      </span>
                    )}
                  </strong>
                  <button
                    type="button"
                    className="benefit-bar__btn"
                    onClick={() => setBenefitOpen((prev) => !prev)}
                    aria-expanded={benefitOpen}
                  >
                    {selectedBenefit === BENEFITS[0]
                      ? "Обрати пільгу"
                      : "Змінити пільгу"}
                  </button>
                </div>

                {benefitOpen && (
                  <div className="benefit-bar__options">
                    {BENEFITS.map((benefit) => (
                      <button
                        key={benefit}
                        type="button"
                        className={`benefit-chip ${selectedBenefit === benefit
                          ? "benefit-chip--active"
                          : ""
                          }`}
                        onClick={() => handleSelectBenefit(benefit)}
                      >
                        {benefit}
                      </button>
                    ))}
                  </div>
                )}
              </section>

              {/* Контактні дані */}
              <section className="passenger-card">
                <div className="passenger-card__header">
                  <h2>Куди надіслати квиток?</h2>
                </div>

                <div className="passenger-grid">
                  <div className="passenger-field">
                    <label htmlFor="contact-email">Електронна пошта *</label>
                    <input
                      id="contact-email"
                      required
                      type="email"
                      maxLength={100}
                      autoComplete="email"
                      className={
                        errors["contact-email"] ? "passenger-input--error" : ""
                      }
                      aria-invalid={Boolean(errors["contact-email"])}
                      value={email}
                      onChange={(event) => {
                        setEmail(event.target.value);
                        clearError("contact-email");
                      }}
                      placeholder="olena.koval@example.com"
                    />
                    {errors["contact-email"] && (
                      <span className="passenger-field__error">
                        {errors["contact-email"]}
                      </span>
                    )}
                  </div>

                  <div className="passenger-field">
                    <label htmlFor="contact-phone">Номер телефону *</label>
                    <input
                      id="contact-phone"
                      required
                      type="tel"
                      maxLength={18}
                      autoComplete="tel"
                      className={
                        errors["contact-phone"] ? "passenger-input--error" : ""
                      }
                      aria-invalid={Boolean(errors["contact-phone"])}
                      value={phone}
                      onChange={(event) => {
                        setPhone(
                          event.target.value
                            .replace(/[^\d+\s()-]/g, "")
                            .slice(0, 18)
                        );
                        clearError("contact-phone");
                      }}
                      placeholder="+380 67 123 45 67"
                    />
                    {errors["contact-phone"] && (
                      <span className="passenger-field__error">
                        {errors["contact-phone"]}
                      </span>
                    )}
                  </div>
                </div>

                <p className="passenger-contact-hint">
                  Надішлемо квиток і повідомимо про важливі зміни у вашому рейсі.
                </p>
              </section>
            </div>

            {/* Права картка «Ваше замовлення» */}
            <aside className="order-summary" aria-label="Ваше замовлення">
              <h2>Ваше замовлення</h2>

              <div className="order-summary__route">
                <strong>
                  {route.from.city} → {route.to.city}
                </strong>
                <span>
                  {travelDate ? `${travelDate} · ` : ""}Поїзд{" "}
                  {route.trainNumber}
                </span>
              </div>

              <div className="order-summary__divider" />

              <dl className="order-summary__details">
                <div>
                  <dt>Поїзд</dt>
                  <dd>{route.trainNumber}</dd>
                </div>
                <div>
                  <dt>Вагон / місце</dt>
                  <dd>{seatLabels}</dd>
                </div>
                <div>
                  <dt>{passengerCount === 1 ? "Пасажир" : "Пасажири"}</dt>
                  <dd>
                    {filledPassengerNames.length
                      ? filledPassengerNames.join(", ")
                      : "Не вказано"}
                  </dd>
                </div>
              </dl>

              <div className="order-summary__divider" />

              <ul className="order-summary__prices">
                <li>
                  <span>
                    {passengerCount === 1
                      ? "Квиток"
                      : `Квитки × ${passengerCount}`}
                  </span>
                  <strong>{totalPrice} ₴</strong>
                </li>
                <li>
                  <span>Ручна поклажа</span>
                  <span className="order-summary__included">Включено</span>
                </li>
              </ul>

              <div className="order-summary__total">
                <span>Разом</span>
                <strong>{totalPrice} ₴</strong>
              </div>

              <button type="submit" className="order-summary__submit">
                <span>Перейти до оплати</span>
                <ArrowRight size={17} strokeWidth={2.2} />
              </button>

              <p className="order-summary__footnote">
                {getPassengerLabel(passengerCount)} · усі суми в гривнях
              </p>
            </aside>
          </form>

          {/* Блок підтримки */}
          <section className="help-strip">
            <div className="help-strip__text">
              <strong>Потрібна допомога з квитком?</strong>
              <span>Ми поруч на кожному етапі подорожі.</span>
            </div>
            <Link to="/faq" className="help-strip__btn">
              Написати в підтримку
            </Link>
          </section>

          <CompactFooter bordered={false} />
        </div>
      </main>
    </>
  );
}

export default Passengers;