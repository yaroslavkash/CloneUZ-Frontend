import { ChevronLeft, ChevronRight } from "lucide-react";
import { getLocalDate } from "../../utils/searchHelpers";

type Props = {
    date: string;
    onChangeDate: (date: Date) => void;
};

function DateStrip({ date, onChangeDate }: Props) {
    const dateObject = new Date(`${date}T12:00:00`);

    const dates = Array.from({ length: 7 }, (_, index) => {
        const current = new Date(dateObject);
        current.setDate(current.getDate() + index - 1);
        return current;
    });

    const moveDate = (amount: number) => {
        const newDate = new Date(dateObject);
        newDate.setDate(newDate.getDate() + amount);
        onChangeDate(newDate);
    };

    return (
        <section className="date-strip">
            <button
                type="button"
                className="date-arrow"
                aria-label="Попередній день"
                onClick={() => moveDate(-1)}
            >
                <ChevronLeft size={18} />
            </button>

            <div className="date-options">
                {dates.map((day) => {
                    const value = getLocalDate(day);
                    const active = value === date;

                    return (
                        <button
                            type="button"
                            key={value}
                            className={`date-option ${active ? "active" : ""}`}
                            onClick={() => onChangeDate(day)}
                        >
                            <span>
                                {day.toLocaleDateString("uk-UA", { weekday: "short" })}
                            </span>
                            <strong>
                                {day.toLocaleDateString("uk-UA", {
                                    day: "numeric",
                                    month: "short",
                                })}
                            </strong>
                            <small>{active ? "Обрана дата" : "Переглянути"}</small>
                        </button>
                    );
                })}
            </div>

            <button
                type="button"
                className="date-arrow"
                aria-label="Наступний день"
                onClick={() => moveDate(1)}
            >
                <ChevronRight size={18} />
            </button>
        </section>
    );
}

export default DateStrip;