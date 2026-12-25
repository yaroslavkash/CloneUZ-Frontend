import { useMemo, useState } from "react";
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

import { routes, stations } from "../../data/mockData";

import {
  getLocalDate,
  getDurationMinutes,
  getPrice,
  getTrainType,
} from "../../utils/searchHelpers";

import type { DeparturePeriod } from "../../utils/searchHelpers";

import "./Search.css";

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
  const [selectedPeriods, setSelectedPeriods] = useState<DeparturePeriod[]>([]);
  const [selectedTypes, setSelectedTypes] = useState<string[]>([]);
  const [minPrice, setMinPrice] = useState("0");
  const [maxPrice, setMaxPrice] = useState("3000");
  const [sortBy, setSortBy] = useState("departure");
  const [expandedRoute, setExpandedRoute] = useState<string | null>(null);
  const [filtersOpen, setFiltersOpen] = useState(true);

  const fromStation = stations.find((station) => station.id === from);
  const toStation = stations.find((station) => station.id === to);

  const dateObject = new Date(`${date}T12:00:00`);

  const filteredRoutes = useMemo(() => {
    let result = routes.filter(
      (route) => route.from.id === from && route.to.id === to
    );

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
      const price = getPrice(route.price);

      return (
        price >= Number(minPrice || 0) &&
        price <= Number(maxPrice || 100000)
      );
    });

    return [...result].sort((a, b) => {
      if (sortBy === "price") {
        return getPrice(a.price) - getPrice(b.price);
      }

      if (sortBy === "duration") {
        return getDurationMinutes(a.duration) - getDurationMinutes(b.duration);
      }

      return a.departureTime.localeCompare(b.departureTime);
    });
  }, [
    from,
    to,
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

  const handleSearch = () => {
    if (!from || !to || from === to) return;

    navigate(
      `/search?from=${encodeURIComponent(from)}&to=${encodeURIComponent(
        to
      )}&date=${date}&passengers=${passengers}`
    );

    resetFilters();
  };

  const changeDate = (newDate: Date) => {
    const value = getLocalDate(newDate);
    setDate(value);

    navigate(
      `/search?from=${encodeURIComponent(from)}&to=${encodeURIComponent(
        to
      )}&date=${value}&passengers=${passengers}`
    );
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
          onFromChange={setFrom}
          onToChange={setTo}
          onDateChange={setDate}
          onPassengersChange={handlePassengersChange}
          onSearch={handleSearch}
        />

        <div className="route-caption">
          {fromStation?.city || "Станція відправлення"} —{" "}
          {toStation?.city || "Станція прибуття"}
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
              count={filteredRoutes.length}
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

            {filteredRoutes.length === 0 ? (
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
                {filteredRoutes.map((route) => (
                  <RouteCard
                    key={route.id}
                    route={route}
                    date={dateObject}
                    passengers={passengers}
                    expanded={expandedRoute === route.id}
                    onToggle={() =>
                      setExpandedRoute(
                        expandedRoute === route.id ? null : route.id
                      )
                    }
                    onSelect={() =>
                      navigate(
                        `/seats?routeId=${route.id}&passengers=${passengers}`
                      )
                    }
                  />
                ))}
              </div>
            )}

            <p className="demo-note">
              Демонстраційні дані. Реальний розклад, ціни та наявність місць
              з'являться після підключення бекенду.
            </p>
          </section>
        </div>

        <SearchSupport />
      </main>

      <Footer />
    </>
  );
}

export default Search;