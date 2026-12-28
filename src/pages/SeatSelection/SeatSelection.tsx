import { useEffect, useMemo, useState } from "react";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import Header from "../../components/Header/Header";
import {
  getSeatMap,
  holdSeats,
  releaseSeats,
  selectWagonPrice,
  cancelWagonPrice,
} from "../../api/seats";
import type { Seat, SeatMap } from "../../api/seats";
import {
  ArrowLeft,
  ArrowRight,
  TrainFront,
  Users,
  Armchair,
} from "lucide-react";
import {
  connectSeatMap,
  disconnectSeatMap,
  getSeatMapConnection,
} from "../../services/signalr";

import type { SeatsChangedEvent } from "../../services/signalr";
import "./SeatSelection.css";

type WagonType = SeatMap["wagonType"];

type SelectedSeat = {
  wagonNumber: number;
  seatNumber: number;
};

type RouteNavigationState = {
  route?: {
    id?: string;
    trainNumber?: string;
    from?: { id?: string; name?: string; city?: string };
    to?: { id?: string; name?: string; city?: string };
  };
  customTicketId?: string;
  draftId?: string;
};

const wagonNumbers = [1, 2, 3];

const wagonTypes: {
  id: WagonType;
  label: string;
  description: string;
}[] = [
  { id: "Compartment", label: "Купе", description: "Звичайний вагон" },
  { id: "Platzkart", label: "Плацкарт", description: "Відкритий вагон" },
  { id: "Lux", label: "Люкс", description: "Підвищений комфорт" },
];

const getTypeLabel = (type: WagonType) => {
  switch (type) {
    case "Compartment":
      return "Купе";
    case "Platzkart":
      return "Плацкарт";
    case "Lux":
      return "Люкс";
  }
};

const seatKey = (wagonNumber: number, seatNumber: number) =>
  `${wagonNumber}-${seatNumber}`;

function SeatSelection() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const location = useLocation();
  const navState = (location.state as RouteNavigationState | null) ?? null;

  const tripId =
    params.get("tripId")?.trim() ||
    sessionStorage.getItem("trainroute:tripId")?.trim() ||
    "";

  // customTicketId і draftId — один і той самий GUID
  const draftId =
    params.get("customTicketId")?.trim() ||
    params.get("draftId")?.trim() ||
    navState?.customTicketId?.trim() ||
    navState?.draftId?.trim() ||
    sessionStorage.getItem("trainroute:customTicketId")?.trim() ||
    sessionStorage.getItem("trainroute:draftId")?.trim() ||
    "";

  const fromId =
    params.get("from")?.trim() ||
    navState?.route?.from?.id?.trim() ||
    sessionStorage.getItem("trainroute:fromId")?.trim() ||
    "";

  const toId =
    params.get("to")?.trim() ||
    navState?.route?.to?.id?.trim() ||
    sessionStorage.getItem("trainroute:toId")?.trim() ||
    "";

  const fromLabel =
    navState?.route?.from?.city ||
    navState?.route?.from?.name ||
    sessionStorage.getItem("trainroute:fromLabel") ||
    "Відправлення";

  const toLabel =
    navState?.route?.to?.city ||
    navState?.route?.to?.name ||
    sessionStorage.getItem("trainroute:toLabel") ||
    "Прибуття";

  const trainNumber =
    params.get("trainNumber")?.trim() ||
    navState?.route?.trainNumber?.trim() ||
    sessionStorage.getItem("trainroute:trainNumber")?.trim() ||
    "—";

  const [seatMaps, setSeatMaps] = useState<SeatMap[]>([]);
  const [activeType, setActiveType] = useState<WagonType>("Compartment");

  const [selectedSeats, setSelectedSeats] = useState<SelectedSeat[]>([]);
  const [pendingSeatKeys, setPendingSeatKeys] = useState<string[]>([]);
  const totalPriceKey = draftId
  ? `trainroute:totalPrice:${draftId}`
  : "trainroute:totalPrice";

const [totalPrice, setTotalPrice] = useState<number>(() => {
  if (!draftId) return 0;
  const saved = Number(sessionStorage.getItem(totalPriceKey) || "0");
  return Number.isFinite(saved) ? saved : 0;
});
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const setSeatLocalStatus = (
    wagonNumber: number,
    seatNumber: number,
    status: Seat["status"],
    isMine: boolean
  ) => {
    setSeatMaps(current =>
      current.map(wagon => {
        if (wagon.wagonNumber !== wagonNumber) return wagon;

        const updatedSeats = wagon.seats.map(s =>
          s.number === seatNumber ? { ...s, status, isMine } : s
        );

        const availableCount = updatedSeats.filter(
          s => s.status === "Available"
        ).length;

        return { ...wagon, seats: updatedSeats, availableCount };
      })
    );
  };

  useEffect(() => {
    if (!tripId) {
      setSeatMaps([]);
      setError("Не вказано ідентифікатор рейсу (tripId).");
      setLoading(false);
      return;
    }

    let cancelled = false;

    const loadSeatMaps = async () => {
      setLoading(true);
      setError("");

      const results = await Promise.allSettled(
        wagonNumbers.map(number => getSeatMap(tripId, number))
      );

      if (cancelled) return;

      const loadedMaps = results
        .filter(
          (result): result is PromiseFulfilledResult<SeatMap> =>
            result.status === "fulfilled"
        )
        .map(result => result.value);

      setSeatMaps(loadedMaps);

      const initialSelected: SelectedSeat[] = [];
      loadedMaps.forEach(wagon => {
        wagon.seats.forEach(seat => {
          if (seat.status === "Reserved" && seat.isMine) {
            initialSelected.push({
              wagonNumber: wagon.wagonNumber,
              seatNumber: seat.number,
            });
          }
        });
      });
      if (initialSelected.length > 0) {
        setSelectedSeats(initialSelected);
      }

      if (loadedMaps.length === 0) {
        setError("Не вдалося завантажити вагони. Перевір підключення");
      } else {
        const firstType = loadedMaps[0].wagonType;
        setActiveType(firstType);

        if (loadedMaps.length !== wagonNumbers.length) {
          setError(
            "Не всі вагони вдалося завантажити. Деякі можуть бути недоступні."
          );
        }
      }

      setLoading(false);
    };

    void loadSeatMaps();

    return () => {
      cancelled = true;
    };
  }, [tripId]);

  useEffect(() => {
    if (!tripId) return;

    let cancelled = false;

    const hub = getSeatMapConnection();

    const refreshWagon = async (wagonNumber: number) => {
      try {
        const updatedMap = await getSeatMap(tripId, wagonNumber);

        if (cancelled) return;

        setSelectedSeats(current =>
          current.filter(selected => {
            if (selected.wagonNumber !== wagonNumber) {
              return true;
            }

            const key = seatKey(selected.wagonNumber, selected.seatNumber);
            if (pendingSeatKeys.includes(key)) {
              return true;
            }

            const updatedSeat = updatedMap.seats.find(
              seat => seat.number === selected.seatNumber
            );

            if (!updatedSeat) return false;
            if (updatedSeat.status === "Available") return true;
            return updatedSeat.status === "Reserved" && updatedSeat.isMine;
          })
        );

        setSeatMaps(current => {
          const exists = current.some(
            wagon => wagon.wagonNumber === wagonNumber
          );

          if (!exists) {
            return [...current, updatedMap];
          }

          return current.map(wagon =>
            wagon.wagonNumber === wagonNumber ? updatedMap : wagon
          );
        });
      } catch (err) {
        console.error("Не вдалося оновити карту вагона:", err);
      }
    };

    const refreshAllWagons = async () => {
      await Promise.all(wagonNumbers.map(number => refreshWagon(number)));
    };

    const handleSeatsChanged = (event: SeatsChangedEvent) => {
      if (event.tripId !== tripId) return;

      void refreshWagon(event.wagonNumber);
    };

    const handleSeatMapsChanged = () => {
      void refreshAllWagons();
    };

    hub.on("SeatsChanged", handleSeatsChanged);
    hub.on("SeatMapsChanged", handleSeatMapsChanged);

    const startConnections = async () => {
      try {
        for (const wagonNumber of wagonNumbers) {
          if (cancelled) return;

          await connectSeatMap(tripId, wagonNumber);

          if (cancelled) {
            await disconnectSeatMap(tripId, wagonNumber);
            return;
          }
        }

        console.log("SignalR: усі вагони підключені");
      } catch (err) {
        console.error("Помилка підключення SignalR:", err);
      }
    };

    void startConnections();

    return () => {
      cancelled = true;

      hub.off("SeatsChanged", handleSeatsChanged);
      hub.off("SeatMapsChanged", handleSeatMapsChanged);

      void Promise.allSettled(
        wagonNumbers.map(number => disconnectSeatMap(tripId, number))
      );
    };
  }, [tripId, pendingSeatKeys]);

  const visibleWagons = useMemo(
    () => seatMaps.filter(wagon => wagon.wagonType === activeType),
    [seatMaps, activeType]
  );

  const availableTypes = wagonTypes.filter(type =>
    seatMaps.some(wagon => wagon.wagonType === type.id)
  );

  const isSelected = (wagonNumber: number, seatNumber: number) =>
    selectedSeats.some(
      seat => seat.wagonNumber === wagonNumber && seat.seatNumber === seatNumber
    );

  const getErrorMessage = (err: unknown) => {
    if (typeof err === "object" && err !== null && "response" in err) {
      const response = (
        err as {
          response?: {
            data?: {
              detail?: string;
              title?: string;
            };
          };
        }
      ).response;

      return (
        response?.data?.detail ||
        response?.data?.title ||
        "Не вдалося оновити бронювання місця."
      );
    }

    return err instanceof Error ? err.message : "Сталася невідома помилка.";
  };

  // Спочатку резервація/зняття, потім — тотал з бекенду
  const runSeatsThenPrice = async (
    action: "hold" | "release",
    wagonNumber: number,
    seats: number[]
  ) => {
    if (action === "hold") {
      const holdResult = await holdSeats(tripId, wagonNumber, seats);

      if (draftId && tripId) {
        const serverTotalPrice = await selectWagonPrice({
          draftId,
          tripId,
          wagonNumber,
        });
        const numericTotal = Number(serverTotalPrice);
        if (Number.isFinite(numericTotal)) {
          setTotalPrice(numericTotal);
          sessionStorage.setItem("trainroute:totalPrice", String(numericTotal));
        }
      }

      return holdResult;
    }

    const releaseResult = await releaseSeats(tripId, wagonNumber, seats);

    if (draftId && tripId) {
      const serverTotalPrice = await cancelWagonPrice({
        draftId,
        tripId,
        wagonNumber,
      });
      const numericTotal = Number(serverTotalPrice);
      if (Number.isFinite(numericTotal)) {
        setTotalPrice(numericTotal);
        sessionStorage.setItem("trainroute:totalPrice", String(numericTotal));
      }
    }

    return releaseResult;
  };

  const toggleSeat = async (wagonNumber: number, seat: Seat) => {
    if (!tripId) return;

    const isForeignOccupied =
      seat.status === "Sold" || (seat.status === "Reserved" && !seat.isMine);
    if (isForeignOccupied) return;

    const key = seatKey(wagonNumber, seat.number);
    if (pendingSeatKeys.includes(key)) return;

    const alreadySelected =
      isSelected(wagonNumber, seat.number) ||
      (seat.status === "Reserved" && seat.isMine);

    if (!alreadySelected && selectedSeats.length >= 4) return;

    setError("");
    setPendingSeatKeys(current => [...current, key]);

    if (alreadySelected) {
      setSelectedSeats(current =>
        current.filter(
          item =>
            !(item.wagonNumber === wagonNumber && item.seatNumber === seat.number)
        )
      );

      try {
        await runSeatsThenPrice("release", wagonNumber, [seat.number]);
        setSeatLocalStatus(wagonNumber, seat.number, "Available", false);
      } catch (err) {
        setSelectedSeats(current => [
          ...current,
          { wagonNumber, seatNumber: seat.number },
        ]);
        setError(getErrorMessage(err));
      } finally {
        setPendingSeatKeys(current => current.filter(item => item !== key));
      }
      return;
    }

    setSelectedSeats(current => [
      ...current,
      { wagonNumber, seatNumber: seat.number },
    ]);

    try {
      await runSeatsThenPrice("hold", wagonNumber, [seat.number]);
      setSeatLocalStatus(wagonNumber, seat.number, "Reserved", true);
    } catch (err) {
      setSelectedSeats(current =>
        current.filter(
          item =>
            !(item.wagonNumber === wagonNumber && item.seatNumber === seat.number)
        )
      );
      setError(getErrorMessage(err));
    } finally {
      setPendingSeatKeys(current => current.filter(item => item !== key));
    }
  };

  const continueNext = async () => {
    if (!tripId) {
      setError("Не вказано ідентифікатор рейсу (tripId).");
      return;
    }

    if (selectedSeats.length === 0) {
      setError("Виберіть хоча б одне місце.");
      return;
    }

    setSubmitting(true);
    setError("");

    try {
      sessionStorage.setItem(
        "trainroute:selectedSeats",
        JSON.stringify(selectedSeats)
      );
      sessionStorage.setItem("trainroute:tripId", tripId);
      sessionStorage.setItem("trainroute:totalPrice", String(totalPrice));
      if (draftId) {
        sessionStorage.setItem("trainroute:customTicketId", draftId);
        sessionStorage.setItem("trainroute:draftId", draftId);
      }

      const nextQuery = new URLSearchParams({
        tripId,
        seats: selectedSeats.map(seat => seat.seatNumber).join(","),
        ...(draftId ? { customTicketId: draftId } : {}),
      });

      navigate(`/passengers?${nextQuery.toString()}`);
    } finally {
      setSubmitting(false);
    }
  };

  const backToSearchUrl =
    fromId && toId
      ? `/search?from=${encodeURIComponent(fromId)}&to=${encodeURIComponent(toId)}`
      : "/search";

  return (
    <>
      <Header />

      <main className="seat-selection-page">
        <div className="seat-page-top">
          <div className="seat-route-info">
            <Link
              to={backToSearchUrl}
              className="seat-back-button"
              aria-label="Назад"
            >
              <ArrowLeft size={19} />
            </Link>

            <div>
              <h1>
                {fromLabel} → {toLabel}
              </h1>
              <p>Поїзд № {trainNumber}</p>
            </div>
          </div>

          <div className="seat-booking-steps">
            <div className="seat-booking-step active">
              <b>1</b>
              <span>Місця</span>
            </div>
            <div className="seat-booking-step">
              <b>2</b>
              <span>Пасажири</span>
            </div>
            <div className="seat-booking-step">
              <b>3</b>
              <span>Оплата</span>
            </div>
          </div>
        </div>

        <div className="seat-content">
          {loading ? (
            <div className="seat-empty-state">Завантаження схем вагонів...</div>
          ) : (
            <>
              <div className="wagon-type-tabs">
                {availableTypes.map(type => {
                  const typeWagons = seatMaps.filter(
                    wagon => wagon.wagonType === type.id
                  );

                  const available = typeWagons.reduce(
                    (total, wagon) => total + wagon.availableCount,
                    0
                  );

                  return (
                    <button
                      key={type.id}
                      type="button"
                      className={`wagon-type-tab ${
                        activeType === type.id ? "active" : ""
                      }`}
                      onClick={() => setActiveType(type.id)}
                    >
                      <strong>
                        {type.label}: {available}
                      </strong>
                      <span>{type.description}</span>
                    </button>
                  );
                })}
              </div>

              <div className="seat-selection-layout">
                <section className="wagons-list">
                  {visibleWagons.map(wagon => {
                    const selectedInWagon = selectedSeats.filter(
                      seat => seat.wagonNumber === wagon.wagonNumber
                    ).length;

                    const compartments = Array.from(
                      new Set(wagon.seats.map(seat => seat.compartment))
                    ).sort((a, b) => a - b);

                    return (
                      <article className="wagon-card" key={wagon.wagonNumber}>
                        <div className="wagon-card-header">
                          <h2>Вагон {wagon.wagonNumber}</h2>
                          <TrainFront size={19} />
                          <span>Вільних місць: {wagon.availableCount}</span>
                          <span className="wagon-direction">
                            {getTypeLabel(wagon.wagonType)}
                          </span>
                        </div>

                        <div className="wagon-scroll">
                          <div className="wagon-interior">
                            <div className="wagon-entrance">
                              <Users size={22} />
                            </div>

                            {compartments.map(compartment => {
                              const compartmentSeats = wagon.seats
                                .filter(seat => seat.compartment === compartment)
                                .sort((a, b) => a.y - b.y || a.x - b.x);

                              return (
                                <div
                                  className="wagon-compartment"
                                  key={compartment}
                                >
                                  {compartmentSeats.map(seat => {
                                    const selected =
                                      isSelected(wagon.wagonNumber, seat.number) ||
                                      (seat.status === "Reserved" && seat.isMine);
                                    const isPending = pendingSeatKeys.includes(
                                      seatKey(wagon.wagonNumber, seat.number)
                                    );
                                    const occupied =
                                      seat.status === "Sold" ||
                                      (seat.status === "Reserved" && !seat.isMine);

                                    return (
                                      <button
                                        key={seat.number}
                                        type="button"
                                        disabled={
                                          occupied ||
                                          isPending ||
                                          (!selected && selectedSeats.length >= 4)
                                        }
                                        onClick={() =>
                                          void toggleSeat(
                                            wagon.wagonNumber,
                                            seat
                                          )
                                        }
                                        style={
                                          wagon.wagonType === "Platzkart"
                                            ? seat.features.includes("Side")
                                              ? {
                                                  gridColumn:
                                                    seat.berth === "Lower" ? 1 : 2,
                                                  gridRow: 3,
                                                }
                                              : {
                                                  gridColumn: (seat.x % 2) + 1,
                                                  gridRow: seat.y + 1,
                                                }
                                            : {
                                                gridColumn: seat.x + 1,
                                                gridRow: seat.y + 1,
                                              }
                                        }
                                        className={`train-seat ${
                                          occupied
                                            ? "occupied"
                                            : selected
                                              ? "selected"
                                              : "available"
                                        }`}
                                        title={
                                          seat.status === "Sold"
                                            ? "Продане місце"
                                            : seat.status === "Reserved" && !seat.isMine
                                              ? "Зарезервоване місце"
                                              : selected
                                                ? "Зняти вибір"
                                                : `Місце ${seat.number} — ${
                                                    seat.berth === "Lower"
                                                      ? "нижнє"
                                                      : "верхнє"
                                                  }`
                                        }
                                        aria-label={`Вагон ${wagon.wagonNumber}, місце ${seat.number}`}
                                      >
                                        {seat.number}
                                      </button>
                                    );
                                  })}
                                </div>
                              );
                            })}
                          </div>
                        </div>

                        <div className="seat-floor-labels">
                          <span>
                            <i className="upper-indicator" />
                            Верхні місця
                          </span>
                          <span>
                            <i className="lower-indicator" />
                            Нижні місця
                          </span>
                          <span>
                            <Armchair size={13} />
                            Обрано: {selectedInWagon}
                          </span>
                        </div>
                      </article>
                    );
                  })}

                  {visibleWagons.length === 0 && (
                    <div className="seat-empty-state">
                      Наразі немає вагонів цього типу.
                    </div>
                  )}
                </section>

                <aside className="seat-side-panel">
                  <div className="seat-limit-notice">
                    <p>
                      Можна вибрати до 4 місць
                      <br />
                      в одному замовленні
                    </p>
                  </div>

                  <div className="seat-summary-card">
                    <h2>Ваше замовлення</h2>

                    <p className="seat-summary-route">
                      {fromLabel} → {toLabel}
                    </p>

                    <div className="seat-summary-row">
                      <span>Пасажирів</span>
                      <strong>{selectedSeats.length}</strong>
                    </div>

                    <div className="seat-summary-row">
                      <span>Обрано місць</span>
                      <strong>{selectedSeats.length}/4</strong>
                    </div>

                    <div className="seat-summary-row">
                      <span>Номери місць</span>
                      <strong>
                        {selectedSeats.length
                          ? selectedSeats
                              .map(seat => `${seat.wagonNumber}-${seat.seatNumber}`)
                              .join(", ")
                          : "—"}
                      </strong>
                    </div>

                    <div className="seat-summary-total">
                      <span>Разом до сплати</span>
                      <strong>{totalPrice > 0 ? `${totalPrice} ₴` : "—"}</strong>
                    </div>

                    {error && (
                      <p className="seat-error-message" role="alert">
                        {error}
                      </p>
                    )}

                    <button
                      type="button"
                      className="seat-continue-button"
                      onClick={() => void continueNext()}
                      disabled={
                        selectedSeats.length === 0 ||
                        submitting ||
                        pendingSeatKeys.length > 0
                      }
                    >
                      {submitting ? "Бронювання..." : "Продовжити"}
                      {!submitting && <ArrowRight size={17} />}
                    </button>

                    <small className="seat-summary-hint">
                      Місця будуть заброньовані на 15 хвилин. Після цього часу
                      бронювання буде скасоване, якщо не буде здійснено оплату.
                    </small>
                  </div>
                </aside>
              </div>
            </>
          )}
        </div>
      </main>
    </>
  );
}

export default SeatSelection;
