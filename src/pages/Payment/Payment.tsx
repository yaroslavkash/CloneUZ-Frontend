
import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import Header from "../../components/Header/Header";
import { routes } from "../../data/mockData";
import { releaseSeats } from "../../api/seats";
import { ArrowLeft, CheckCircle2 } from "lucide-react";
import "../SeatSelection/BookingFlow.css";

type Passenger = {
  firstName: string;
  lastName: string;
};

type SelectedSeat = {
  wagonNumber: number;
  seatNumber: number;
};

function readSession<T>(key: string, fallback: T): T {
  try {
    const value = sessionStorage.getItem(key);
    return value ? JSON.parse(value) as T : fallback;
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
function Payment() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const [finishing, setFinishing] = useState(false);

  const route =
    routes.find(item => item.id === params.get("routeId")) ?? routes[0];

  const seats = params.get("seats") || "";

  const passengers = readSession<Passenger[]>(
    "trainroute:passengers",
    []
  );

  const contact = readSession<{
    email?: string;
    phone?: string;
  }>("trainroute:contact", {});

  const selectedSeats = readSession<SelectedSeat[]>(
    "trainroute:selectedSeats",
    []
  );

  const tripId =
    sessionStorage.getItem("trainroute:tripId") || "";

  const passenger = readSession<LegacyPassenger>(
    "trainroute:passenger",
    {}
  );

  const displayedPassengers = passengers.length
    ? passengers
    : passenger.firstName || passenger.lastName
      ? [passenger]
      : [];

  const seatLabels = selectedSeats.length
    ? selectedSeats.map(
      seat => `${seat.wagonNumber}-${seat.seatNumber}`
    ).join(", ")
    : seats || "—";

  const passengerCount = selectedSeats.length ||
    displayedPassengers.length ||
    seats.split(",").filter(Boolean).length;

  const total = route.price * Math.max(1, passengerCount);

  const finishDemo = async () => {
    if (finishing) return;

    setFinishing(true);

    try {
      if (tripId && selectedSeats.length) {
        const groupedSeats = selectedSeats.reduce<
          Record<number, number[]>
        >((groups, seat) => {
          if (!groups[seat.wagonNumber]) {
            groups[seat.wagonNumber] = [];
          }

          groups[seat.wagonNumber].push(seat.seatNumber);
          return groups;
        }, {});

        await Promise.allSettled(
          Object.entries(groupedSeats).map(
            ([wagonNumber, wagonSeats]) =>
              releaseSeats(
                tripId,
                Number(wagonNumber),
                wagonSeats
              )
          )
        );
      }
    } finally {
      [
        "trainroute:passenger",
        "trainroute:passengers",
        "trainroute:contact",
        "trainroute:selectedSeats",
        "trainroute:routeId",
        "trainroute:tripId",
      ].forEach(key => sessionStorage.removeItem(key));

      navigate("/");
    }
  };

  return (
    <>
      <Header />

      <main className="flow-page">
        <Link
          to={`/passengers?routeId=${route.id}&seats=${encodeURIComponent(seats)}`}
          className="flow-back"
        >
          <ArrowLeft size={16} />
          До даних пасажирів
        </Link>

        <div className="flow-heading">
          <span>КРОК 3 З 3</span>
          <h1>Підтвердження замовлення</h1>
          <p>
            Перевірте інформацію перед завершенням
            демонстраційного оформлення.
          </p>
        </div>

        <div className="flow-layout">
          <section className="order-confirmation">
            <CheckCircle2 size={34} />

            <h2>Перевірте дані замовлення</h2>

            <p>
              Це демонстраційне оформлення. Реальна оплата
              наразі не виконується.
            </p>

            <h3>Пасажири</h3>

            {displayedPassengers.length > 0 ? (
              displayedPassengers.map((item, index) => (
                <div className="summary-line" key={index}>
                  <span>Пасажир {index + 1}</span>
                  <strong>
                    {[item.firstName, item.lastName]
                      .filter(Boolean)
                      .join(" ")}
                  </strong>
                </div>
              ))
            ) : (
              <p>Дані пасажирів не знайдені.</p>
            )}

            <div className="summary-line">
              <span>Email</span>
              <strong>
                {contact.email || passenger.email || "—"}
              </strong>
            </div>

            <div className="summary-line">
              <span>Телефон</span>
              <strong>
                {contact.phone || passenger.phone || "—"}
              </strong>
            </div>

            <button
              className="flow-primary"
              type="button"
              onClick={finishDemo}
              disabled={finishing}
            >
              {finishing
                ? "Завершення..."
                : "Завершити демонстрацію"}
            </button>
          </section>

          <aside className="flow-summary">
            <h2>Підсумок</h2>

            <p>
              {route.from.city} <span>→</span> {route.to.city}
            </p>

            <div className="summary-line">
              <span>Поїзд</span>
              <strong>{route.trainNumber}</strong>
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
              <strong>{total} ₴</strong>
            </div>
          </aside>
        </div>
      </main>
    </>
  );
}

export default Payment;
