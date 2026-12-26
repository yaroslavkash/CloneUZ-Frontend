import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import Header from "../../components/Header/Header";
import { routes } from "../../data/mockData";
import {
  getSeatMap,
  holdSeats,
  releaseSeats,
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

const TRIP_ID = "11111111-1111-1111-1111-111111111111";

const wagonNumbers = [1, 2, 3];

const wagonTypes: {
  id: WagonType;
  label: string;
  description: string;
}[] = [
    {
      id: "Compartment",
      label: "Купе",
      description: "Звичайний вагон",
    },
    {
      id: "Platzkart",
      label: "Плацкарт",
      description: "Відкритий вагон",
    },
    {
      id: "Lux",
      label: "Люкс",
      description: "Підвищений комфорт",
    },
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

const groupSeatsByWagon = (seats: SelectedSeat[]) =>
  seats.reduce<Record<number, number[]>>((groups, seat) => {
    if (!groups[seat.wagonNumber]) {
      groups[seat.wagonNumber] = [];
    }
    groups[seat.wagonNumber].push(seat.seatNumber);
    return groups;
  }, {});

const extractMyHeldSeats = (maps: SeatMap[]): SelectedSeat[] => {
  const held: SelectedSeat[] = [];
  maps.forEach((wagon) => {
    wagon.seats.forEach((seat) => {
      if (seat.status === "Reserved" && seat.isMine) {
        held.push({
          wagonNumber: wagon.wagonNumber,
          seatNumber: seat.number,
        });
      }
    });
  });
  return held;
};

function SeatSelection() {
  const [params] = useSearchParams();
  const navigate = useNavigate();

  const route =
    routes.find((item) => String(item.id) === params.get("routeId")) ??
    routes[0];

  const [seatMaps, setSeatMaps] = useState<SeatMap[]>([]);
  const [activeType, setActiveType] = useState<WagonType>("Compartment");

  const [selectedSeats, setSelectedSeats] = useState<SelectedSeat[]>([]);
  const [heldSeats, setHeldSeats] = useState<SelectedSeat[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [releasingAll, setReleasingAll] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;

    const loadSeatMaps = async () => {
      setLoading(true);
      setError("");

      const results = await Promise.allSettled(
        wagonNumbers.map((number) => getSeatMap(TRIP_ID, number))
      );

      if (cancelled) return;

      const loadedMaps = results
        .filter(
          (result): result is PromiseFulfilledResult<SeatMap> =>
            result.status === "fulfilled"
        )
        .map((result) => result.value);

      setSeatMaps(loadedMaps);

      if (loadedMaps.length === 0) {
        setError("Не вдалося завантажити вагони. Перевір підключення");
      } else {
        const myHeld = extractMyHeldSeats(loadedMaps);
        setHeldSeats(myHeld);
        setSelectedSeats(myHeld);

        // Якщо є вже заброньовані місця, відкриваємо тип вагона першого з них
        if (myHeld.length > 0) {
          const heldWagon = loadedMaps.find(
            (w) => w.wagonNumber === myHeld[0].wagonNumber
          );
          if (heldWagon) {
            setActiveType(heldWagon.wagonType);
          } else {
            setActiveType(loadedMaps[0].wagonType);
          }
        } else {
          setActiveType(loadedMaps[0].wagonType);
        }

        if (loadedMaps.length !== wagonNumbers.length) {
          setError(
            "Не всі вагони вдалося завантажити. Деякі можуть бути недоступні."
          );
        }
      }

      setLoading(false);
    };

    loadSeatMaps();

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;

    const hub = getSeatMapConnection();

    const refreshWagon = async (wagonNumber: number) => {
      try {
        const updatedMap = await getSeatMap(TRIP_ID, wagonNumber);

        if (cancelled) return;

        // Оновлюємо список власних активних броней у цьому вагоні
        setHeldSeats((current) => {
          const otherWagons = current.filter(
            (item) => item.wagonNumber !== wagonNumber
          );
          const wagonMine = updatedMap.seats
            .filter((seat) => seat.status === "Reserved" && seat.isMine)
            .map((seat) => ({
              wagonNumber,
              seatNumber: seat.number,
            }));
          return [...otherWagons, ...wagonMine];
        });

        // Залишаємо у виборі вільні місця ТА власні заброньовані (isMine)
        setSelectedSeats((current) =>
          current.filter((selected) => {
            if (selected.wagonNumber !== wagonNumber) {
              return true;
            }

            const updatedSeat = updatedMap.seats.find(
              (seat) => seat.number === selected.seatNumber
            );

            return (
              updatedSeat?.status === "Available" ||
              (updatedSeat?.status === "Reserved" && updatedSeat?.isMine)
            );
          })
        );

        setSeatMaps((current) => {
          const exists = current.some(
            (wagon) => wagon.wagonNumber === wagonNumber
          );

          if (!exists) {
            return [...current, updatedMap];
          }

          return current.map((wagon) =>
            wagon.wagonNumber === wagonNumber ? updatedMap : wagon
          );
        });
      } catch (err) {
        console.error("Не вдалося оновити карту вагона:", err);
      }
    };

    const refreshAllWagons = async () => {
      await Promise.all(wagonNumbers.map((number) => refreshWagon(number)));
    };

    const handleSeatsChanged = (event: SeatsChangedEvent) => {
      if (event.tripId !== TRIP_ID) return;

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

          await connectSeatMap(TRIP_ID, wagonNumber);

          if (cancelled) {
            await disconnectSeatMap(TRIP_ID, wagonNumber);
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
        wagonNumbers.map((number) => disconnectSeatMap(TRIP_ID, number))
      );
    };
  }, []);

  const visibleWagons = useMemo(
    () => seatMaps.filter((wagon) => wagon.wagonType === activeType),
    [seatMaps, activeType]
  );

  const availableTypes = wagonTypes.filter((type) =>
    seatMaps.some((wagon) => wagon.wagonType === type.id)
  );

  const selectedPrice = selectedSeats.length * route.price;

  const isSelected = (wagonNumber: number, seatNumber: number) =>
    selectedSeats.some(
      (seat) =>
        seat.wagonNumber === wagonNumber && seat.seatNumber === seatNumber
    );

  const isMyHeldSeat = (seat: Seat) =>
    seat.status === "Reserved" && seat.isMine;

  const toggleSeat = (wagonNumber: number, seat: Seat) => {
    const canInteract = seat.status === "Available" || isMyHeldSeat(seat);
    if (!canInteract) return;

    const alreadySelected = isSelected(wagonNumber, seat.number);

    if (alreadySelected) {
      setSelectedSeats((current) =>
        current.filter(
          (item) =>
            !(
              item.wagonNumber === wagonNumber &&
              item.seatNumber === seat.number
            )
        )
      );
      return;
    }

    if (selectedSeats.length >= 4) return;

    setSelectedSeats((current) => [
      ...current,
      {
        wagonNumber,
        seatNumber: seat.number,
      },
    ]);
  };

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
        "Не вдалося забронювати місця."
      );
    }

    return err instanceof Error ? err.message : "Сталася невідома помилка.";
  };

  const reloadAllSeatMaps = async () => {
    const refreshedMaps = await Promise.allSettled(
      wagonNumbers.map((number) => getSeatMap(TRIP_ID, number))
    );

    const loaded = refreshedMaps
      .filter(
        (result): result is PromiseFulfilledResult<SeatMap> =>
          result.status === "fulfilled"
      )
      .map((result) => result.value);

    setSeatMaps(loaded);
    const myHeld = extractMyHeldSeats(loaded);
    setHeldSeats(myHeld);
    setSelectedSeats(myHeld);
  };

  const handleReleaseAll = async () => {
    if (heldSeats.length === 0 || releasingAll || submitting) return;

    setReleasingAll(true);
    setError("");

    try {
      const grouped = groupSeatsByWagon(heldSeats);

      await Promise.allSettled(
        Object.entries(grouped).map(([wagonNumber, seats]) =>
          releaseSeats(TRIP_ID, Number(wagonNumber), seats)
        )
      );

      sessionStorage.removeItem("trainroute:selectedSeats");
      setHeldSeats([]);
      setSelectedSeats([]);
      await reloadAllSeatMaps();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setReleasingAll(false);
    }
  };

  const continueNext = async () => {
    if (selectedSeats.length === 0) {
      setError("Виберіть хоча б одне місце.");
      return;
    }

    setSubmitting(true);
    setError("");

    const heldKeySet = new Set(
      heldSeats.map((s) => seatKey(s.wagonNumber, s.seatNumber))
    );
    const selectedKeySet = new Set(
      selectedSeats.map((s) => seatKey(s.wagonNumber, s.seatNumber))
    );

    // 1. Місця, які були заброньовані, але користувач їх зняв
    const seatsToRelease = heldSeats.filter(
      (s) => !selectedKeySet.has(seatKey(s.wagonNumber, s.seatNumber))
    );

    // 2. Нові місця, які користувач додав
    const seatsToHold = selectedSeats.filter(
      (s) => !heldKeySet.has(seatKey(s.wagonNumber, s.seatNumber))
    );

    const newlyHeldByWagon: Record<number, number[]> = {};

    try {
      // Спочатку звільняємо зняті місця
      if (seatsToRelease.length > 0) {
        const groupedRelease = groupSeatsByWagon(seatsToRelease);
        for (const [wagonNumber, seats] of Object.entries(groupedRelease)) {
          await releaseSeats(TRIP_ID, Number(wagonNumber), seats);
        }
      }

      // Потім бронюємо тільки нові додані місця
      if (seatsToHold.length > 0) {
        const groupedHold = groupSeatsByWagon(seatsToHold);
        for (const [wagonNumber, seats] of Object.entries(groupedHold)) {
          await holdSeats(TRIP_ID, Number(wagonNumber), seats);
          newlyHeldByWagon[Number(wagonNumber)] = seats;
        }
      }

      setHeldSeats(selectedSeats);

      sessionStorage.setItem(
        "trainroute:selectedSeats",
        JSON.stringify(selectedSeats)
      );

      sessionStorage.setItem("trainroute:routeId", String(route.id));

      sessionStorage.setItem("trainroute:tripId", TRIP_ID);

      navigate(
        `/passengers?routeId=${route.id}&seats=${selectedSeats
          .map((seat) => seat.seatNumber)
          .join(",")}`
      );
    } catch (err) {
      // Відкочуємо тільки ті місця, які встигли забронювати в цій спробі
      await Promise.allSettled(
        Object.entries(newlyHeldByWagon).map(([wagonNumber, seats]) =>
          releaseSeats(TRIP_ID, Number(wagonNumber), seats)
        )
      );

      setError(getErrorMessage(err));
      await reloadAllSeatMaps();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <Header />

      <main className="seat-selection-page">
        <div className="seat-page-top">
          <div className="seat-route-info">
            <Link
              to={`/search?from=${route.from.id}&to=${route.to.id}`}
              className="seat-back-button"
              aria-label="Назад"
            >
              <ArrowLeft size={19} />
            </Link>

            <div>
              <h1>
                {route.from.city} → {route.to.city}
              </h1>
              <p>Поїзд № {route.trainNumber}</p>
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
            <div className="seat-empty-state">
              Завантаження схем вагонів...
            </div>
          ) : (
            <>
              <div className="wagon-type-tabs">
                {availableTypes.map((type) => {
                  const typeWagons = seatMaps.filter(
                    (wagon) => wagon.wagonType === type.id
                  );

                  const available = typeWagons.reduce(
                    (total, wagon) => total + wagon.availableCount,
                    0
                  );

                  return (
                    <button
                      key={type.id}
                      type="button"
                      className={`wagon-type-tab ${activeType === type.id ? "active" : ""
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
                  {visibleWagons.map((wagon) => {
                    const selectedInWagon = selectedSeats.filter(
                      (seat) => seat.wagonNumber === wagon.wagonNumber
                    ).length;

                    const compartments = Array.from(
                      new Set(wagon.seats.map((seat) => seat.compartment))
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

                            {compartments.map((compartment) => {
                              const compartmentSeats = wagon.seats
                                .filter(
                                  (seat) => seat.compartment === compartment
                                )
                                .sort((a, b) => a.y - b.y || a.x - b.x);

                              return (
                                <div
                                  className="wagon-compartment"
                                  key={compartment}
                                >
                                  {compartmentSeats.map((seat) => {
                                    const selected = isSelected(
                                      wagon.wagonNumber,
                                      seat.number
                                    );

                                    const isMine = isMyHeldSeat(seat);
                                    const available =
                                      seat.status === "Available" || isMine;
                                    const occupied = !available;

                                    return (
                                      <button
                                        key={seat.number}
                                        type="button"
                                        disabled={
                                          occupied ||
                                          (!selected &&
                                            selectedSeats.length >= 4)
                                        }
                                        onClick={() =>
                                          toggleSeat(wagon.wagonNumber, seat)
                                        }
                                        style={
                                          wagon.wagonType === "Platzkart"
                                            ? seat.features.includes("Side")
                                              ? {
                                                gridColumn:
                                                  seat.berth === "Lower"
                                                    ? 1
                                                    : 2,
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
                                        className={`train-seat ${occupied
                                            ? "occupied"
                                            : selected
                                              ? "selected"
                                              : "available"
                                          }`}
                                        title={
                                          isMine
                                            ? selected
                                              ? "Ваша бронь (натисніть, щоб зняти)"
                                              : "Ваша бронь (буде звільнено після натискання «Продовжити»)"
                                            : seat.status === "Reserved"
                                              ? "Зарезервоване місце"
                                              : seat.status === "Sold"
                                                ? "Продане місце"
                                                : selected
                                                  ? "Зняти вибір"
                                                  : `Місце ${seat.number} — ${seat.berth === "Lower"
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
                      {route.from.city} → {route.to.city}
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
                            .map(
                              (seat) =>
                                `${seat.wagonNumber}-${seat.seatNumber}`
                            )
                            .join(", ")
                          : "—"}
                      </strong>
                    </div>

                    <div className="seat-summary-total">
                      <span>Орієнтовна сума</span>
                      <strong>{selectedPrice} ₴</strong>
                    </div>

                    {error && (
                      <p className="seat-error-message" role="alert">
                        {error}
                      </p>
                    )}

                    <button
                      type="button"
                      className="seat-continue-button"
                      onClick={continueNext}
                      disabled={
                        selectedSeats.length === 0 ||
                        submitting ||
                        releasingAll
                      }
                    >
                      {submitting ? "Оновлення броні..." : "Продовжити"}
                      {!submitting && <ArrowRight size={17} />}
                    </button>

                    {heldSeats.length > 0 && (
                      <button
                        type="button"
                        onClick={handleReleaseAll}
                        disabled={releasingAll || submitting}
                        style={{
                          width: "100%",
                          marginTop: "10px",
                          padding: "10px 14px",
                          borderRadius: "10px",
                          border: "1px solid #d1d5db",
                          background: "transparent",
                          color: "#4b5563",
                          fontSize: "14px",
                          fontWeight: 500,
                          cursor: releasingAll ? "not-allowed" : "pointer",
                        }}
                      >
                        {releasingAll
                          ? "Звільнення..."
                          : "Звільнити всі заброньовані місця"}
                      </button>
                    )}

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