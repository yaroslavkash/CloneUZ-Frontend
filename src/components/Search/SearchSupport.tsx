import { Link } from "react-router-dom";
import { ArrowRight, Headset, MessageCircle } from "lucide-react";
import "./SearchSupport.css";

function SearchSupport() {
    return (
        <section className="support-banner">
            <div className="support-banner__left">
                <div className="support-banner__icon">
                    <Headset size={24} strokeWidth={1.8} />
                </div>
                <div className="support-banner__text">
                    <h3>Допоможемо знайти вашу подорож</h3>
                    <p>Питання про маршрут, квитки чи доступність? Ми поруч цілодобово.</p>
                </div>
            </div>

            <a href="#help" className="support-banner__btn">
                <span>Написати в підтримку</span>
                <MessageCircle size={18} strokeWidth={1.8} />
            </a>
        </section>
    );
}

export default SearchSupport;