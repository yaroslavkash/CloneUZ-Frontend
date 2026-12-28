import {
  ArrowRight,
  ChevronDown,
  ChevronUp,
  Clock,
  TrainFront,
} from "lucide-react";
import { getTrainType } from "../../utils/searchHelpers";

type StationStop = {
  stationOrder?: number;
  arrivalTime?: string;
  departTime?: string;
  station?: {
    code?: number;
    name?: string;
    city?: string;
  };
};

type RouteItem = {
  id: string;
  name: string;
  from: { id: string; name: string; city: string };
  to: { id: string; name: string; city: string };
  departureTime: string;
  arrivalTime: string;
  price: number;
  trainNumber: string;
  duration: string;
  originStations?: StationStop[];
  clientStationCodes?: Set<number>;
  raw?: {
    routesOrigin?: Array<{ sations?: StationStop[] }>;
    routesClientOrder?: Array<{ sations?: StationStop[] }>;
  };
};

type RouteCardProps = {
  route: RouteItem;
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
}: RouteCardProps) {
  const trainType = getTrainType(route.name) || route.raw?.routesOrigin?.[0]?.name || "Поїзд";
  const formattedDate = date.toLocaleDateString("uk-UA", {
    day: "numeric",
    month: "long",
  });

  const originStops =
    route.originStations && route.originStations.length > 0
      ? route.originStations
      : route.raw?.routesOrigin?.flatMap((r: any) => r?.sations ?? []) ?? [];

  const fallbackClientCodes = new Set<number>(
    (route.raw?.routesClientOrder?.flatMap((r: any) => r?.sations ?? []) ?? [])
      .map((st: any) => Number(st?.station?.code ?? 0))
      .filter((code: number) => code > 0)
  );

  const clientCodes =
    route.clientStationCodes && route.clientStationCodes.size > 0
      ? route.clientStationCodes
      : fallbackClientCodes;

  const formattedPrice = Number.isFinite(route.price)
    ? route.price.toFixed(2)
    : "0.00";

  return (
    <article className="route-card">
      <div className="route-card-top">
        <div className="train-info">
          <TrainFront size={18} />
          <strong>№ {route.trainNumber}</strong>
          <span>{route.name}</span>
        </div>
        <span className="train-type-badge">{trainType}</span>
      </div>

      <div className="route-card-main">
        <div className="route-station">
          <strong>{route.departureTime}</strong>
          <b>{route.from.name || route.from.city}</b>
          <span>{formattedDate}</span>
        </div>

        <div className="route-timeline">
          <span>{route.duration}</span>
          <div className="timeline-line">
            <i />
            <i />
          </div>
          <small>Маршрут</small>
        </div>

        <div className="route-station">
          <strong>{route.arrivalTime}</strong>
          <b>{route.to.name || route.to.city}</b>
          <span>{formattedDate}</span>
        </div>

        <div className="route-price">
          <span>від</span>
          <strong>{formattedPrice} ₴</strong>
          <button type="button" onClick={onSelect}>
            Обрати місця <ArrowRight size={16} />
          </button>
        </div>
      </div>

      <div className="route-card-bottom">
        <span>
          <Clock size={14} /> {route.duration}
        </span>
        <button type="button" onClick={onToggle}>
          Деталі маршруту{" "}
          {expanded ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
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
            <strong>
              {route.from.name || route.from.city}, {route.departureTime}
            </strong>
          </div>
          <div>
            <span>Прибуття</span>
            <strong>
              {route.to.name || route.to.city}, {route.arrivalTime}
            </strong>
          </div>
          <div>
            <span>Тривалість</span>
            <strong>{route.duration}</strong>
          </div>

          {originStops.length > 0 && (
            <div className="route-stations-breakdown">
              <div className="route-stations-header">
                <span>Станції маршруту (OriginRoute)</span>
                <small>Виділені — ваша ділянка (CustomerRoute)</small>
              </div>

              <ol className="route-stations-list">
                {originStops.map((stop, idx) => {
                  const code = Number(stop?.station?.code ?? 0);
                  const stopName =
                    stop?.station?.name ||
                    stop?.station?.city ||
                    `Станція #${code}`;
                  const isClientStop = code > 0 && clientCodes.has(code);

                  return (
                    <li
                      key={`${code}-${stop?.stationOrder ?? idx}`}
                      className={
                        isClientStop
                          ? "route-station-item is-client-segment"
                          : "route-station-item"
                      }
                    >
                      <span className="station-dot" />
                      <span className="station-name">{stopName}</span>
                      <span className="station-times">
                        {stop?.arrivalTime ? stop.arrivalTime.slice(0, 5) : "—"}
                        {" / "}
                        {stop?.departTime ? stop.departTime.slice(0, 5) : "—"}
                      </span>
                    </li>
                  );
                })}
              </ol>
            </div>
          )}
        </div>
      )}
    </article>
  );
}

export default RouteCard;
