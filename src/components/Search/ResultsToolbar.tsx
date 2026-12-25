import {
    ChevronDown,
    SlidersHorizontal,
} from "lucide-react";

type Props = {
    count: number;
    sortBy: string;
    onSortChange: (value: string) => void;
    filtersOpen: boolean;
    onToggleFilters: () => void;
};

function ResultsToolbar({
    count,
    sortBy,
    onSortChange,
    filtersOpen,
    onToggleFilters,
}: Props) {
    const label =
        count === 1
            ? "маршрут"
            : count >= 2 && count <= 4
                ? "маршрути"
                : "маршрутів";

    return (
        <div className="results-toolbar">
            <div>
                <button
                    type="button"
                    className="mobile-filter-button"
                    onClick={onToggleFilters}
                    aria-expanded={filtersOpen}
                >
                    <SlidersHorizontal size={16} />
                    Фільтри
                    <ChevronDown size={14} />
                </button>

                <strong>{count} {label}</strong>
                <span>у знайдених результатах</span>
            </div>

            <label className="sort-control">
                Сортувати:
                <select
                    value={sortBy}
                    onChange={(e) => onSortChange(e.target.value)}
                >
                    <option value="departure">За часом відправлення</option>
                    <option value="price">За ціною</option>
                    <option value="duration">За тривалістю</option>
                </select>
            </label>
        </div>
    );
}

export default ResultsToolbar;