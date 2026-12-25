import {
    ArrowDownUp,
    ArrowRight,
    CalendarDays,
    MapPin,
} from "lucide-react";
import { stations } from "../../data/mockData";

type Props = {
    from: string;
    to: string;
    date: string;
    passengers: string;
    onFromChange: (value: string) => void;
    onToChange: (value: string) => void;
    onDateChange: (value: string) => void;
    onPassengersChange: (value: string) => void;
    onSearch: () => void;
};

function SearchForm({
    from,
    to,
    date,
    passengers,
    onFromChange,
    onToChange,
    onDateChange,
    onPassengersChange,
    onSearch,
}: Props) {
    return (
        <section className="route-search-form">
            <label className="search-select-field">
                <span>Станція відправлення</span>
                <div>
                    <MapPin size={16} />
                    <select value={from} onChange={(e) => onFromChange(e.target.value)}>
                        <option value="">Оберіть станцію</option>
                        {stations.map((station) => (
                            <option key={station.id} value={station.id}>
                                {station.city}
                            </option>
                        ))}
                    </select>
                </div>
            </label>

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

            <label className="search-select-field">
                <span>Станція прибуття</span>
                <div>
                    <MapPin size={16} />
                    <select value={to} onChange={(e) => onToChange(e.target.value)}>
                        <option value="">Оберіть станцію</option>
                        {stations.map((station) => (
                            <option key={station.id} value={station.id}>
                                {station.city}
                            </option>
                        ))}
                    </select>
                </div>
            </label>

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