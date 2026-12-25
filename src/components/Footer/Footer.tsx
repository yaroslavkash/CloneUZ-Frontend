import { Link } from "react-router-dom";
import { MessageCircle } from "lucide-react";
import "./Footer.css";

const travelLinks = [
    { label: "Знайти квиток", to: "/search" },
    { label: "Розклад руху", to: "/board" },
    { label: "Популярні напрямки", to: "/search" },
    { label: "Міжнародні поїздки", to: "/search" },
];

const passengerLinks = [
    { label: "Правила перевезення", to: "#passengers" },
    { label: "Повернення квитків", to: "#passengers" },
    { label: "Безбар’єрність", to: "#passengers" },
    { label: "Запитання та відповіді", to: "#help" },
];

function Footer() {
    return (
        <footer className="site-footer">
            <div className="site-footer__main">
                <div className="site-footer__brand">
                    <Link to="/" className="site-footer__logo">
                        <img
                            src="/images/newlogo/logoyellow.svg"
                            alt="Strimko"
                            className="site-footer__logo-img"
                        />
                    </Link>
                    <p>Єднаємо міста, людей та історії.<br />Щодня. По всій Україні.</p>
                    <div className="site-footer__socials" aria-label="Соціальні мережі">
                        <a href="https://www.facebook.com/" aria-label="Facebook"><img src="/icons/facebook.svg" alt="" width="20" height="20" /></a>
                        <a href="https://www.instagram.com/" aria-label="Instagram"><img src="/icons/instagram.svg" alt="" width="20" height="20" /></a>
                        <a href="https://t.me/" aria-label="Telegram"><img src="/icons/send.svg" alt="" width="20" height="20" /></a>
                    </div>
                </div>

                <nav className="site-footer__column" aria-label="Подорожі">
                    <h2>Подорожі</h2>
                    {travelLinks.map(({ label, to }) => <Link key={label} to={to}>{label}</Link>)}
                </nav>

                <nav className="site-footer__column" aria-label="Пасажирам">
                    <h2>Пасажирам</h2>
                    {passengerLinks.map(({ label, to }) => <a key={label} href={to}>{label}</a>)}
                </nav>

                <div className="site-footer__column site-footer__contact">
                    <h2>Завжди на зв’язку</h2>
                    <a className="site-footer__phone" href="tel:0800503111">0 800 503 111</a>
                    <p>Цілодобово. Безкоштовно в межах України.</p>
                    <a className="site-footer__support" href="#help">
                        <MessageCircle size={15} /> Написати в підтримку
                    </a>
                </div>
            </div>

            <div className="site-footer__bottom">
                <span>© 2026 Залізниця. Усі права захищені.</span>
                <nav aria-label="Юридична інформація">
                    <a href="#privacy">Політика конфіденційності</a>
                    <a href="#terms">Умови користування</a>
                </nav>
            </div>
        </footer>
    );
}

export default Footer;
