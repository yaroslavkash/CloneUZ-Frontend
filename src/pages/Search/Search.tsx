import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { TrainFront } from "lucide-react";

import Header from "../../components/Header/Header";
import Footer from "../../components/Footer/Footer";

import SearchForm from "../../components/Search/SearchForm";
import DateStrip from "../../components/Search/DateStrip";
import FiltersPanel from "../../components/Search/FiltersPanel";
import ResultsToolbar from "../../components/Search/ResultsToolbar";
import RouteCard from "../../components/Search/RouteCard";
import SearchSupport from "../../components/Search/SearchSupport";

import { getStations } from "../../api/stations";
import { searchRoutes, type FindTicketRequest } from "../../api/routes";
import type { Station } from "../../types/Station";
import type { TicketsAnswer } from "../../types/Route";

import {
  getLocalDate,
  getDurationMinutes,
  getPrice,
  getTrainType,
} from "../../utils/searchHelpers";

import type { DeparturePeriod } from "../../utils/searchHelpers";

import "./Search.css";

function normalizeTicketsResponse(data: unknown): TicketsAnswer[] {
  const list = Array.isArray(data)
    ? data
    : Array.isArray((data as { items?: unknown })?.items)
      ? (data as { items: unknown[] }).items
      : [];

  return list.map((raw: any) => {
    const normalizeRouteList = (routesRaw: unknown) =>
      Array.isArray(routesRaw)
        ? routesRaw.map((r: any) => ({
            name: String(r?.name ?? r?.Name ?? ""),
            sations: Array.isArray(
              r?.sations ?? r?.Sations ?? r?.stations ?? r?.Stations
            )
              ? (r?.sations ?? r?.Sations ?? r?.stations ?? r?.Stations).map(
                  (st: any) => ({
                    stationOrder: Number(
                      st?.stationOrder ?? st?.StationOrder ?? 0
                    ),
                    arrivalTime: String(
                      st?.arrivalTime ?? st?.ArrivalTime ?? ""
                    ),
                    departTime: String(st?.departTime ?? st?.DepartTime ?? ""),
                    station: {
                      code: Number(
                        st?.station?.code ?? st?.Station?.Code ?? 0
                      ),
                      name: String(
                        st?.station?.name ?? st?.Station?.Name ?? ""
                      ),
                      city: String(
                        st?.station?.city ?? st?.Station?.City ?? ""
                      ),
                    },
                  })
                )
              : [],
          }))
        : [];

    return {
      customTicketId: String(raw?.customTicketId ?? raw?.CustomTicketId ?? ""),
      routesIds: raw?.routesIds ?? raw?.RoutesIds ?? [],
      trainsId: raw?.trainsId ?? raw?.TrainsId ?? [],
      tripsId: raw?.tripsId ?? raw?.TripsId ?? [],
      routesOrigin: normalizeRouteList(raw?.routesOrigin ?? raw?.RoutesOrigin),
      stationsTransfer:
        raw?.stationsTransfer ?? raw?.StationsTransfer ?? null,
      routesClientOrder: normalizeRouteList(
        raw?.routesClientOrder ?? raw?.RoutesClientOrder
      ),
      number: Number(raw?.number ?? raw?.Number ?? 0),
      type: String(raw?.type ?? raw?.Type ?? ""),
      stationFromName: String(
        raw?.stationFromName ?? raw?.StationFromName ?? ""
      ),
      stationToName: String(raw?.stationToName ?? raw?.StationToName ?? ""),
      startedDate: String(raw?.startedDate ?? raw?.StartedDate ?? ""),
      endedDate: String(raw?.endedDate ?? raw?.EndedDate ?? ""),
      startedTime: String(raw?.startedTime ?? raw?.StartedTime ?? "00:00:00"),
      endedTime: String(raw?.endedTime ?? raw?.EndedTime ?? "00:00:00"),
      fullRouteTime: String(
        raw?.fullRouteTime ?? raw?.FullRouteTime ?? "00:00:00"
      ),
      price: Number(raw?.price ?? raw?.Price ?? 0),
    } as TicketsAnswer;
  });
}

function extractFirstTripId(tripsId: unknown): string {
  if (!Array.isArray(tripsId) || tripsId.length === 0) return "";

  const queue: unknown[] = [...tripsId];
  while (queue.length > 0) {
    const item = queue.shift();
    if (!item) continue;

    if (typeof item === "string" || typeof item === "number") {
      const value = String(item).trim();
      if (value) return value;
    } else if (Array.isArray(item)) {
      queue.unshift(...item);
    } else if (typeof item === "object") {
      const record = item as Record<string, unknown>;
      const candidate =
        record.tripId ?? record.TripId ?? record.id ?? record.Id ?? "";
      if (typeof candidate === "string" || typeof candidate === "number") {
        const value = String(candidate).trim();
        if (value) return value;
      }
    }
  }

  return "";
}


function toNumericPrice(value: unknown): number {
  if (typeof value === "number") return Number.isFinite(value) ? value : 0;
  const parsed = Number(getPrice(value as any));
  return Number.isFinite(parsed) ? parsed : 0;
}

function Search() {
  const [params] = useSearchParams();
  const navigate = useNavigate();

  const [from, setFrom] = useState(params.get("from") || "");
  const [to, setTo] = useState(params.get("to") || "");
  const [date, setDate] = useState(
    params.get("date") || getLocalDate(new Date())
  );
  const [passengers, setPassengers] = useState(() => {
    const value = Number(params.get("passengers") || "1");
    if (!Number.isInteger(value)) return "1";
    return String(Math.min(4, Math.max(1, value)));
  });

  const handlePassengersChange = (value: string) => {
    const count = Number(value);
    if (!Number.isInteger(count)) return;
    setPassengers(String(Math.min(4, Math.max(1, count))));
  };

  const [stations, setStations] = useState<Station[]>([]);
  const [selectedPeriods, setSelectedPeriods] = useState<DeparturePeriod[]>([]);
  const [selectedTypes, setSelectedTypes] = useState<string[]>([]);
  const [minPrice, setMinPrice] = useState("0");
  const [maxPrice, setMaxPrice] = useState("3000");
  const [sortBy, setSortBy] = useState("departure");
  const [expandedRoute, setExpandedRoute] = useState<string | null>(null);
  const [filtersOpen, setFiltersOpen] = useState(true);

  const [tickets, setTickets] = useState<TicketsAnswer[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    getStations()
      .then((data) => {
        if (!cancelled) setStations(data);
      })
      .catch(() => {
        if (!cancelled) setStations([]);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const fromStation = stations.find((station) => String(station.code) === from);
  const toStation = stations.find((station) => String(station.code) === to);
  const dateObject = new Date(`${date}T12:00:00`);

  const runSearch = async (overrides?: {
    from?: string;
    to?: string;
    date?: string;
    periods?: DeparturePeriod[];
    types?: string[];
    minPrice?: string;
    maxPrice?: string;
  }) => {
    const activeFrom = overrides?.from ?? from;
    const activeTo = overrides?.to ?? to;
    const activeDate = overrides?.date ?? date;
    const activePeriods = overrides?.periods ?? selectedPeriods;
    const activeTypes = overrides?.types ?? selectedTypes;
    const activeMinPrice = overrides?.minPrice ?? minPrice;
    const activeMaxPrice = overrides?.maxPrice ?? maxPrice;

    const fromCode = Number(activeFrom);
    const toCode = Number(activeTo);

    if (
      !activeFrom ||
      !activeTo ||
      Number.isNaN(fromCode) ||
      Number.isNaN(toCode) ||
      fromCode === toCode
    ) {
      setTickets([]);
      return;
    }

    setLoading(true);
    setError(null);

    const payload: FindTicketRequest = {
      from: fromCode,
      to: toCode,
      date: activeDate,
      transfersCount: 0,
      timeStartLimits: activePeriods.length > 0 ? activePeriods : undefined,
      trainsType: activeTypes.length > 0 ? activeTypes : undefined,
      priceFrom: Number(activeMinPrice || 0),
      priceTo: Number(activeMaxPrice || 100000),
    };

    try {
      const rawData = await searchRoutes(payload);
      setTickets(normalizeTicketsResponse(rawData));
    } catch {
      setError("Не вдалося завантажити маршрути з бекенду.");
      setTickets([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!from || !to || from === to || !date) return;
    runSearch({ from, to, date });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [from, to, date]);

  const mappedRoutes = useMemo(() => {
    let result = tickets.map((ticket) => {
      const originStations =
        ticket.routesOrigin?.flatMap(
          (r: any) => r?.sations ?? r?.stations ?? []
        ) ?? [];

      const clientStations =
        ticket.routesClientOrder?.flatMap(
          (r: any) => r?.sations ?? r?.stations ?? []
        ) ?? [];

      const clientStationCodes = new Set<number>(
        clientStations
          .map((st: any) => Number(st?.station?.code ?? st?.station?.Code ?? 0))
          .filter((code: number) => code > 0)
      );
      const tripId = extractFirstTripId(ticket.tripsId);

      return {
        id: ticket.customTicketId,
        tripId,
        name: `${ticket.type} №${ticket.number}`.trim(),
        from: {
          id: from,
          name: ticket.stationFromName,
          city: fromStation?.city || ticket.stationFromName,
        },
        to: {
          id: to,
          name: ticket.stationToName,
          city: toStation?.city || ticket.stationToName,
        },
        departureTime: ticket.startedTime.slice(0, 5),
        arrivalTime: ticket.endedTime.slice(0, 5),
        price: ticket.price,
        trainNumber: String(ticket.number),
        duration: ticket.fullRouteTime,
        originStations,
        clientStationCodes,
        raw: ticket,
      };
    });

    if (selectedPeriods.length > 0) {
      result = result.filter((route) => {
        const hour = Number(route.departureTime.split(":")[0]);
        return selectedPeriods.some((period) => {
          if (period === "night") return hour >= 0 && hour < 6;
          if (period === "morning") return hour >= 6 && hour < 12;
          if (period === "day") return hour >= 12 && hour < 18;
          return hour >= 18 && hour <= 23;
        });
      });
    }

    if (selectedTypes.length > 0) {
      result = result.filter((route) =>
        selectedTypes.includes(getTrainType(route.name))
      );
    }

    result = result.filter((route) => {
      const price = toNumericPrice(route.price);
      return (
        price >= Number(minPrice || 0) &&
        price <= Number(maxPrice || 100000)
      );
    });

    return [...result].sort((a, b) => {
      if (sortBy === "price") {
        return toNumericPrice(a.price) - toNumericPrice(b.price);
      }
      if (sortBy === "duration") {
        return getDurationMinutes(a.duration) - getDurationMinutes(b.duration);
      }
      return a.departureTime.localeCompare(b.departureTime);
    });
  }, [
    tickets,
    from,
    to,
    fromStation?.city,
    toStation?.city,
    selectedPeriods,
    selectedTypes,
    minPrice,
    maxPrice,
    sortBy,
  ]);

  const togglePeriod = (period: DeparturePeriod) => {
    setSelectedPeriods((current) =>
      current.includes(period)
        ? current.filter((item) => item !== period)
        : [...current, period]
    );
  };

  const toggleType = (type: string) => {
    setSelectedTypes((current) =>
      current.includes(type)
        ? current.filter((item) => item !== type)
        : [...current, type]
    );
  };

  const resetFilters = () => {
    setSelectedPeriods([]);
    setSelectedTypes([]);
    setMinPrice("0");
    setMaxPrice("3000");
  };

  const handleSearch = async () => {
    if (!from || !to || from === to) return;

    navigate(
      `/search?from=${encodeURIComponent(from)}&to=${encodeURIComponent(
        to
      )}&date=${date}&passengers=${passengers}`
    );

    resetFilters();
    await runSearch({
      periods: [],
      types: [],
      minPrice: "0",
      maxPrice: "3000",
    });
  };

  const changeDate = async (newDate: Date) => {
    const value = getLocalDate(newDate);
    setDate(value);

    navigate(
      `/search?from=${encodeURIComponent(from)}&to=${encodeURIComponent(
        to
      )}&date=${value}&passengers=${passengers}`
    );

    await runSearch({ date: value });
  };

  return (
    <>
      <Header />

      <main className="results-page">
        <div className="results-breadcrumbs">
          <Link to="/">Головна</Link>
          <span>›</span>
          <span>Пошук квитків</span>
        </div>

        <div className="results-heading">
          <div>
            <h1>Оберіть свій маршрут</h1>
            <p>Знайдіть зручний поїзд для своєї подорожі</p>
          </div>

          <div className="booking-steps">
            <span className="booking-step active"><b>1</b> Маршрут</span>
            <span className="booking-step"><b>2</b> Місця</span>
            <span className="booking-step"><b>3</b> Оплата</span>
          </div>
        </div>

        <SearchForm
          from={from}
          to={to}
          date={date}
          passengers={passengers}
          stations={stations}
          stationsLoading={loading && stations.length === 0}
          onFromChange={setFrom}
          onToChange={setTo}
          onDateChange={setDate}
          onPassengersChange={handlePassengersChange}
          onSearch={handleSearch}
        />

        <div className="route-caption">
          {fromStation?.city || tickets[0]?.stationFromName || "Станція відправлення"} —{" "}
          {toStation?.city || tickets[0]?.stationToName || "Станція прибуття"}
        </div>

        <DateStrip date={date} onChangeDate={changeDate} />

        <div className="results-layout">
          <FiltersPanel
            selectedPeriods={selectedPeriods}
            selectedTypes={selectedTypes}
            minPrice={minPrice}
            maxPrice={maxPrice}
            onTogglePeriod={togglePeriod}
            onToggleType={toggleType}
            onMinPriceChange={setMinPrice}
            onMaxPriceChange={setMaxPrice}
            onReset={resetFilters}
            filtersOpen={filtersOpen}
          />

          <section className="results-main">
            <ResultsToolbar
              count={mappedRoutes.length}
              sortBy={sortBy}
              onSortChange={setSortBy}
              filtersOpen={filtersOpen}
              onToggleFilters={() => setFiltersOpen(!filtersOpen)}
            />

            <div className="active-filters">
              {selectedPeriods.map((period) => (
                <button
                  type="button"
                  key={period}
                  onClick={() => togglePeriod(period)}
                >
                  {period === "night"
                    ? "Ніч"
                    : period === "morning"
                      ? "Ранок"
                      : period === "day"
                        ? "День"
                        : "Вечір"} ×
                </button>
              ))}

              {selectedTypes.map((type) => (
                <button
                  type="button"
                  key={type}
                  onClick={() => toggleType(type)}
                >
                  {type} ×
                </button>
              ))}

              {(minPrice !== "0" || maxPrice !== "3000") && (
                <button type="button" onClick={resetFilters}>
                  Ціна: {minPrice}–{maxPrice} ₴ ×
                </button>
              )}
            </div>

            {loading ? (
              <div className="empty-state">
                <TrainFront size={42} />
                <h2>Шукаємо поїзди...</h2>
              </div>
            ) : error ? (
              <div className="empty-state">
                <TrainFront size={42} />
                <h2>Помилка завантаження</h2>
                <p>{error}</p>
                <button type="button" onClick={() => runSearch()}>
                  Повторити
                </button>
              </div>
            ) : mappedRoutes.length === 0 ? (
              <div className="empty-state">
                <TrainFront size={42} />
                <h2>Поїздів не знайдено</h2>
                <p>
                  Спробуйте змінити дату, маршрут або параметри фільтрів.
                </p>
                <button type="button" onClick={resetFilters}>
                  Скинути фільтри
                </button>
              </div>
            ) : (
              <div className="route-list">
                {mappedRoutes.map((route) => (
                  <RouteCard
                    key={route.id}
                    route={route as any}
                    date={dateObject}
                    passengers={passengers}
                    expanded={expandedRoute === route.id}
                    onToggle={() =>
                      setExpandedRoute(
                        expandedRoute === route.id ? null : route.id
                      )
                    }
                    onSelect={() => {
  const selectedTripId =
    route.tripId || extractFirstTripId(route.raw?.tripsId);
  const customTicketId =
    route.raw?.customTicketId || route.id;

  const query = new URLSearchParams({
    passengers,
    ...(selectedTripId
      ? { tripId: selectedTripId }
      : { routeId: route.id }),
    ...(customTicketId ? { draftId:customTicketId } : {}),
  });

  navigate(`/seats?${query.toString()}`);
}}
                  />
                ))}
              </div>
            )}
          </section>
        </div>

        <SearchSupport />
      </main>

      <Footer />
    </>
  );
}

export default Search;
