import {
    ArrowRight,
    Clock,
    Minus,
    Plus,
    TrainFront,
} from "lucide-react";
import { formatDate, getTrainType } from "../../utils/searchHelpers";
import type { Route } from "../../types/Route";

type Props = {
    route: Route;
    date: Date;
    passengers: string;
    expanded: boolean;
    onToggle: () => void;
    onSelect: () => void;
};

function RouteCard({
    route,
    date,
    expanded,
    onToggle,
    onSelect,
}: Props) {
    return (
        <article className="route-card">
            <div className="route-card-top">
                <div className="train-info">
                    <TrainFront size={18} />
                    <strong>№ {route.trainNumber}</strong>
                    <span>{route.name}</span>
                </div>

                <span className="train-type-badge">
                    {getTrainType(route.name)}
                </span>
            </div>

            <div className="route-card-main">
                <div className="route-station">
                    <strong>{route.departureTime}</strong>
                    <b>{route.from.city}</b>
                    <span>{formatDate(date)}</span>
                </div>

                <div className="route-timeline">
                    <span>{route.duration}</span>
                    <div className="timeline-line">
                        <i />
                        <i />
                    </div>
                    <small>Маршрут</small>
                </div>

                <div className="route-station arrival">
                    <strong>{route.arrivalTime}</strong>
                    <b>{route.to.city}</b>
                    <span>{formatDate(date)}</span>
                </div>

                <div className="route-price">
                    <span>від</span>
                    <strong>{route.price} ₴</strong>
                    <button type="button" onClick={onSelect}>
                        Обрати місця <ArrowRight size={15} />
                    </button>
                </div>
            </div>

            <div className="route-card-bottom">
                <span>
                    <Clock size={13} /> {route.duration}
                </span>

                <button
                    type="button"
                    onClick={onToggle}
                    aria-expanded={expanded}
                >
                    Деталі маршруту
                    {expanded ? <Minus size={14} /> : <Plus size={14} />}
                </button>
            </div>

            {expanded && (
                <div className="route-details">
                    <div>
                        <span>Поїзд</span>
                        <strong>№ {route.trainNumber}</strong>
                    </div>

                    <div>
                        <span>Відправлення</span>
                        <strong>{route.from.city}, {route.departureTime}</strong>
                    </div>

                    <div>
                        <span>Прибуття</span>
                        <strong>{route.to.city}, {route.arrivalTime}</strong>
                    </div>

                    <div>
                        <span>Тривалість</span>
                        <strong>{route.duration}</strong>
                    </div>
                </div>
            )}
        </article>
    );
}

export default RouteCard;