import { Link } from "react-router-dom";
import {
    ArrowRight,
    ChevronRight,
    Headphones,
    MapPin,
    MessageCircle,
    Ticket,
    Users,
} from "lucide-react";
import Header from "../../components/Header/Header";
import Footer from "../../components/Footer/Footer";
import "./About.css";

const WORK_CARDS = [
    {
        title: "Усі напрямки поруч",
        description: "Поїзди по Україні та за кордон в одному пошуку.",
        linkLabel: "Знайти напрямок",
        to: "/search",
        Icon: MapPin,
    },
    {
        title: "Квиток у телефоні",
        description: "Електронний квиток завжди під рукою. Друкувати не треба.",
        linkLabel: "Мої квитки",
        to: "/login",
        Icon: Ticket,
    },
    {
        title: "Подорож для кожного",
        description: "Допомога, комфорт і зрозумілі правила для всіх.",
        linkLabel: "Правила перевезення",
        to: "/#passengers",
        Icon: Users,
    },
    {
        title: "Підтримка в дорозі",
        description: "Допоможемо з квитком чи маршрутом на кожному етапі.",
        linkLabel: "Написати нам",
        to: "/faq",
        Icon: MessageCircle,
    },
] as const;

function About() {
    return (
        <>
            <Header />

            <main className="about-page">
                <div className="about-shell">
                    {/* Хлібні крихти */}
                    <nav className="about-breadcrumbs" aria-label="Навігаційний шлях">
                        <Link to="/">Головна</Link>
                        <ChevronRight size={13} />
                        <span aria-current="page">Про нас</span>
                    </nav>

                    {/* Вступ */}
                    <header className="about-hero">
                        <span className="about-eyebrow">ЗАЛІЗНИЦЯ ДЛЯ КОЖНОГО</span>
                        <h1>Про нас</h1>
                        <p>
                            Ми допомагаємо знайти потяг і купити квиток за кілька хвилин: без
                            черг і зайвих кроків.
                        </p>
                    </header>

                    {/* Хто ми */}
                    <section className="about-story" aria-labelledby="about-story-title">
                        <h2 id="about-story-title">Хто ми</h2>
                        <p>
                            Ми зібрали потяги та маршрути в одному місці, щоб вам не
                            доводилося шукати розклад на різних сайтах.
                        </p>
                        <p>
                            Оберіть напрямок і дату, виберіть вагон і місце та купіть квиток.
                            Він одразу з’являється у вашому телефоні.
                        </p>
                    </section>

                    {/* Як ми працюємо */}
                    <section
                        className="about-values"
                        aria-labelledby="about-values-title"
                    >
                        <div className="about-values__header">
                            <h2 id="about-values-title">Як ми працюємо</h2>
                            <span>Що для нас важливо</span>
                        </div>

                        <div className="about-grid">
                            {WORK_CARDS.map(({ title, description, linkLabel, to, Icon }) => (
                                <article className="about-card" key={title}>
                                    <div className="about-card__icon" aria-hidden="true">
                                        <Icon size={22} strokeWidth={1.9} />
                                    </div>

                                    <h3>{title}</h3>
                                    <p>{description}</p>

                                    <Link to={to} className="about-card__link">
                                        <span>{linkLabel}</span>
                                        <ArrowRight size={18} strokeWidth={1.9} />
                                    </Link>
                                </article>
                            ))}
                        </div>
                    </section>

                    {/* Блок допомоги */}
                    <section
                        className="about-help"
                        aria-label="Допомога з подорожжю"
                    >
                        <div className="about-help__left">
                            <div className="about-help__icon" aria-hidden="true">
                                <Headphones size={24} strokeWidth={1.8} />
                            </div>
                            <div className="about-help__text">
                                <h2>Потрібна допомога з подорожжю?</h2>
                                <p>
                                    Поруч на кожному етапі. Відповіді на запитання та підтримка
                                    пасажирів.
                                </p>
                            </div>
                        </div>

                        <div className="about-help__right">
                            <div className="about-help__phone">
                                <a href="tel:0800503111">0 800 503 111</a>
                                <span>Цілодобово</span>
                            </div>
                            <Link to="/faq" className="about-help__btn">
                                <span>Довідковий центр</span>
                                <ArrowRight size={17} strokeWidth={2} />
                            </Link>
                        </div>
                    </section>
                </div>
            </main>

            <Footer />
        </>
    );
}

export default About;