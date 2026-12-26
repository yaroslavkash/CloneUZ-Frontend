import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import Header from "../../components/Header/Header";
import SimpleFooter from "../../components/SimpleFooter/SimpleFooter";
import ETicketCard from "../../components/ETicketCard/ETicketCard";
import { routes } from "../../data/mockData";
import { processPayment } from "../../api/seats";
import { useAuth } from "../../context/AuthContext";
import {
  ArrowDown,
  ArrowRight,
  ArrowUpRight,
  Check,
  ChevronRight,
} from "lucide-react";
import "./Payment.css";

type Passenger = {
  firstName: string;
  lastName: string;
};

type SelectedSeat = {
  wagonNumber: number;
  seatNumber: number;
};

type PaymentMethod = "card" | "apple" | "google";
type PaymentPlan = "once" | "discount";

type StoredTicket = {
  id: string;
  tripId: string;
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
  createdAt: string;
};

type PaidTicketSnapshot = {
  ticketCode: string;
  email: string;
  passengerNames: string;
  documentLabel: string;
  fromCity: string;
  toCity: string;
  dateLabel: string;
  depTime: string;
  arrTime: string;
  duration: string;
  trainNumber: string;
  wagonLabel: string;
  seatLabel: string;
  compactSeatLabels: string;
  baseTotal: number;
  total: number;
  passengerCount: number;
};

function readSession<T>(key: string, fallback: T): T {
  try {
    const value = sessionStorage.getItem(key);
    return value ? (JSON.parse(value) as T) : fallback;
  } catch {
    return fallback;
  }
}

type LegacyPassenger = {
  firstName?: string;
  lastName?: string;
  email?: string;
  phone?: string;
};

function formatUkrainianDate(date: Date): string {
  return date.toLocaleDateString("uk-UA", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  });
}

function formatExpiry(value: string): string {
  const digits = value.replace(/\D/g, "").slice(0, 4);
  if (digits.length <= 2) return digits;
  return `${digits.slice(0, 2)} / ${digits.slice(2)}`;
}

function Payment() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("card");
  const [paymentPlan, setPaymentPlan] = useState<PaymentPlan>("once");
  const [cardNumber, setCardNumber] = useState("");
  const [cardExpiry, setCardExpiry] = useState("");
  const [cardCvc, setCardCvc] = useState("");
  const [agreed, setAgreed] = useState(true);

  const [finishing, setFinishing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [paidTicket, setPaidTicket] = useState<PaidTicketSnapshot | null>(null);

  const route =
    routes.find((item) => item.id === params.get("routeId")) ?? routes[0];

  const routeAny = route as unknown as {
    date?: string;
    departureDate?: string;
    departureTime?: string;
    arrivalTime?: string;
    duration?: string;
    from?: { time?: string };
    to?: { time?: string };
  };

  const seats = params.get("seats") || "";
  const passengers = readSession<Passenger[]>("trainroute:passengers", []);
  const contact = readSession<{ email?: string; phone?: string }>(
    "trainroute:contact",
    {}
  );
  const selectedSeats = readSession<SelectedSeat[]>(
    "trainroute:selectedSeats",
    []
  );
  const tripId = sessionStorage.getItem("trainroute:tripId") || "";
  const passenger = readSession<LegacyPassenger>("trainroute:passenger", {});

  const displayedPassengers = passengers.length
    ? passengers
    : passenger.firstName || passenger.lastName
      ? [passenger]
      : [];

  const passengerNames =
    displayedPassengers
      .map((p) => [p.firstName, p.lastName].filter(Boolean).join(" "))
      .filter(Boolean)
      .join(", ") || "Пасажир";

  const seatLabels = selectedSeats.length
    ? selectedSeats
      .map((seat) => `вагон ${seat.wagonNumber} · місце ${seat.seatNumber}`)
      .join(", ")
    : seats
      ? `місце ${seats}`
      : "—";

  const compactSeatLabels = selectedSeats.length
    ? selectedSeats
      .map((seat) => `${seat.wagonNumber} / ${seat.seatNumber}`)
      .join(", ")
    : seats || "—";

  const uniqueWagons = Array.from(
    new Set(selectedSeats.map((s) => String(s.wagonNumber).padStart(2, "0")))
  ).join(", ");

  const seatNumbersOnly = selectedSeats.length
    ? selectedSeats.map((s) => String(s.seatNumber)).join(", ")
    : seats || "—";

  const passengerCount =
    selectedSeats.length ||
    displayedPassengers.length ||
    seats.split(",").filter(Boolean).length ||
    1;

  const baseTotal = route.price * Math.max(1, passengerCount);
  const total =
    paymentPlan === "discount" ? Math.round(baseTotal * 0.95) : baseTotal;

  const rawDate = routeAny.date || routeAny.departureDate || params.get("date");
  const departureDate = rawDate
    ? new Date(rawDate)
    : new Date(Date.now() + 24 * 60 * 60 * 1000);
  const safeDate = Number.isNaN(departureDate.getTime())
    ? new Date(Date.now() + 24 * 60 * 60 * 1000)
    : departureDate;

  const depTime = routeAny.departureTime || routeAny.from?.time || "08:00";
  const arrTime = routeAny.arrivalTime || routeAny.to?.time || "12:00";
  const duration = routeAny.duration || "";
  const dateLabel = formatUkrainianDate(safeDate);
  const displayEmail =
    contact.email || passenger.email || user?.email || "вашу пошту";

  const handleCardChange = (value: string) => {
    const digits = value.replace(/\D/g, "").slice(0, 16);
    const formatted = digits.replace(/(\d{4})(?=\d)/g, "$1 ");
    setCardNumber(formatted);
  };

  const savePurchasedTicket = () => {
    const seatMeta = selectedSeats.length
      ? selectedSeats
        .map((s) => `вагон ${s.wagonNumber}, місце ${s.seatNumber}`)
        .join(" · ")
      : seatLabels;

    const passengersLabel =
      passengerCount === 1
        ? "1 пасажир"
        : passengerCount >= 2 && passengerCount <= 4
          ? `${passengerCount} пасажири`
          : `${passengerCount} пасажирів`;

    const newTicket: StoredTicket = {
      id: `ticket-${Date.now()}`,
      tripId,
      departureIso: safeDate.toISOString(),
      dateLabel,
      year: String(safeDate.getFullYear()),
      fromCity: route.from.city,
      toCity: route.to.city,
      trainMeta: `№ ${route.trainNumber}`,
      timeRange: `${depTime} — ${arrTime}`,
      seatMeta,
      price: total,
      passengersLabel,
      createdAt: new Date().toISOString(),
    };

    const storageKey = user
      ? `trainroute:tickets:${user.id}`
      : "trainroute:tickets:guest";

    try {
      const existingRaw = localStorage.getItem(storageKey);
      const existing: StoredTicket[] = existingRaw
        ? JSON.parse(existingRaw)
        : [];
      localStorage.setItem(
        storageKey,
        JSON.stringify([newTicket, ...existing])
      );
    } catch {
      localStorage.setItem(storageKey, JSON.stringify([newTicket]));
    }
  };

  const handlePay = async () => {
    if (finishing) return;

    if (!agreed) {
      setError("Підтвердьте згоду з умовами перевезення.");
      return;
    }

    if (!tripId || !selectedSeats.length) {
      setError("Не знайдено активне бронювання. Оберіть місця заново.");
      return;
    }

    const cleanCard =
      paymentMethod === "card"
        ? cardNumber.replace(/\D/g, "")
        : "4242424242424242";

    if (paymentMethod === "card" && cleanCard.length < 16) {
      setError("Введіть коректний номер картки (16 цифр).");
      return;
    }

    setError(null);
    setFinishing(true);

    try {
      const groupedSeats = selectedSeats.reduce<Record<number, number[]>>(
        (groups, seat) => {
          if (!groups[seat.wagonNumber]) {
            groups[seat.wagonNumber] = [];
          }
          groups[seat.wagonNumber].push(seat.seatNumber);
          return groups;
        },
        {}
      );

      for (const [wagonNumber, wagonSeats] of Object.entries(groupedSeats)) {
        await processPayment({
          tripId,
          wagonNumber: Number(wagonNumber),
          seats: wagonSeats,
          amount:
            paymentPlan === "discount"
              ? Math.round(route.price * wagonSeats.length * 0.95)
              : route.price * wagonSeats.length,
          cardNumber: cleanCard,
        });
      }

      savePurchasedTicket();

      const ticketCode = `ZL-${safeDate.getFullYear().toString().slice(-2)}${String(
        safeDate.getMonth() + 1
      ).padStart(2, "0")}${String(safeDate.getDate()).padStart(2, "0")}-${String(
        route.trainNumber
      ).slice(0, 4)}`;

      setPaidTicket({
        ticketCode,
        email: displayEmail,
        passengerNames,
        documentLabel: "ID-картка · •••• 4821",
        fromCity: route.from.city,
        toCity: route.to.city,
        dateLabel,
        depTime,
        arrTime,
        duration,
        trainNumber: String(route.trainNumber),
        wagonLabel: uniqueWagons || "01",
        seatLabel: seatNumbersOnly,
        compactSeatLabels,
        baseTotal,
        total,
        passengerCount,
      });

      [
        "trainroute:passenger",
        "trainroute:passengers",
        "trainroute:contact",
        "trainroute:selectedSeats",
        "trainroute:routeId",
        "trainroute:tripId",
      ].forEach((key) => sessionStorage.removeItem(key));
    } catch (err: unknown) {
      const message =
        (err as { response?: { data?: { message?: string; error?: string } } })
          ?.response?.data?.message ||
        (err as { response?: { data?: { message?: string; error?: string } } })
          ?.response?.data?.error ||
        "Помилка під час оплати. Перевірте, чи не закінчився час бронювання.";

      setError(message);
    } finally {
      setFinishing(false);
    }
  };

  const isPaid = Boolean(paidTicket);

  const steps = [
    { label: "Маршрут", done: true, active: false },
    { label: "Місця", done: true, active: false },
    { label: "Пасажир", done: true, active: false },
    { label: "Оплата", done: isPaid, active: !isPaid, num: 4 },
    { label: "Квиток", done: false, active: isPaid, num: 5 },
  ];

  return (
    <>
      <Header />

      <main className="pay-page">
        <div className="pay-container">
          {/* Хлібні крихти + степер */}
          <div className="pay-topbar">
            <nav className="pay-breadcrumb" aria-label="Навігаційний шлях">
              <Link to="/">Головна</Link>
              <ChevronRight size={13} />
              <Link to="/search">Пошук квитків</Link>
              <ChevronRight size={13} />
              <span aria-current="page">
                {isPaid ? "Електронний квиток" : "Оплата"}
              </span>
            </nav>

            <div className="pay-steps" aria-label="Етапи бронювання">
              {steps.map((step, index) => (
                <div
                  key={step.label}
                  className={`pay-step ${step.done || step.active ? "pay-step--active" : ""
                    }`}
                >
                  <span className="pay-step__badge">
                    {step.done ? (
                      <Check size={13} strokeWidth={2.8} />
                    ) : (
                      step.num ?? index + 1
                    )}
                  </span>
                  <span className="pay-step__label">{step.label}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Заголовок */}
          <header className="pay-heading">
            <h1>
              {isPaid ? "Квиток ваш. Щасливої дороги!" : "Майже в дорозі"}
            </h1>
            <p>
              {isPaid
                ? `Ми надіслали квиток на ${paidTicket?.email}.`
                : "Перевірте замовлення та оберіть зручний спосіб оплати."}
            </p>
          </header>

          {/* Смужка маршруту */}
          <div className="pay-route-bar">
            <strong className="pay-route-bar__cities">
              {isPaid ? paidTicket?.fromCity : route.from.city} →{" "}
              {isPaid ? paidTicket?.toCity : route.to.city}
            </strong>
            <span className="pay-route-bar__meta">
              {isPaid ? paidTicket?.dateLabel : dateLabel}
            </span>
            <span className="pay-route-bar__meta">
              {isPaid ? paidTicket?.depTime : depTime} —{" "}
              {isPaid ? paidTicket?.arrTime : arrTime}
              {(isPaid ? paidTicket?.duration : duration)
                ? ` · ${isPaid ? paidTicket?.duration : duration}`
                : ""}
            </span>
            <span className="pay-route-bar__meta">
              № {isPaid ? paidTicket?.trainNumber : route.trainNumber}
            </span>
            <Link
              to={isPaid ? "/search" : `/seats?routeId=${route.id}`}
              className="pay-route-bar__edit"
            >
              Змінити
            </Link>
          </div>

          {paidTicket ? (
            /* === СТОРІНКА ПІДТВЕРДЖЕНОГО ЕЛЕКТРОННОГО КВИТКА === */
            <>
              <div className="pay-grid">
                <ETicketCard ticket={paidTicket} />

                <aside className="pay-summary pay-summary--confirmed">
                  <h2>Подорож підтверджено</h2>

                  <div className="pay-summary__route">
                    <strong>
                      {paidTicket.fromCity} → {paidTicket.toCity}
                    </strong>
                    <span>
                      {paidTicket.dateLabel} · {paidTicket.depTime} —{" "}
                      {paidTicket.arrTime}
                    </span>
                  </div>

                  <div className="pay-summary__meta">
                    <div className="pay-summary__row">
                      <span>Поїзд</span>
                      <strong>№ {paidTicket.trainNumber}</strong>
                    </div>
                    <div className="pay-summary__row">
                      <span>Вагон / місце</span>
                      <strong>{paidTicket.compactSeatLabels}</strong>
                    </div>
                    <div className="pay-summary__row">
                      <span>Пасажир</span>
                      <strong>{paidTicket.passengerNames}</strong>
                    </div>
                  </div>

                  <div className="pay-summary__prices">
                    <div className="pay-summary__row">
                      <span>Квитки ({paidTicket.passengerCount})</span>
                      <strong>{paidTicket.baseTotal} ₴</strong>
                    </div>
                    <div className="pay-summary__row">
                      <span>Ручна поклажа</span>
                      <strong>Включено</strong>
                    </div>
                  </div>

                  <div className="pay-summary__total">
                    <span>Сплачено</span>
                    <strong>{paidTicket.total} ₴</strong>
                  </div>

                  <button
                    type="button"
                    className="pay-submit-btn"
                    onClick={() => window.print()}
                  >
                    <span>Завантажити PDF</span>
                    <ArrowDown size={17} strokeWidth={2.2} />
                  </button>

                  <small className="pay-summary__foot">
                    Квиток збережено в особистому кабінеті
                  </small>
                </aside>
              </div>

              {/* Нижні картки */}
              <div className="eticket-bottom-grid">
                <div className="eticket-info-box">
                  <h3>Усе готово до подорожі</h3>
                  <p>
                    Збережіть квиток на телефон і візьміть документ пасажира.
                    Час відправлення та прибуття — місцевий.
                  </p>
                </div>

                <div className="eticket-actions-box">
                  <span className="eticket-actions-box__title">
                    Квиток завжди поруч
                  </span>
                  <div className="eticket-actions-box__links">
                    <button
                      type="button"
                      className="eticket-text-link"
                      onClick={() => window.print()}
                    >
                      <span>Друкувати</span>
                      <ArrowUpRight size={15} />
                    </button>
                    <button
                      type="button"
                      className="eticket-text-link"
                      onClick={() =>
                        navigate("/account", { state: { tab: "trips" } })
                      }
                    >
                      <span>Мої подорожі</span>
                      <ArrowRight size={15} />
                    </button>
                  </div>
                </div>
              </div>
            </>
          ) : (
            /* === СТОРІНКА ОПЛАТИ === */
            <>
              <div className="pay-grid">
                <div className="pay-left">
                  <section className="pay-card">
                    <h2>Ваш квиток у деталях</h2>
                    <p className="pay-card__sub">
                      {passengerNames} · {seatLabels}
                    </p>

                    <div className="pay-detail-list">
                      <div className="pay-detail-row">
                        <span>Проїзд · {passengerCount} пас.</span>
                        <strong>{baseTotal} ₴</strong>
                      </div>
                      <div className="pay-detail-row">
                        <span>Ручна поклажа</span>
                        <strong>Включено</strong>
                      </div>
                      <div className="pay-detail-row">
                        <span>Оформлення онлайн</span>
                        <strong>0 ₴</strong>
                      </div>
                      {paymentPlan === "discount" && (
                        <div className="pay-detail-row">
                          <span>Знижка за планом (−5%)</span>
                          <strong>−{baseTotal - total} ₴</strong>
                        </div>
                      )}
                    </div>

                    <div className="pay-detail-total">
                      <span>Загальна вартість</span>
                      <strong>{total} ₴</strong>
                    </div>
                  </section>

                  <section className="pay-card">
                    <h2>Як вам зручніше оплатити?</h2>

                    <div className="pay-methods" role="tablist">
                      <button
                        type="button"
                        role="tab"
                        aria-selected={paymentMethod === "card"}
                        className={`pay-method-btn ${paymentMethod === "card" ? "active" : ""
                          }`}
                        onClick={() => setPaymentMethod("card")}
                      >
                        Банківська картка
                      </button>
                      <button
                        type="button"
                        role="tab"
                        aria-selected={paymentMethod === "apple"}
                        className={`pay-method-btn ${paymentMethod === "apple" ? "active" : ""
                          }`}
                        onClick={() => setPaymentMethod("apple")}
                      >
                        Apple Pay
                      </button>
                      <button
                        type="button"
                        role="tab"
                        aria-selected={paymentMethod === "google"}
                        className={`pay-method-btn ${paymentMethod === "google" ? "active" : ""
                          }`}
                        onClick={() => setPaymentMethod("google")}
                      >
                        Google Pay
                      </button>
                    </div>

                    {paymentMethod === "card" ? (
                      <div className="pay-card-form">
                        <div className="pay-field">
                          <label htmlFor="pay-card-number">Номер картки</label>
                          <input
                            id="pay-card-number"
                            type="text"
                            inputMode="numeric"
                            placeholder="0000 0000 0000 0000"
                            value={cardNumber}
                            onChange={(e) => handleCardChange(e.target.value)}
                            disabled={finishing}
                          />
                        </div>

                        <div className="pay-field-row">
                          <div className="pay-field">
                            <label htmlFor="pay-card-expiry">Термін дії</label>
                            <input
                              id="pay-card-expiry"
                              type="text"
                              inputMode="numeric"
                              placeholder="MM / РР"
                              maxLength={7}
                              value={cardExpiry}
                              onChange={(e) =>
                                setCardExpiry(formatExpiry(e.target.value))
                              }
                              disabled={finishing}
                            />
                          </div>

                          <div className="pay-field">
                            <label htmlFor="pay-card-cvc">Код CVC</label>
                            <input
                              id="pay-card-cvc"
                              type="password"
                              inputMode="numeric"
                              placeholder="•••"
                              maxLength={3}
                              value={cardCvc}
                              onChange={(e) =>
                                setCardCvc(
                                  e.target.value.replace(/\D/g, "").slice(0, 3)
                                )
                              }
                              disabled={finishing}
                            />
                          </div>
                        </div>
                      </div>
                    ) : (
                      <p className="pay-wallet-note">
                        Натисніть «Сплатити {total} ₴» праворуч, щоб підтвердити
                        оплату через{" "}
                        {paymentMethod === "apple" ? "Apple Pay" : "Google Pay"}
                        .
                      </p>
                    )}

                    <label className="pay-checkbox">
                      <input
                        type="checkbox"
                        checked={agreed}
                        onChange={(e) => setAgreed(e.target.checked)}
                      />
                      <span className="pay-checkbox__box">
                        {agreed && <Check size={12} strokeWidth={3} />}
                      </span>
                      <span className="pay-checkbox__text">
                        Погоджуюся з{" "}
                        <Link to="/privacy">умовами перевезення</Link> та
                        правилами повернення.
                      </span>
                    </label>

                    <p className="pay-secure-note">
                      Дані картки обробляє платіжний сервіс. Оплата захищена.
                    </p>
                  </section>
                </div>

                <aside className="pay-summary">
                  <h2>Ваше замовлення</h2>

                  <div className="pay-summary__route">
                    <strong>
                      {route.from.city} → {route.to.city}
                    </strong>
                    <span>
                      {dateLabel} · {depTime} — {arrTime}
                    </span>
                  </div>

                  <div className="pay-summary__meta">
                    <div className="pay-summary__row">
                      <span>Поїзд</span>
                      <strong>№ {route.trainNumber}</strong>
                    </div>
                    <div className="pay-summary__row">
                      <span>Вагон / місце</span>
                      <strong>{compactSeatLabels}</strong>
                    </div>
                    <div className="pay-summary__row">
                      <span>Пасажир</span>
                      <strong>{passengerNames}</strong>
                    </div>
                  </div>

                  <div className="pay-summary__prices">
                    <div className="pay-summary__row">
                      <span>Квитки ({passengerCount})</span>
                      <strong>{baseTotal} ₴</strong>
                    </div>
                    <div className="pay-summary__row">
                      <span>Ручна поклажа</span>
                      <strong>Включено</strong>
                    </div>
                  </div>

                  <div className="pay-summary__total">
                    <span>Разом</span>
                    <strong>{total} ₴</strong>
                  </div>

                  {error && (
                    <p className="pay-error" role="alert">
                      {error}
                    </p>
                  )}

                  <button
                    type="button"
                    className="pay-submit-btn"
                    onClick={handlePay}
                    disabled={finishing}
                  >
                    <span>
                      {finishing ? "Обробка оплати..." : `Сплатити ${total} ₴`}
                    </span>
                    {!finishing && <ArrowRight size={17} strokeWidth={2.2} />}
                  </button>

                  <div className="pay-plan">
                    <span className="pay-plan__title">План оплати</span>

                    <button
                      type="button"
                      className={`pay-plan__option ${paymentPlan === "once" ? "active" : ""
                        }`}
                      onClick={() => setPaymentPlan("once")}
                    >
                      <span className="pay-checkbox__box">
                        {paymentPlan === "once" && (
                          <Check size={12} strokeWidth={3} />
                        )}
                      </span>
                      <span>Одноразова оплата</span>
                    </button>

                    <button
                      type="button"
                      className={`pay-plan__option ${paymentPlan === "discount" ? "active" : ""
                        }`}
                      onClick={() => setPaymentPlan("discount")}
                    >
                      <span className="pay-checkbox__box">
                        {paymentPlan === "discount" && (
                          <Check size={12} strokeWidth={3} />
                        )}
                      </span>
                      <span>План зі знижкою</span>
                    </button>
                  </div>

                  <small className="pay-summary__foot">
                    {passengerCount}{" "}
                    {passengerCount === 1
                      ? "пасажир"
                      : passengerCount >= 2 && passengerCount <= 4
                        ? "пасажири"
                        : "пасажирів"}{" "}
                    · усі суми в гривнях
                  </small>
                </aside>
              </div>

              <div className="pay-help-banner">
                <div>
                  <strong>Потрібна допомога з квитком?</strong>
                  <p>Ми поруч на кожному етапі подорожі.</p>
                </div>
                <Link to="/faq" className="pay-support-btn">
                  Написати в підтримку
                </Link>
              </div>
            </>
          )}

          <SimpleFooter />
        </div>
      </main>
    </>
  );
}

export default Payment;