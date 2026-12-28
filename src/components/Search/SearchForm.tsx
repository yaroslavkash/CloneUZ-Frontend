import { useEffect, useMemo, useRef, useState } from "react";
import {
    ArrowDownUp,
    ArrowRight,
    CalendarDays,
    MapPin,
} from "lucide-react";
import type { Station } from "../../types/Station";

type Props = {
    from: string;
    to: string;
    date: string;
    passengers: string;
    stations: Station[];
    stationsLoading?: boolean;
    onFromChange: (value: string) => void;
    onToChange: (value: string) => void;
    onDateChange: (value: string) => void;
    onPassengersChange: (value: string) => void;
    onSearch: () => void;
};

type StationInputProps = {
    label: string;
    placeholder: string;
    value: string;
    stations: Station[];
    disabled?: boolean;
    onChange: (code: string) => void;
};

function StationSearchInput({
    label,
    placeholder,
    value,
    stations,
    disabled,
    onChange,
}: StationInputProps) {
    const selected = useMemo(
        () => stations.find((station) => String(station.code) === value) ?? null,
        [stations, value]
    );

    const [query, setQuery] = useState("");
    const [open, setOpen] = useState(false);
    const containerRef = useRef<HTMLDivElement | null>(null);

    useEffect(() => {
        setQuery(
            selected
                ? selected.name === selected.city
                    ? selected.city
                    : `${selected.city} — ${selected.name}`
                : ""
        );
    }, [selected]);

    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (
                containerRef.current &&
                !containerRef.current.contains(event.target as Node)
            ) {
                setOpen(false);
                if (selected) {
                    setQuery(
                        selected.name === selected.city
                            ? selected.city
                            : `${selected.city} — ${selected.name}`
                    );
                }
            }
        };

        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, [selected]);

    const filteredStations = useMemo(() => {
        const q = query.trim().toLowerCase();
        const selectedLabel = selected
            ? (selected.name === selected.city
                  ? selected.city
                  : `${selected.city} — ${selected.name}`
              ).toLowerCase()
            : "";

        if (!q || q === selectedLabel) {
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
        <label className="search-select-field" ref={containerRef as any}>
            <span>{label}</span>
            <div className="station-search-box">
                <MapPin size={16} />
                <input
                    type="text"
                    value={query}
                    placeholder={placeholder}
                    disabled={disabled}
                    autoComplete="off"
                    onFocus={() => setOpen(true)}
                    onChange={(e) => {
                        const next = e.target.value;
                        setQuery(next);
                        setOpen(true);
                        if (value) {
                            onChange("");
                        }
                    }}
                />

                {open && !disabled && (
                    <ul className="station-dropdown" role="listbox">
                        {filteredStations.length === 0 ? (
                            <li className="station-dropdown__empty">
                                Станцій не знайдено
                            </li>
                        ) : (
                            filteredStations.map((station) => {
                                const isSelected = String(station.code) === value;
                                return (
                                    <li key={station.code}>
                                        <button
                                            type="button"
                                            className={
                                                isSelected
                                                    ? "station-dropdown__item active"
                                                    : "station-dropdown__item"
                                            }
                                            onMouseDown={(e) => {
                                                e.preventDefault();
                                                onChange(String(station.code));
                                                setQuery(
                                                    station.name === station.city
                                                        ? station.city
                                                        : `${station.city} — ${station.name}`
                                                );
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
        </label>
    );
}

function SearchForm({
    from,
    to,
    date,
    passengers,
    stations = [],
    stationsLoading = false,
    onFromChange,
    onToChange,
    onDateChange,
    onPassengersChange,
    onSearch,
}: Props) {
    return (
        <section className="route-search-form">
            <StationSearchInput
                label="Станція відправлення"
                placeholder={
                    stationsLoading
                        ? "Завантаження станцій..."
                        : "Місто або станція"
                }
                value={from}
                stations={stations}
                disabled={stationsLoading && stations.length === 0}
                onChange={onFromChange}
            />

            <button
                type="button"
                className="swap-stations"
                aria-label="Поміняти станції місцями"
                onClick={() => {
                    onFromChange(to);
                    onToChange(from);
                }}
            >
                <ArrowDownUp size={17} />
            </button>

            <StationSearchInput
                label="Станція прибуття"
                placeholder={
                    stationsLoading
                        ? "Завантаження станцій..."
                        : "Місто або станція"
                }
                value={to}
                stations={stations}
                disabled={stationsLoading && stations.length === 0}
                onChange={onToChange}
            />

            <label className="search-select-field date-select-field">
                <span>Дата відправлення</span>
                <div>
                    <CalendarDays size={16} />
                    <input
                        type="date"
                        value={date}
                        onChange={(e) => onDateChange(e.target.value)}
                    />
                </div>
            </label>

            <label className="search-select-field passenger-select-field">
                <span>Пасажири</span>
                <div>
                    <select
                        value={passengers}
                        onChange={(e) => onPassengersChange(e.target.value)}
                    >
                        {[1, 2, 3, 4, 5, 6].map((number) => (
                            <option key={number} value={number}>
                                {number} {number === 1 ? "пасажир" : "пасажири"}
                            </option>
                        ))}
                    </select>
                </div>
            </label>

            <button
                type="button"
                className="results-search-button"
                onClick={onSearch}
                disabled={!from || !to || from === to || !date}
            >
                Знайти поїзд <ArrowRight size={16} />
            </button>
        </section>
    );
}

export default SearchForm;
