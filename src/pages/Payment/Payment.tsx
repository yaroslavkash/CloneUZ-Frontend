import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import Header from "../../components/Header/Header";
import { routes } from "../../data/mockData";
import { releaseSeats } from "../../api/seats";
import { getDraftTotalPrice } from "../../api/price";
import { getTicketDraft } from "../../api/routes";
import type { TicketsAnswer } from "../../types/Route";
import { ArrowLeft, CheckCircle2, Printer, Ticket } from "lucide-react";
import "../SeatSelection/BookingFlow.css";

type Passenger = {
  firstName: string;
  lastName: string;
};

type SelectedSeat = {
  wagonNumber: number;
  seatNumber: number;
};

type LegacyPassenger = {
  firstName?: string;
  lastName?: string;
  email?: string;
  phone?: string;
};

type IssuedTicket = {
  orderNumber: string;
  issuedAt: string;
  fromCity: string;
  toCity: string;
  trainNumber: string;
  passengers: LegacyPassenger[];
  email: string;
  phone: string;
  seatLabels: string;
  total: number;
  draftId?: string;
};

function readSession<T>(key: string, fallback: T): T {
  try {
    const value = sessionStorage.getItem(key);
    return value ? (JSON.parse(value) as T) : fallback;
  } catch {
    return fallback;
  }
}

function Payment() {
  const [params] = useSearchParams();
  const navigate = useNavigate();

  const [finishing, setFinishing] = useState(false);
  const [loadingDraft, setLoadingDraft] = useState(false);
  const [draftError, setDraftError] = useState("");
  const [ticketDraft, setTicketDraft] = useState<TicketsAnswer | null>(null);
  const [serverTotalPrice, setServerTotalPrice] = useState<number | null>(null);
  const [issuedTicket, setIssuedTicket] = useState<IssuedTicket | null>(null);

  const route =
    routes.find(item => item.id === params.get("routeId")) ?? routes[0];

  const seatsParam = params.get("seats") || "";

  const draftId = useMemo(
    () =>
      params.get("draftId")?.trim() ||
      params.get("customTicketId")?.trim() ||
      sessionStorage.getItem("trainroute:draftId")?.trim() ||
      sessionStorage.getItem("trainroute:customTicketId")?.trim() ||
      "",
    [params]
  );

  const tripId =
    params.get("tripId")?.trim() ||
    ticketDraft?.tripsId?.[0]?.trim() ||
    sessionStorage.getItem("trainroute:tripId")?.trim() ||
    "";

  const passengers = readSession<Passenger[]>("trainroute:passengers", []);
  const contact = readSession<{ email?: string; phone?: string }>(
    "trainroute:contact",
    {}
  );
  const selectedSeats = readSession<SelectedSeat[]>(
    "trainroute:selectedSeats",
    []
  );
  const legacyPassenger = readSession<LegacyPassenger>(
    "trainroute:passenger",
    {}
  );

  useEffect(() => {
    if (!draftId) return;

    let cancelled = false;

    const loadDraftData = async () => {
      setLoadingDraft(true);
      setDraftError("");

      const [priceRes, draftRes] = await Promise.allSettled([
        getDraftTotalPrice(draftId),
        getTicketDraft(draftId),
      ]);

      if (cancelled) return;

      if (priceRes.status === "fulfilled") {
        setServerTotalPrice(priceRes.value);
        sessionStorage.setItem(
          `trainroute:totalPrice:${draftId}`,
          String(priceRes.value)
        );
        sessionStorage.setItem("trainroute:totalPrice", String(priceRes.value));
      }

      if (draftRes.status === "fulfilled") {
        setTicketDraft(draftRes.value);
        if (
          priceRes.status !== "fulfilled" &&
          typeof draftRes.value.price === "number" &&
          Number.isFinite(draftRes.value.price)
        ) {
          setServerTotalPrice(draftRes.value.price);
        }
      }

      if (
        priceRes.status === "rejected" &&
        draftRes.status === "rejected"
      ) {
        setDraftError(
          "Не вдалося отримати актуальну ціну або чернетку квитка."
        );
      }

      setLoadingDraft(false);
    };

    void loadDraftData();

    return () => {
      cancelled = true;
    };
  }, [draftId]);

  const displayedPassengers: LegacyPassenger[] =
    passengers.length > 0
      ? passengers
      : legacyPassenger.firstName || legacyPassenger.lastName
        ? [legacyPassenger]
        : [];

  const seatLabels = selectedSeats.length
    ? selectedSeats
        .map(seat => `${seat.wagonNumber}-${seat.seatNumber}`)
        .join(", ")
    : seatsParam || "—";

  const passengerCount =
    selectedSeats.length ||
    displayedPassengers.length ||
    seatsParam.split(",").filter(Boolean).length;

  const fromCity =
    ticketDraft?.stationFromName ||
    sessionStorage.getItem("trainroute:fromLabel") ||
    route.from.city;

  const toCity =
    ticketDraft?.stationToName ||
    sessionStorage.getItem("trainroute:toLabel") ||
    route.to.city;

  const trainNumber =
    ticketDraft?.number !== undefined
      ? String(ticketDraft.number)
      : sessionStorage.getItem("trainroute:trainNumber") || route.trainNumber;

  const emailValue = contact.email || legacyPassenger.email || "—";
  const phoneValue = contact.phone || legacyPassenger.phone || "—";

  const savedTotal = Number(
    (draftId && sessionStorage.getItem(`trainroute:totalPrice:${draftId}`)) ||
      sessionStorage.getItem("trainroute:totalPrice") ||
      "NaN"
  );

  const total =
    serverTotalPrice !== null
      ? serverTotalPrice
      : Number.isFinite(savedTotal) && savedTotal > 0
        ? savedTotal
        : typeof ticketDraft?.price === "number" && ticketDraft.price > 0
          ? ticketDraft.price
          : route.price * Math.max(1, passengerCount);

  const clearBookingSession = () => {
    const keysToRemove = [
      "trainroute:passenger",
      "trainroute:passengers",
      "trainroute:contact",
      "trainroute:selectedSeats",
      "trainroute:routeId",
      "trainroute:tripId",
      "trainroute:draftId",
      "trainroute:customTicketId",
      "trainroute:totalPrice",
      "trainroute:fromLabel",
      "trainroute:toLabel",
      "trainroute:trainNumber",
    ];
    if (draftId) {
      keysToRemove.push(`trainroute:totalPrice:${draftId}`);
    }
    keysToRemove.forEach(key => sessionStorage.removeItem(key));
  };

  const finishDemo = async () => {
    if (finishing) return;

    setFinishing(true);

    try {
      // TODO: замінити releaseSeats на реальний endpoint підтвердження/оплати квитка, коли він з'явиться на бекенді
      if (tripId && selectedSeats.length) {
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

        await Promise.allSettled(
          Object.entries(groupedSeats).map(([wagonNumber, wagonSeats]) =>
            releaseSeats(tripId, Number(wagonNumber), wagonSeats)
          )
        );
      }

      const orderNumber = `TR-${Date.now().toString().slice(-8)}`;
      const ticket: IssuedTicket = {
        orderNumber,
        issuedAt: new Date().toLocaleString("uk-UA"),
        fromCity,
        toCity,
        trainNumber,
        passengers: displayedPassengers,
        email: emailValue,
        phone: phoneValue,
        seatLabels,
        total,
        draftId: draftId || undefined,
      };

      setIssuedTicket(ticket);
      clearBookingSession();
    } finally {
      setFinishing(false);
    }
  };

  if (issuedTicket) {
    return (
      <>
        <Header />

        <main className="flow-page">
          <div className="flow-heading">
            <span>КВИТОК СФОРМОВАНО</span>
            <h1>Електронний квиток (демо)</h1>
            <p>
              Номер замовлення: <strong>{issuedTicket.orderNumber}</strong> ·{" "}
              {issuedTicket.issuedAt}
            </p>
          </div>

          <div className="flow-layout">
            <section className="order-confirmation">
              <Ticket size={34} />
              <h2>
                {issuedTicket.fromCity} → {issuedTicket.toCity}
              </h2>
              <p>Поїзд № {issuedTicket.trainNumber}</p>

              {issuedTicket.passengers.map((item, index) => (
                <div className="summary-line" key={index}>
                  <span>Пасажир {index + 1}</span>
                  <strong>
                    {[item.firstName, item.lastName].filter(Boolean).join(" ")}
                  </strong>
                </div>
              ))}

              <div className="summary-line">
                <span>Місця (вагон-місце)</span>
                <strong>{issuedTicket.seatLabels}</strong>
              </div>

              <div className="summary-line">
                <span>Email</span>
                <strong>{issuedTicket.email}</strong>
              </div>

              <div className="summary-line">
                <span>Телефон</span>
                <strong>{issuedTicket.phone}</strong>
              </div>

              <div className="summary-total">
                <span>Сума</span>
                <strong>{issuedTicket.total} ₴</strong>
              </div>

              <div style={{ display: "flex", gap: 12, marginTop: 20 }}>
                <button
                  className="flow-primary"
                  type="button"
                  onClick={() => window.print()}
                >
                  <Printer size={16} />
                  Друк / Зберегти PDF
                </button>

                <button
                  className="flow-secondary"
                  type="button"
                  onClick={() => navigate("/")}
                >
                  На головну
                </button>
              </div>
            </section>
          </div>
        </main>
      </>
    );
  }

  return (
    <>
      <Header />

      <main className="flow-page">
        <Link
          to={`/passengers?routeId=${route.id}&seats=${encodeURIComponent(seatsParam)}${
            draftId ? `&draftId=${encodeURIComponent(draftId)}` : ""
          }`}
          className="flow-back"
        >
          <ArrowLeft size={16} />
          До даних пасажирів
        </Link>

        <div className="flow-heading">
          <span>КРОК 3 З 3</span>
          <h1>Підтвердження замовлення</h1>
          <p>
            Перевірте інформацію перед завершенням демонстраційного оформлення.
          </p>
        </div>

        {draftError && (
          <p className="seat-error-message" role="alert">
            {draftError}
          </p>
        )}

        <div className="flow-layout">
          <section className="order-confirmation">
            <CheckCircle2 size={34} />

            <h2>Перевірте дані замовлення</h2>

            <p>
              Це демонстраційне оформлення. Реальна оплата наразі не
              виконується.
            </p>

            <h3>Пасажири</h3>

            {displayedPassengers.length > 0 ? (
              displayedPassengers.map((item, index) => (
                <div className="summary-line" key={index}>
                  <span>Пасажир {index + 1}</span>
                  <strong>
                    {[item.firstName, item.lastName].filter(Boolean).join(" ")}
                  </strong>
                </div>
              ))
            ) : (
              <p>Дані пасажирів не знайдені.</p>
            )}

            <div className="summary-line">
              <span>Email</span>
              <strong>{emailValue}</strong>
            </div>

            <div className="summary-line">
              <span>Телефон</span>
              <strong>{phoneValue}</strong>
            </div>

            <button
              className="flow-primary"
              type="button"
              onClick={finishDemo}
              disabled={finishing || loadingDraft}
            >
              {finishing ? "Завершення..." : "Завершити демонстрацію"}
            </button>
          </section>

          <aside className="flow-summary">
            <h2>Підсумок</h2>

            <p>
              {fromCity} <span>→</span> {toCity}
            </p>

            <div className="summary-line">
              <span>Поїзд</span>
              <strong>{trainNumber}</strong>
            </div>

            <div className="summary-line">
              <span>Пасажирів</span>
              <strong>{passengerCount}</strong>
            </div>

            <div className="summary-line">
              <span>Місця (вагон-місце)</span>
              <strong>{seatLabels}</strong>
            </div>

            <div className="summary-total">
              <span>Разом</span>
              <strong>{loadingDraft ? "..." : `${total} ₴`}</strong>
            </div>
          </aside>
        </div>
      </main>
    </>
  );
}

export default Payment;
