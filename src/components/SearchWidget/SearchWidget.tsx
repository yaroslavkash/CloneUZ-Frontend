import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowLeftRight,
  Search,
  MapPin,
  CalendarDays,
  UserRound,
  TrainFront,
} from "lucide-react";
import { getStations } from "../../api/stations";
import type { Station } from "../../types/Station";
import "./SearchWidget.css";

function getLocalDate() {
  const date = new Date();
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function formatStationLabel(station: Station) {
  return station.name === station.city
    ? station.city
    : `${station.city} — ${station.name}`;
}

type StationPickerProps = {
  id: string;
  label: string;
  placeholder: string;
  value: string; // station.code як рядок
  stations: Station[];
  disabled?: boolean;
  onChange: (code: string) => void;
};

function StationPicker({
  id,
  label,
  placeholder,
  value,
  stations,
  disabled,
  onChange,
}: StationPickerProps) {
  const selected = useMemo(
    () => stations.find((station) => String(station.code) === value) ?? null,
    [stations, value]
  );

  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const boxRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setQuery(selected ? formatStationLabel(selected) : "");
  }, [selected]);

  useEffect(() => {
    const onMouseDown = (event: MouseEvent) => {
      if (boxRef.current && !boxRef.current.contains(event.target as Node)) {
        setOpen(false);
        setQuery(selected ? formatStationLabel(selected) : "");
      }
    };

    document.addEventListener("mousedown", onMouseDown);
    return () => document.removeEventListener("mousedown", onMouseDown);
  }, [selected]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const selectedText = selected ? formatStationLabel(selected).toLowerCase() : "";

    if (!q || q === selectedText) {
      return stations.slice(0, 40);
    }

    return stations
      .filter(
        (station) =>
          station.city.toLowerCase().includes(q) ||
          station.name.toLowerCase().includes(q) ||
          String(station.code).includes(q)
      )
      .slice(0, 40);
  }, [stations, query, selected]);

  return (
    <div className="field station-field" ref={boxRef}>
      <MapPin size={20} strokeWidth={1.7} className="field-icon" />
      <div className="field-content">
        <label htmlFor={id}>{label}</label>
        <input
          id={id}
          type="text"
          value={query}
          placeholder={placeholder}
          disabled={disabled}
          autoComplete="off"
          onFocus={() => setOpen(true)}
          onChange={(event) => {
            const next = event.target.value;
            setQuery(next);
            setOpen(true);
            if (value) onChange("");
          }}
        />
      </div>

      {open && !disabled && (
        <ul className="station-picker-dropdown" role="listbox">
          {filtered.length === 0 ? (
            <li className="station-picker-empty">Станцій не знайдено</li>
          ) : (
            filtered.map((station) => {
              const codeStr = String(station.code);
              const active = codeStr === value;
              return (
                <li key={station.code}>
                  <button
                    type="button"
                    className={
                      active ? "station-picker-item active" : "station-picker-item"
                    }
                    onMouseDown={(event) => {
                      event.preventDefault();
                      onChange(codeStr);
                      setQuery(formatStationLabel(station));
                      setOpen(false);
                    }}
                  >
                    <span>{station.city}</span>
                    {station.name !== station.city && (
                      <small>{station.name}</small>
                    )}
                  </button>
                </li>
              );
            })
          )}
        </ul>
      )}
    </div>
  );
}

function SearchWidget() {
  const navigate = useNavigate();
  const today = getLocalDate();

  const [stations, setStations] = useState<Station[]>([]);
  const [loadingStations, setLoadingStations] = useState(true);
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [date, setDate] = useState(today);
  const [passengers, setPassengers] = useState("1");

  useEffect(() => {
    let cancelled = false;

    getStations()
      .then((data) => {
        if (cancelled) return;
        setStations(data);

        const kyiv = data.find((s) => s.city === "Київ") ?? data[0];
        const lviv =
          data.find((s) => s.city === "Львів") ??
          data.find((s) => s.code !== kyiv?.code);

        if (kyiv) setFrom((prev) => prev || String(kyiv.code));
        if (lviv) setTo((prev) => prev || String(lviv.code));
      })
      .catch(() => {
        if (!cancelled) setStations([]);
      })
      .finally(() => {
        if (!cancelled) setLoadingStations(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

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
    if (stationFrom) setFrom(String(stationFrom.code));
    if (stationTo) setTo(String(stationTo.code));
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
        <StationPicker
          id="station-from"
          label="Звідки"
          placeholder={
            loadingStations ? "Завантаження..." : "Місто або станція"
          }
          value={from}
          stations={stations}
          disabled={loadingStations && stations.length === 0}
          onChange={setFrom}
        />

        <button
          className="swap-button"
          type="button"
          onClick={swapStations}
          aria-label="Поміняти станції місцями"
        >
          <ArrowLeftRight size={18} strokeWidth={1.8} />
        </button>

        <StationPicker
          id="station-to"
          label="Куди"
          placeholder={
            loadingStations ? "Завантаження..." : "Місто або станція"
          }
          value={to}
          stations={stations}
          disabled={loadingStations && stations.length === 0}
          onChange={setTo}
        />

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
