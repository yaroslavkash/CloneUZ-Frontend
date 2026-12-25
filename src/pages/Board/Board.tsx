import { useState } from "react";
import Header from "../../components/Header/Header";
import Footer from "../../components/Footer/Footer";
import { trains } from "../../data/mockData";
import { TrainFront } from "lucide-react";
import "./Board.css";

function Board() {
  const [type, setType] = useState<"departure" | "arrival">("departure");
  const filteredTrains = trains.filter(train => train.type === type);
  return <><Header /><main className="board-page">
    <span className="page-eyebrow">ОНЛАЙН-ТАБЛО</span><h1>Табло руху поїздів</h1><p className="board-station">Київ-Пасажирський · Демонстраційний розклад</p>
    <div className="board-tabs"><button type="button" className={type === "departure" ? "active" : ""} onClick={() => setType("departure")}>Відправлення</button><button type="button" className={type === "arrival" ? "active" : ""} onClick={() => setType("arrival")}>Прибуття</button></div>
    <div className="board-table"><div className="board-row board-heading"><span>Потяг</span><span>Сполучення</span><span>Час</span><span>Колія</span></div>
      {filteredTrains.length ? filteredTrains.map(train => <div className="board-row" key={train.id}><strong className="board-train-number"><TrainFront size={17}/> {train.number}</strong><span>{train.route}</span><span className="board-time">{train.time}{train.delay ? <small className="delay">+{train.delay} хв</small> : null}</span><span>{train.platform || "—"}</span></div>) : <div className="board-empty">Для цього режиму поки немає демонстраційних записів.</div>}
    </div><p className="board-disclaimer">Інформація наведена для демонстрації інтерфейсу й не є актуальним розкладом руху.</p>
  </main><Footer /></>;
}
export default Board;
