import {
    type DeparturePeriod,
    periods,
} from "../../utils/searchHelpers";

type Props = {
    selectedPeriods: DeparturePeriod[];
    selectedTypes: string[];
    minPrice: string;
    maxPrice: string;
    onTogglePeriod: (period: DeparturePeriod) => void;
    onToggleType: (type: string) => void;
    onMinPriceChange: (value: string) => void;
    onMaxPriceChange: (value: string) => void;
    onReset: () => void;
    filtersOpen: boolean;
};

const trainTypes = ["Інтерсіті", "Нічний експрес", "Пасажирський"];

function FiltersPanel({
    selectedPeriods,
    selectedTypes,
    minPrice,
    maxPrice,
    onTogglePeriod,
    onToggleType,
    onMinPriceChange,
    onMaxPriceChange,
    onReset,
    filtersOpen,
}: Props) {
    return (
        <aside className={`filters-panel ${filtersOpen ? "open" : ""}`}>
            <div className="filters-heading">
                <h2>Фільтри</h2>
                <button type="button" onClick={onReset}>
                    Скинути
                </button>
            </div>

            <div className="filter-group">
                <h3>Час відправлення</h3>

                {periods.map((period) => (
                    <label className="filter-option" key={period.id}>
                        <input
                            type="checkbox"
                            checked={selectedPeriods.includes(period.id)}
                            onChange={() => onTogglePeriod(period.id)}
                        />
                        <span>{period.label}</span>
                        <small>{period.time}</small>
                    </label>
                ))}
            </div>

            <div className="filter-group">
                <h3>Тип поїзда</h3>

                {trainTypes.map((type) => (
                    <label className="filter-option" key={type}>
                        <input
                            type="checkbox"
                            checked={selectedTypes.includes(type)}
                            onChange={() => onToggleType(type)}
                        />
                        <span>{type}</span>
                    </label>
                ))}
            </div>

            <div className="filter-group">
                <h3>Вартість, ₴</h3>

                <div className="price-inputs">
                    <label>
                        <span>Від</span>
                        <input
                            type="number"
                            min="0"
                            value={minPrice}
                            onChange={(e) => onMinPriceChange(e.target.value)}
                        />
                    </label>

                    <label>
                        <span>До</span>
                        <input
                            type="number"
                            min="0"
                            value={maxPrice}
                            onChange={(e) => onMaxPriceChange(e.target.value)}
                        />
                    </label>
                </div>
            </div>
        </aside>
    );
}

export default FiltersPanel;