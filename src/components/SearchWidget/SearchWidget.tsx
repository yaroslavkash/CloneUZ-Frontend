import { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowLeftRight,
  Search,
  MapPin,
  CalendarDays,
  UserRound,
  TrainFront,
} from "lucide-react";
import { stations } from "../../data/mockData";
import "./SearchWidget.css";

function getLocalDate() {
  const date = new Date();
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function SearchWidget() {
  const navigate = useNavigate();
  const today = getLocalDate();

  const [from, setFrom] = useState("1");
  const [to, setTo] = useState("2");
  const [date, setDate] = useState(today);
  const [passengers, setPassengers] = useState("1");

  const swapStations = () => {
    setFrom(to);
    setTo(from);
  };

  const handleSearch = () => {
    if (!from || !to || !date) {
      window.alert("Виберіть станції та дату відправлення.");
      return;
    }
    if (from === to) {
      window.alert("Станції відправлення та прибуття мають відрізнятися.");
      return;
    }

    const params = new URLSearchParams({
      from,
      to,
      date,
      passengers,
    });
    navigate(`/search?${params.toString()}`);
  };

  const selectPopularRoute = (cityFrom: string, cityTo: string) => {
    const stationFrom = stations.find((station) => station.city === cityFrom);
    const stationTo = stations.find((station) => station.city === cityTo);
    if (stationFrom) setFrom(stationFrom.id);
    if (stationTo) setTo(stationTo.id);
  };

  return (
    <section className="search-widget" aria-label="Пошук квитків">
      <div className="search-top">
        <div className="search-title">
          <TrainFront size={20} strokeWidth={1.9} />
          <span>Квитки на потяг</span>
        </div>
      </div>

      <div className="search-fields">
        <div className="field station-field">
          <MapPin size={20} strokeWidth={1.7} className="field-icon" />
          <div className="field-content">
            <label htmlFor="station-from">Звідки</label>
            <select
              id="station-from"
              value={from}
              onChange={(event) => setFrom(event.target.value)}
            >
              {stations.map((station) => (
                <option key={station.id} value={station.id}>
                  {station.city}
                </option>
              ))}
            </select>
          </div>
        </div>

        <button
          className="swap-button"
          type="button"
          onClick={swapStations}
          aria-label="Поміняти станції місцями"
        >
          <ArrowLeftRight size={18} strokeWidth={1.8} />
        </button>

        <div className="field station-field">
          <MapPin size={20} strokeWidth={1.7} className="field-icon" />
          <div className="field-content">
            <label htmlFor="station-to">Куди</label>
            <select
              id="station-to"
              value={to}
              onChange={(event) => setTo(event.target.value)}
            >
              {stations.map((station) => (
                <option key={station.id} value={station.id}>
                  {station.city}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="field date-field">
          <CalendarDays size={20} strokeWidth={1.7} className="field-icon" />
          <div className="field-content">
            <label htmlFor="departure-date">Дата відправлення</label>
            <input
              id="departure-date"
              type="date"
              min={today}
              value={date}
              onChange={(event) => setDate(event.target.value)}
            />
          </div>
        </div>

        <div className="field search-passenger-field">
          <UserRound size={20} strokeWidth={1.7} className="field-icon" />
          <div className="field-content">
            <label htmlFor="passenger-count">Пасажири</label>
            <select
              id="passenger-count"
              value={passengers}
              onChange={(event) => setPassengers(event.target.value)}
            >
              {[1, 2, 3, 4, 5].map((count) => (
                <option key={count} value={count}>
                  {count} {count === 1 ? "дорослий" : "дорослих"}
                </option>
              ))}
            </select>
          </div>
        </div>

        <button className="search-button" type="button" onClick={handleSearch}>
          <Search size={19} strokeWidth={2} />
          <span>Знайти квитки</span>
        </button>
      </div>

      <div className="search-bottom">
        <div className="popular-routes">
          <span>Популярні:</span>
          <button
            type="button"
            onClick={() => selectPopularRoute("Київ", "Львів")}
          >
            Київ → Львів
          </button>
          <span>·</span>
          <button
            type="button"
            onClick={() => selectPopularRoute("Київ", "Одеса")}
          >
            Київ → Одеса
          </button>
        </div>
      </div>
    </section>
  );
}

export default SearchWidget;