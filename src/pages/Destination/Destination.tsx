import { useEffect, useState } from "react";
import { Link, Navigate, useParams } from "react-router-dom";
import {
    ArrowRight,
    Backpack,
    CalendarDays,
    ChevronDown,
    Footprints,
    Headset,
    MapPin,
    Mountain,
    Route,
    Search,
    ShieldCheck,
    Sun,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import Header from "../../components/Header/Header";
import Footer from "../../components/Footer/Footer";
import {
    getDestinationBySlug,
    type TipIconName,
} from "../../data/destinations";
import { stations } from "../../data/mockData";
import "./Destination.css";

const TIP_ICONS: Record<TipIconName, LucideIcon> = {
    footprints: Footprints,
    calendar: CalendarDays,
    route: Route,
    sun: Sun,
    mountain: Mountain,
    backpack: Backpack,
    shield: ShieldCheck,
};

function Destination() {
    const { slug } = useParams<{ slug: string }>();
    const destination = getDestinationBySlug(slug);
    const [openFaq, setOpenFaq] = useState<number | null>(null);

    useEffect(() => {
        setOpenFaq(null);
        window.scrollTo(0, 0);
    }, [slug]);

    if (!destination) {
        return <Navigate to="/search" replace />;
    }

    const fromStation = stations.find(
        (station) => station.city === destination.fromCity
    );
    const toStation = stations.find(
        (station) => station.city === destination.city
    );

    const searchUrl =
        fromStation && toStation
            ? `/search?from=${fromStation.id}&to=${toStation.id}`
            : "/search";

    return (
        <>
            <Header />

            <main className="dest-page">
                {/* Hero */}
                <section
                    className="dest-hero"
                    style={{
                        backgroundImage: `linear-gradient(90deg, rgba(15, 15, 15, 0.88) 0%, rgba(15, 15, 15, 0.68) 48%, rgba(15, 15, 15, 0.2) 100%), url("${destination.heroImage}")`,
                    }}
                >
                    <div className="dest-shell dest-hero__inner">
                        <nav className="dest-breadcrumbs" aria-label="Навігаційний шлях">
                            <Link to="/">Головна</Link>
                            <span aria-hidden="true">/</span>
                            <Link to="/#directions">Напрямки</Link>
                            <span aria-hidden="true">/</span>
                            <span aria-current="page">{destination.city}</span>
                        </nav>

                        <div className="dest-eyebrow dest-eyebrow--light">
                            <span />
                            {destination.heroEyebrow}
                        </div>

                        <h1>{destination.heroTitle}</h1>
                        <p>{destination.heroSubtitle}</p>
                    </div>
                </section>

                {/* Ваш маршрут */}
                <section className="dest-shell dest-route-section">
                    <div className="dest-route-copy">
                        <div className="dest-eyebrow">
                            <span />
                            ВАШ МАРШРУТ
                        </div>

                        <h2>{destination.routeTitle}</h2>
                        <p className="dest-route-desc">{destination.routeDescription}</p>

                        <div className="dest-station">
                            <MapPin size={19} strokeWidth={1.9} />
                            <div>
                                <strong>{destination.stationName}</strong>
                                <p>{destination.stationNote}</p>
                            </div>
                        </div>

                        <Link to="/#directions" className="dest-inline-link">
                            <span>Усі напрямки</span>
                            <ArrowRight size={16} strokeWidth={2.1} />
                        </Link>
                    </div>

                    <aside className="dest-route-card" aria-label="Деталі маршруту">
                        <div className="dest-route-card__cities">
                            <strong>{destination.fromCity}</strong>
                            <ArrowRight size={16} strokeWidth={1.8} />
                            <strong>{destination.city}</strong>
                        </div>

                        <div className="dest-route-card__divider" />

                        <div className="dest-route-card__duration">
                            <span>Орієнтовно в дорозі</span>
                            <strong>{destination.duration}</strong>
                        </div>

                        <p className="dest-route-card__note">
                            Час залежить від обраного поїзда. Розклад, станції та вартість
                            перевіряйте під час пошуку на вашу дату.
                        </p>

                        <Link to={searchUrl} className="dest-primary-btn">
                            <span>Знайти квитки</span>
                            <Search size={16} strokeWidth={2.1} />
                        </Link>
                    </aside>
                </section>

                {/* Враження */}
                <section className="dest-shell dest-experiences">
                    <header className="dest-section-head">
                        <h2>{destination.experiencesTitle}</h2>
                        <p>{destination.experiencesSubtitle}</p>
                    </header>

                    <div className="dest-exp-grid">
                        {destination.experiences.map((item) => (
                            <article className="dest-exp-card" key={item.title}>
                                <div className="dest-exp-card__media">
                                    <img src={item.image} alt={item.title} loading="lazy" />
                                </div>
                                <div className="dest-exp-card__body">
                                    <span className="dest-exp-card__tag">{item.tag}</span>
                                    <h3>{item.title}</h3>
                                    <p>{item.description}</p>
                                </div>
                            </article>
                        ))}
                    </div>
                </section>

                {/* Поради для планування */}
                <section className="dest-tips-band">
                    <div className="dest-shell">
                        <div className="dest-eyebrow">
                            <span />
                            ТРОХИ ПЛАНУВАННЯ — БІЛЬШЕ ВРАЖЕНЬ
                        </div>

                        <h2 className="dest-tips-title">Свій ритм. Своя подорож.</h2>

                        <div className="dest-tips-grid">
                            {destination.tips.map((tip) => {
                                const Icon = TIP_ICONS[tip.icon];
                                return (
                                    <article className="dest-tip-item" key={tip.title}>
                                        <div className="dest-tip-item__head">
                                            <Icon size={20} strokeWidth={1.8} />
                                            <h3>{tip.title}</h3>
                                        </div>
                                        <p>{tip.description}</p>
                                    </article>
                                );
                            })}
                        </div>
                    </div>
                </section>

                {/* Питання та зауваження */}
                <section className="dest-shell dest-info">
                    <div className="dest-eyebrow">
                        <span />
                        ЗНАТИ ПЕРЕД ВІДПРАВЛЕННЯМ
                    </div>

                    <h2 className="dest-info-title">
                        Добре підготуватися. Легко вирушити.
                    </h2>

                    <div className="dest-info-grid">
                        <div className="dest-faq-list">
                            {destination.faqs.map((item, index) => {
                                const isOpen = openFaq === index;
                                return (
                                    <div className="dest-faq-item" key={item.question}>
                                        <button
                                            type="button"
                                            className="dest-faq-btn"
                                            onClick={() => setOpenFaq(isOpen ? null : index)}
                                            aria-expanded={isOpen}
                                        >
                                            <span>{item.question}</span>
                                            <ChevronDown
                                                size={18}
                                                strokeWidth={2}
                                                className={`dest-faq-chevron ${isOpen ? "is-open" : ""
                                                    }`}
                                            />
                                        </button>
                                        {isOpen && <p className="dest-faq-answer">{item.answer}</p>}
                                    </div>
                                );
                            })}

                            <Link to="/faq" className="dest-inline-link dest-faq-more">
                                <span>Усі запитання та відповіді</span>
                                <ArrowRight size={16} strokeWidth={2.1} />
                            </Link>
                        </div>

                        <aside className="dest-side-stack">
                            <div className="dest-notice-card">
                                <span className="dest-notice-label">
                                    <i />
                                    ПЛАНУЙТЕ ЗАВЧАСНО
                                </span>
                                <h3>Ваш вокзал. Ваша точка відправлення.</h3>
                                {destination.noticeParagraphs.map((text) => (
                                    <p key={text}>{text}</p>
                                ))}
                            </div>

                            <a href="tel:0800503111" className="dest-support-card">
                                <Headset size={22} strokeWidth={1.9} />
                                <div>
                                    <strong>Потрібна допомога з поїздкою?</strong>
                                    <span>0 800 503 111 · цілодобово</span>
                                </div>
                            </a>
                        </aside>
                    </div>
                </section>

                {/* Нижній темний банер CTA */}
                <section className="dest-shell dest-cta-wrap">
                    <div className="dest-cta">
                        <div className="dest-cta__copy">
                            <span className="dest-cta__eyebrow">
                                {destination.ctaEyebrow}
                            </span>
                            <h2>
                                {destination.ctaTitleTop}
                                <br />
                                {destination.ctaTitleBottom}
                            </h2>
                            <p>Оберіть дату й знайдіть квитки для своєї подорожі.</p>
                        </div>

                        <div className="dest-cta__action">
                            <Link to={searchUrl} className="dest-primary-btn dest-cta__btn">
                                <span>Знайти квитки</span>
                                <Search size={16} strokeWidth={2.1} />
                            </Link>
                            <span className="dest-cta__route">
                                {destination.fromCity} → {destination.city}
                            </span>
                        </div>
                    </div>
                </section>
            </main>

            <Footer />
        </>
    );
}

export default Destination;