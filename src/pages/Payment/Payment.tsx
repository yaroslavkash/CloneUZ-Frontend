import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import Header from "../../components/Header/Header";
import SimpleFooter from "../../components/SimpleFooter/SimpleFooter";
import ETicketCard from "../../components/ETicketCard/ETicketCard";
import { routes } from "../../data/mockData";
import { useAuth } from "../../context/AuthContext";
import { getDraftTotalPrice } from "../../api/price";
import { processPayment, type PaymentMethodApi } from "../../api/payment";
import {
  createTicket,
  downloadTicketPdf,
  getTicketById,
  getTicketDraft,
  type TicketDraftResponse,
} from "../../api/ticket";
import type { TicketDto } from "../../types/Ticket";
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
  qrToken?: string;
};

type PaidTicketSnapshot = {
  ticketId: string;
  ticketCode: string;
  transactionId?: string;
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
  qrToken?: string;
};

type LegacyPassenger = {
  firstName?: string;
  lastName?: string;
  email?: string;
  phone?: string;
};

function readSession<T>(key: string, fallback: T): T {
  try {
    const value = sessionStorage.getItem(key);
    return value ? (JSON.parse(value) as T) : fallback;
  } catch {
    return fallback;
  }
}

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

function formatUah(amount: number): string {
  return Number.isInteger(amount) ? String(amount) : amount.toFixed(2);
}

function pickString(
  obj: Record<string, unknown> | null,
  ...keys: string[]
): string {
  if (!obj) return "";
  for (const key of keys) {
    const val = obj[key];
    if (typeof val === "string" && val.trim()) return val.trim();
  }
  return "";
}

function pickNumber(
  obj: Record<string, unknown> | null,
  ...keys: string[]
): number | null {
  if (!obj) return null;
  for (const key of keys) {
    const val = obj[key];
    if (typeof val === "number" && Number.isFinite(val)) return val;
  }
  return null;
}

function toApiPaymentMethod(method: PaymentMethod): PaymentMethodApi {
  switch (method) {
    case "apple":
      return "ApplePay";
    case "google":
      return "GooglePay";
    default:
      return "Card";
  }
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
  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const [loadingTicketData, setLoadingTicketData] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [draftData, setDraftData] = useState<TicketDraftResponse | null>(null);
  const [priceDraftTotal, setPriceDraftTotal] = useState<number | null>(null);
  const [apiTicket, setApiTicket] = useState<TicketDto | null>(null);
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

  const draftId = useMemo(
    () =>
      params.get("draftId")?.trim() ||
      params.get("customTicketId")?.trim() ||
      sessionStorage.getItem("trainroute:draftId")?.trim() ||
      sessionStorage.getItem("trainroute:customTicketId")?.trim() ||
      "",
    [params]
  );

  const ticketIdParam = useMemo(
    () =>
      params.get("ticketId")?.trim() ||
      sessionStorage.getItem("trainroute:ticketId")?.trim() ||
      "",
    [params]
  );

  const seatsParam = params.get("seats") || "";
  const passengers = readSession<Passenger[]>("trainroute:passengers", []);
  const contact = readSession<{ email?: string; phone?: string }>(
    "trainroute:contact",
    {}
  );
  const selectedSeats = useMemo(
    () => readSession<SelectedSeat[]>("trainroute:selectedSeats", []),
    []
  );
  const passenger = readSession<LegacyPassenger>("trainroute:passenger", {});

  const draftObj = (draftData as Record<string, unknown> | null) ?? null;

  const tripId =
    params.get("tripId")?.trim() ||
    pickString(draftObj, "tripId", "TripId") ||
    sessionStorage.getItem("trainroute:tripId")?.trim() ||
    "";

  const displayedPassengers: LegacyPassenger[] =
    passengers.length > 0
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
    : seatsParam
      ? `місце ${seatsParam}`
      : "—";

  const compactSeatLabels = selectedSeats.length
    ? selectedSeats
        .map((seat) => `${seat.wagonNumber} / ${seat.seatNumber}`)
        .join(", ")
    : seatsParam || "—";

  const uniqueWagons = Array.from(
    new Set(selectedSeats.map((s) => String(s.wagonNumber).padStart(2, "0")))
  ).join(", ");

  const seatNumbersOnly = selectedSeats.length
    ? selectedSeats.map((s) => String(s.seatNumber)).join(", ")
    : seatsParam || "—";

  const passengerCount =
    selectedSeats.length ||
    displayedPassengers.length ||
    seatsParam.split(",").filter(Boolean).length ||
    1;

  const rawDate =
    pickString(draftObj, "startDate", "StartDate", "date") ||
    routeAny.date ||
    routeAny.departureDate ||
    params.get("date");
  const departureDate = rawDate
    ? new Date(rawDate)
    : new Date(Date.now() + 24 * 60 * 60 * 1000);
  const safeDate = Number.isNaN(departureDate.getTime())
    ? new Date(Date.now() + 24 * 60 * 60 * 1000)
    : departureDate;

  const fromCity =
    apiTicket?.from ||
    pickString(draftObj, "from", "From", "stationFromName") ||
    sessionStorage.getItem("trainroute:fromLabel") ||
    route.from.city;

  const toCity =
    apiTicket?.to ||
    pickString(draftObj, "to", "To", "stationToName") ||
    sessionStorage.getItem("trainroute:toLabel") ||
    route.to.city;

  const trainNumber =
    (apiTicket?.trainNumber ? String(apiTicket.trainNumber) : "") ||
    pickString(draftObj, "trainNumber", "TrainNumber", "number") ||
    sessionStorage.getItem("trainroute:trainNumber") ||
    String(route.trainNumber);

  const depTime =
    apiTicket?.startTime ||
    pickString(draftObj, "startTime", "StartTime") ||
    routeAny.departureTime ||
    routeAny.from?.time ||
    "08:00";

  const arrTime =
    apiTicket?.endTime ||
    pickString(draftObj, "endTime", "EndTime") ||
    routeAny.arrivalTime ||
    routeAny.to?.time ||
    "12:00";

  const duration =
    apiTicket?.fullDuration ||
    pickString(draftObj, "fullDuration", "FullDuration") ||
    routeAny.duration ||
    "";

  const dateLabel = apiTicket?.startDate || formatUkrainianDate(safeDate);
  const displayEmail =
    contact.email || passenger.email || user?.email || "вашу пошту";

  const draftPrice = pickNumber(draftObj, "price", "Price");
  const savedTotal = Number(
    (draftId && sessionStorage.getItem(`trainroute:totalPrice:${draftId}`)) ||
      sessionStorage.getItem("trainroute:totalPrice") ||
      "NaN"
  );

  const baseTotal =
    priceDraftTotal !== null && priceDraftTotal > 0
      ? priceDraftTotal
      : apiTicket && apiTicket.price > 0
        ? apiTicket.price
        : draftPrice && draftPrice > 0
          ? draftPrice
          : Number.isFinite(savedTotal) && savedTotal > 0
            ? savedTotal
            : route.price * Math.max(1, passengerCount);

  const total =
    paymentPlan === "discount"
      ? Number((baseTotal * 0.95).toFixed(2))
      : baseTotal;

  const buildSnapshotFromTicketCreate = (
    dto: TicketDto,
    fallbackEmail: string,
    fallbackPassengers: string,
    fallbackDepDate: Date,
    fallbackDuration: string,
    fallbackPlan: PaymentPlan,
    transactionId?: string
  ): PaidTicketSnapshot => {
    const wagons = dto.wagonNumbers.length
      ? Array.from(
          new Set(dto.wagonNumbers.map((w) => String(w).padStart(2, "0")))
        ).join(", ")
      : "—";

    const seatNums = dto.seats.length
      ? dto.seats.map((s) => String(s)).join(", ")
      : "—";

    const compactSeats =
      dto.wagonNumbers.length && dto.seats.length
        ? dto.seats
            .map((seatNum, idx) => {
              const wagonNum =
                dto.wagonNumbers[idx] ?? dto.wagonNumbers[0] ?? "—";
              return `${wagonNum} / ${seatNum}`;
            })
            .join(", ")
        : dto.seats.length
          ? seatNums
          : wagons !== "—"
            ? wagons
            : "—";

    const fullName = [dto.firstName, dto.lastName].filter(Boolean).join(" ");
    const count = Math.max(1, dto.seats.length || passengerCount);

    const basePrice =
      dto.price > 0
        ? dto.price
        : priceDraftTotal !== null && priceDraftTotal > 0
          ? priceDraftTotal
          : route.price * count;

    const totalPrice =
      fallbackPlan === "discount"
        ? Number((basePrice * 0.95).toFixed(2))
        : basePrice;

    const code = dto.id
      ? `ZL-${dto.id.slice(0, 8).toUpperCase()}`
      : `ZL-${fallbackDepDate.getFullYear().toString().slice(-2)}${String(
          fallbackDepDate.getMonth() + 1
        ).padStart(2, "0")}${String(fallbackDepDate.getDate()).padStart(2, "0")}`;

    return {
      ticketId: dto.id,
      ticketCode: code,
      transactionId,
      email: fallbackEmail,
      passengerNames: fullName || fallbackPassengers,
      documentLabel: "ID-картка · •••• 4821",
      fromCity: dto.from || dto.fromOrigin || fromCity,
      toCity: dto.to || dto.toOrigin || toCity,
      dateLabel: dto.startDate || formatUkrainianDate(fallbackDepDate),
      depTime: dto.startTime || depTime,
      arrTime: dto.endTime || arrTime,
      duration: dto.fullDuration || fallbackDuration,
      trainNumber: dto.trainNumber ? String(dto.trainNumber) : trainNumber,
      wagonLabel: wagons,
      seatLabel: seatNums,
      compactSeatLabels: compactSeats,
      baseTotal: basePrice,
      total: totalPrice,
      passengerCount: count,
      qrToken: dto.qrToken || undefined,
    };
  };

  useEffect(() => {
    let cancelled = false;

    const loadTicketInfo = async () => {
      if (!draftId && !ticketIdParam) return;
      setLoadingTicketData(true);
      setError(null);

      try {
        if (draftId) {
          const [draftRes, priceRes] = await Promise.allSettled([
            getTicketDraft(draftId),
            getDraftTotalPrice(draftId),
          ]);

          if (cancelled) return;

          if (draftRes.status === "fulfilled") {
            setDraftData(draftRes.value);
          }

          if (priceRes.status === "fulfilled") {
            setPriceDraftTotal(priceRes.value);
            sessionStorage.setItem(
              `trainroute:totalPrice:${draftId}`,
              String(priceRes.value)
            );
            sessionStorage.setItem("trainroute:totalPrice", String(priceRes.value));
          } else if (draftRes.status === "rejected") {
            setError("Не вдалося завантажити дані чернетки або ціну з API.");
          }
        }

        if (ticketIdParam) {
          const dto = await getTicketById(ticketIdParam);
          if (cancelled) return;
          setApiTicket(dto);
          setPaidTicket(
            buildSnapshotFromTicketCreate(
              dto,
              displayEmail,
              passengerNames,
              safeDate,
              duration,
              paymentPlan
            )
          );
        }
      } catch (err: unknown) {
        if (!cancelled) {
          const message =
            (err as { response?: { data?: { message?: string } } })?.response
              ?.data?.message ||
            (err instanceof Error
              ? err.message
              : "Не вдалося завантажити дані квитка з API.");
          setError(message);
        }
      } finally {
        if (!cancelled) setLoadingTicketData(false);
      }
    };

    void loadTicketInfo();
    return () => {
      cancelled = true;
    };
  }, [draftId, ticketIdParam]);

  const handleCardChange = (value: string) => {
    const digits = value.replace(/\D/g, "").slice(0, 16);
    const formatted = digits.replace(/(\d{4})(?=\d)/g, "$1 ");
    setCardNumber(formatted);
  };

  const savePurchasedTicket = (
    dto: TicketDto,
    snapshot: PaidTicketSnapshot
  ) => {
    const seatMeta = dto.seats.length
      ? dto.seats
          .map((s, idx) => {
            const w = dto.wagonNumbers[idx] ?? dto.wagonNumbers[0] ?? "—";
            return `вагон ${w}, місце ${s}`;
          })
          .join(" · ")
      : seatLabels;

    const passengersLabel =
      snapshot.passengerCount === 1
        ? "1 пасажир"
        : snapshot.passengerCount >= 2 && snapshot.passengerCount <= 4
          ? `${snapshot.passengerCount} пасажири`
          : `${snapshot.passengerCount} пасажирів`;

    const newTicket: StoredTicket = {
      id: dto.id || `ticket-${Date.now()}`,
      tripId,
      departureIso: safeDate.toISOString(),
      dateLabel: snapshot.dateLabel,
      year: String(safeDate.getFullYear()),
      fromCity: snapshot.fromCity,
      toCity: snapshot.toCity,
      trainMeta: `№ ${snapshot.trainNumber}`,
      timeRange: `${snapshot.depTime} — ${snapshot.arrTime}`,
      seatMeta,
      price: snapshot.total,
      passengersLabel,
      createdAt: new Date().toISOString(),
      qrToken: dto.qrToken || undefined,
    };

    const storageKey = user
      ? `trainroute:tickets:${user.id}`
      : "trainroute:tickets:guest";

    try {
      const existingRaw = localStorage.getItem(storageKey);
      const existing: StoredTicket[] = existingRaw
        ? JSON.parse(existingRaw)
        : [];
      const deduped = existing.filter((item) => item.id !== newTicket.id);
      localStorage.setItem(
        storageKey,
        JSON.stringify([newTicket, ...deduped])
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

    if (!draftId) {
      setError(
        "Не знайдено чернетку квитка (draftId). Поверніться до вибору місць."
      );
      return;
    }

    if (!tripId) {
      setError("Не знайдено ідентифікатор рейсу (tripId).");
      return;
    }

    const groupedSeats = selectedSeats.reduce<Record<number, number[]>>(
      (acc, seat) => {
        if (!acc[seat.wagonNumber]) acc[seat.wagonNumber] = [];
        acc[seat.wagonNumber].push(seat.seatNumber);
        return acc;
      },
      {}
    );

    const wagonEntries = Object.entries(groupedSeats);
    if (wagonEntries.length === 0) {
      const fallbackSeats = seatsParam
        .split(",")
        .map((n) => Number(n.trim()))
        .filter((n) => Number.isFinite(n) && n > 0);
      if (fallbackSeats.length > 0) {
        wagonEntries.push(["1", fallbackSeats]);
      }
    }

    if (wagonEntries.length === 0) {
      setError("Не знайдено обрані місця для оплати.");
      return;
    }

    const cleanCard = cardNumber.replace(/\D/g, "");
    if (paymentMethod === "card") {
      if (cleanCard.length < 13) {
        setError("Введіть коректний номер картки.");
        return;
      }
      if (cardExpiry.replace(/\D/g, "").length < 4) {
        setError("Введіть коректний термін дії картки (MM / РР).");
        return;
      }
      if (cardCvc.length < 3) {
        setError("Введіть коректний код CVC (3 цифри).");
        return;
      }
    }

    setError(null);
    setFinishing(true);

    try {
      let lastTransactionId: string | undefined;
      const totalSeatCount = wagonEntries.reduce(
        (sum, [, list]) => sum + list.length,
        0
      );

      for (const [wagonNumberStr, wagonSeats] of wagonEntries) {
        const wagonNumber = Number(wagonNumberStr);
        const share =
          totalSeatCount > 0 ? total * (wagonSeats.length / totalSeatCount) : total;
        const paymentResult = await processPayment({
          tripId,
          wagonNumber,
          seats: wagonSeats,
          amount: Number(share.toFixed(2)),
          currency: "UAH",
          paymentMethod: toApiPaymentMethod(paymentMethod),
          cardNumber: paymentMethod === "card" ? cleanCard : "4242424242424242",
        });
        if (paymentResult.transactionId) {
          lastTransactionId = paymentResult.transactionId;
        }
      }

      const createdDto = await createTicket(draftId);
      setApiTicket(createdDto);

      const snapshot = buildSnapshotFromTicketCreate(
        createdDto,
        displayEmail,
        passengerNames,
        safeDate,
        duration,
        paymentPlan,
        lastTransactionId
      );

      setPaidTicket(snapshot);
      savePurchasedTicket(createdDto, snapshot);

      if (createdDto.id) {
        sessionStorage.setItem("trainroute:ticketId", createdDto.id);
      }

      [
        "trainroute:passenger",
        "trainroute:passengers",
        "trainroute:contact",
        "trainroute:selectedSeats",
        "trainroute:routeId",
        "trainroute:tripId",
        "trainroute:draftId",
        "trainroute:customTicketId",
        "trainroute:totalPrice",
        `trainroute:totalPrice:${draftId}`,
      ].forEach((key) => sessionStorage.removeItem(key));
    } catch (err: unknown) {
      const responseData = (
        err as {
          response?: {
            status?: number;
            data?: {
              message?: string;
              error?: string;
              title?: string;
              errors?: Record<string, string[]>;
            };
          };
        }
      )?.response;

      const validationDetails = responseData?.data?.errors
        ? Object.entries(responseData.data.errors)
            .map(([field, msgs]) => `${field}: ${msgs.join(", ")}`)
            .join(" | ")
        : "";

      const message =
        responseData?.status === 401
          ? "Потрібно увійти в акаунт для проведення оплати."
          : validationDetails ||
            responseData?.data?.message ||
            responseData?.data?.error ||
            responseData?.data?.title ||
            (err instanceof Error
              ? err.message
              : "Помилка під час оплати або оформлення квитка.");

      setError(message);
    } finally {
      setFinishing(false);
    }
  };

  const handleDownloadPdf = async () => {
    const idToDownload = paidTicket?.ticketId || apiTicket?.id || ticketIdParam;
    if (!idToDownload) {
      window.print();
      return;
    }

    setDownloadingPdf(true);
    setError(null);
    try {
      await downloadTicketPdf(idToDownload, `ticket-${idToDownload}.pdf`);
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : "Не вдалося завантажити PDF-квиток."
      );
    } finally {
      setDownloadingPdf(false);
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
                  className={`pay-step ${
                    step.done || step.active ? "pay-step--active" : ""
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

          <header className="pay-heading">
            <h1>
              {isPaid ? "Квиток ваш. Щасливої дороги!" : "Майже в дорозі"}
            </h1>
            <p>
              {isPaid
                ? `Ми надіслали квиток на ${paidTicket?.email}.`
                : loadingTicketData
                  ? "Оновлюємо дані квитка з сервера..."
                  : "Перевірте замовлення та оберіть зручний спосіб оплати."}
            </p>
          </header>

          <div className="pay-route-bar">
            <strong className="pay-route-bar__cities">
              {isPaid ? paidTicket?.fromCity : fromCity} →{" "}
              {isPaid ? paidTicket?.toCity : toCity}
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
              № {isPaid ? paidTicket?.trainNumber : trainNumber}
            </span>
            <Link
              to={isPaid ? "/search" : `/seats?routeId=${route.id}`}
              className="pay-route-bar__edit"
            >
              Змінити
            </Link>
          </div>

          {paidTicket ? (
            <>
              <div className="pay-grid">
                <ETicketCard
                  ticket={
                    {
                      ...paidTicket,
                      ticket: apiTicket,
                    } as unknown as Parameters<typeof ETicketCard>[0]["ticket"]
                  }
                />

                <aside className="pay-summary pay-summary--confirmed">
                  <h2>Ваше замовлення</h2>

                  <div className="pay-summary__route">
                    <strong>
                      {paidTicket.fromCity} → {paidTicket.toCity}
                    </strong>
                    <span>
                      {paidTicket.dateLabel} · Поїзд {paidTicket.trainNumber}
                    </span>
                  </div>

                  <div className="pay-summary__meta">
                    <div className="pay-summary__row">
                      <span>Поїзд</span>
                      <strong>{paidTicket.trainNumber}</strong>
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
                      <span>
                        {paidTicket.passengerCount === 1
                          ? "Квиток"
                          : `Квитки (${paidTicket.passengerCount})`}
                      </span>
                      <strong>{formatUah(paidTicket.baseTotal)} ₴</strong>
                    </div>
                    <div className="pay-summary__row">
                      <span>Ручна поклажа</span>
                      <strong>Включено</strong>
                    </div>
                  </div>

                  <div className="pay-summary__total">
                    <span>Разом</span>
                    <strong>{formatUah(paidTicket.total)} ₴</strong>
                  </div>

                  {error && (
                    <p className="pay-error" role="alert">
                      {error}
                    </p>
                  )}

                  <button
                    type="button"
                    className="pay-submit-btn"
                    onClick={handleDownloadPdf}
                    disabled={downloadingPdf}
                  >
                    <span>
                      {downloadingPdf ? "Завантаження PDF..." : "Завантажити PDF"}
                    </span>
                    <ArrowDown size={17} strokeWidth={2.2} />
                  </button>

                  <small className="pay-summary__foot">
                    {paidTicket.passengerCount}{" "}
                    {paidTicket.passengerCount === 1
                      ? "пасажир"
                      : paidTicket.passengerCount >= 2 &&
                          paidTicket.passengerCount <= 4
                        ? "пасажири"
                        : "пасажирів"}{" "}
                    · усі суми в гривнях
                  </small>
                </aside>
              </div>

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
                        <strong>{formatUah(baseTotal)} ₴</strong>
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
                          <strong>−{formatUah(baseTotal - total)} ₴</strong>
                        </div>
                      )}
                    </div>

                    <div className="pay-detail-total">
                      <span>Загальна вартість</span>
                      <strong>{formatUah(total)} ₴</strong>
                    </div>
                  </section>

                  <section className="pay-card">
                    <h2>Як вам зручніше оплатити?</h2>

                    <div className="pay-methods" role="tablist">
                      <button
                        type="button"
                        role="tab"
                        aria-selected={paymentMethod === "card"}
                        className={`pay-method-btn ${
                          paymentMethod === "card" ? "active" : ""
                        }`}
                        onClick={() => setPaymentMethod("card")}
                      >
                        Банківська картка
                      </button>
                      <button
                        type="button"
                        role="tab"
                        aria-selected={paymentMethod === "apple"}
                        className={`pay-method-btn ${
                          paymentMethod === "apple" ? "active" : ""
                        }`}
                        onClick={() => setPaymentMethod("apple")}
                      >
                        Apple Pay
                      </button>
                      <button
                        type="button"
                        role="tab"
                        aria-selected={paymentMethod === "google"}
                        className={`pay-method-btn ${
                          paymentMethod === "google" ? "active" : ""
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
                        Натисніть «Сплатити {formatUah(total)} ₴» праворуч, щоб
                        підтвердити оплату через{" "}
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
                      {fromCity} → {toCity}
                    </strong>
                    <span>
                      {dateLabel} · {depTime} — {arrTime}
                    </span>
                  </div>

                  <div className="pay-summary__meta">
                    <div className="pay-summary__row">
                      <span>Поїзд</span>
                      <strong>№ {trainNumber}</strong>
                    </div>
                    <div className="pay-summary__row">
                      <span>Вагон / місце</span>
                      <strong>
                        {compactSeatLabels || uniqueWagons || seatNumbersOnly}
                      </strong>
                    </div>
                    <div className="pay-summary__row">
                      <span>Пасажир</span>
                      <strong>{passengerNames}</strong>
                    </div>
                  </div>

                  <div className="pay-summary__prices">
                    <div className="pay-summary__row">
                      <span>Квитки ({passengerCount})</span>
                      <strong>{formatUah(baseTotal)} ₴</strong>
                    </div>
                    <div className="pay-summary__row">
                      <span>Ручна поклажа</span>
                      <strong>Включено</strong>
                    </div>
                  </div>

                  <div className="pay-summary__total">
                    <span>Разом</span>
                    <strong>{formatUah(total)} ₴</strong>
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
                    disabled={finishing || loadingTicketData}
                  >
                    <span>
                      {finishing
                        ? "Обробка оплати..."
                        : `Сплатити ${formatUah(total)} ₴`}
                    </span>
                    {!finishing && <ArrowRight size={17} strokeWidth={2.2} />}
                  </button>

                  <div className="pay-plan">
                    <span className="pay-plan__title">План оплати</span>

                    <button
                      type="button"
                      className={`pay-plan__option ${
                        paymentPlan === "once" ? "active" : ""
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
                      className={`pay-plan__option ${
                        paymentPlan === "discount" ? "active" : ""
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
