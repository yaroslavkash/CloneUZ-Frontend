import { useState } from "react";
import { Link } from "react-router-dom";
import Header from "../../components/Header/Header";
import Footer from "../../components/Footer/Footer";
import SearchWidget from "../../components/SearchWidget/SearchWidget";
import {
    TicketCheck,
    ShieldCheck,
    Headset,
    ArrowRight,
    ArrowUpRight,
    Ticket,
    Accessibility,
    PawPrint,
    BriefcaseBusiness,
    Smartphone,
    Play,
    Heart,
    Plus,
} from "lucide-react";
import "./Home.css";

type Destination = {
    slug: string;
    city: string;
    label: string;
    description: string;
    duration: string;
    price: string;
    imageClass: string;
};

const destinations: Destination[] = [
    {
        slug: "lviv",
        city: "Львів",
        label: "МІСТО ДЛЯ ВИХІДНИХ",
        description: "За кавою, історіями й натхненням",
        duration: "від 5 год 50 хв",
        price: "від 290 ₴",
        imageClass: "destination-image--lviv",
    },
    {
        slug: "yaremche",
        city: "Яремче",
        label: "НАЗУСТРІЧ ПРИРОДІ",
        description: "Туди, де гори стають ближчими",
        duration: "від 11 год 40 хв",
        price: "від 420 ₴",
        imageClass: "destination-image--yaremche",
    },
    {
        slug: "odesa",
        city: "Одеса",
        label: "МОРСЬКИЙ НАСТРІЙ",
        description: "Море, що чекає на вашу зустріч",
        duration: "від 7 год 30 хв",
        price: "від 350 ₴",
        imageClass: "destination-image--odesa",
    },
];

const services = [
    {
        icon: Ticket,
        title: "Керуйте квитками",
        description: "Переглядайте свої поїздки та повертайте квитки онлайн.",
        link: "Мої квитки",
        to: "/account",
    },
    {
        icon: Accessibility,
        title: "Безбар’єрні подорожі",
        description: "Спеціальні вагони та допомога на вокзалі для кожного.",
        link: "Замовити допомогу",
        to: "/faq",
    },
    {
        icon: PawPrint,
        title: "Разом з улюбленцем",
        description: "Усе про перевезення тварин для спокійної поїздки.",
        link: "Дізнатися правила",
        to: "/faq",
    },
    {
        icon: BriefcaseBusiness,
        title: "Багаж без клопоту",
        description: "Ручна поклажа, велосипеди та додатковий багаж.",
        link: "Умови перевезення",
        to: "/faq",
    },
];

const questions = [
    {
        question: "Коли відкривається продаж квитків?",
        answer: "Доступні дати та наявність місць можна перевірити під час пошуку квитків.",
    },
    {
        question: "Які документи потрібні для посадки?",
        answer: "Підготуйте документ, дані якого вказані під час оформлення квитка, та сам квиток.",
    },
    {
        question: "Як повернути електронний квиток?",
        answer: "Умови та можливість повернення залежать від типу квитка й часу до відправлення.",
    },
    {
        question: "Як подорожувати з дітьми?",
        answer: "Під час пошуку та оформлення квитка вкажіть відповідну кількість і тип пасажирів.",
    },
];

function Home() {
    const [openQuestion, setOpenQuestion] = useState<number | null>(null);

    return (
        <>
            <Header />
            <main className="home">
                <section className="hero" id="about">
                    <div className="hero-content">
                        <div className="hero-label">
                            <span />
                            ВАША ПОДОРОЖ ПОЧИНАЄТЬСЯ ТУТ
                        </div>
                        <h1>Ближче до міст.<br />Ближче до своїх.</h1>
                        <p>
                            Відкривайте Україну, плануйте зустрічі та вирушайте назустріч
                            новому. Ми з’єднаємо ваші маршрути.
                        </p>
                    </div>
                    <SearchWidget />
                </section>

                <section className="benefits" id="passengers">
                    <article className="benefit">
                        <TicketCheck size={26} strokeWidth={1.7} />
                        <div><h3>Квиток завжди під рукою</h3><p>Електронний квиток у телефоні</p></div>
                    </article>
                    <article className="benefit">
                        <ShieldCheck size={26} strokeWidth={1.7} />
                        <div><h3>Безпечна оплата</h3><p>Захищені платежі онлайн</p></div>
                    </article>
                    <article className="benefit">
                        <Headset size={26} strokeWidth={1.7} />
                        <div><h3>Підтримка цілодобово</h3><p>Поруч на кожному етапі</p></div>
                    </article>
                </section>

                <section className="home-section directions" id="directions">
                    <div className="section-heading">
                        <div>
                            <h2>Наступна зупинка — нові враження</h2>
                            <p>Міста, до яких хочеться повертатися. Оберіть свій маршрут Україною.</p>
                        </div>
                        <Link to="/search" className="section-link">Усі напрямки <ArrowRight size={20} /></Link>
                    </div>
                    <div className="destination-grid">
                        {destinations.map((destination) => (
                            <Link
                                to={`/destinations/${destination.slug}`}
                                className="destination-card"
                                key={destination.slug}
                            >
                                <div
                                    className={`destination-image ${destination.imageClass}`}
                                    role="img"
                                    aria-label={`${destination.city}: ${destination.description}`}
                                >
                                    <span className="destination-tag">{destination.label}</span>
                                </div>
                                <div className="destination-content">
                                    <div className="destination-title">
                                        <h3>{destination.city}</h3>
                                        <ArrowUpRight size={20} />
                                    </div>
                                    <p className="destination-description">{destination.description}</p>
                                    <div className="destination-divider" />
                                    <div className="destination-meta">
                                        <div><strong>З Києва</strong><span>{destination.duration}</span></div>
                                        <strong className="destination-price">{destination.price}</strong>
                                    </div>
                                </div>
                            </Link>
                        ))}
                    </div>
                    <p className="section-footnote">Орієнтовні ціни та час у дорозі. Актуальні пропозиції доступні під час пошуку квитків.</p>
                </section>

                <section className="home-section services">
                    <div className="section-heading">
                        <div><h2>Комфорт на кожному кілометрі</h2></div>
                        <a href="#passengers" className="section-link">Усі сервіси <ArrowRight size={20} /></a>
                    </div>
                    <div className="service-grid">
                        {services.map(({ icon: Icon, title, description, link, to }) => (
                            <Link to={to} className="service-card" key={title}>
                                <div className="service-icon"><Icon size={26} strokeWidth={1.7} /></div>
                                <div className="service-copy"><h3>{title}</h3><p>{description}</p></div>
                                <div className="service-link"><span>{link}</span><ArrowRight size={18} /></div>
                            </Link>
                        ))}
                    </div>
                </section>

                <section className="app-promo">
                    <div className="app-promo-copy">
                        <span className="promo-eyebrow">STRIMKO У ВАШОМУ СМАРТФОНІ</span>
                        <h2>Менше планування.<br />Більше подорожей.</h2>
                        <p>Купуйте квитки, зберігайте маршрути й отримуйте нагадування про поїздку. Усе важливе — в одному застосунку.</p>
                        <div className="app-buttons">
                            <a href="#app" className="app-store-button"><Smartphone size={23} /><span><small>Завантажуйте в</small><strong>App Store</strong></span></a>
                            <a href="#app" className="app-store-button"><Play size={23} /><span><small>Завантажуйте в</small><strong>Google Play</strong></span></a>
                        </div>
                    </div>
                    <div className="app-promo-visual">
                        <div className="promo-photo-placeholder"><span>Ваша подорож. Ваш час.</span></div>
                        <div className="promo-photo-caption"><Heart size={16} /> Ваш час для себе. Ваша подорож.</div>
                    </div>
                </section>

                <section className="home-section travel-info">
                    <div className="section-heading info-heading">
                        <div>
                            <span className="section-eyebrow">ЗНАТИ ПЕРЕД ВІДПРАВЛЕННЯМ</span>
                            <h2>Добре підготуватися. Легко вирушити.</h2>
                        </div>
                    </div>
                    <div className="info-grid">
                        <div className="faq-list" id="help">
                            {questions.map((item, index) => (
                                <div className="faq-item" key={item.question}>
                                    <button
                                        type="button"
                                        className="faq-question"
                                        onClick={() => setOpenQuestion(openQuestion === index ? null : index)}
                                        aria-expanded={openQuestion === index}
                                    >
                                        <span>{item.question}</span>
                                        {openQuestion === index ? <span className="faq-minus">−</span> : <Plus size={18} />}
                                    </button>
                                    {openQuestion === index && <p className="faq-answer">{item.answer}</p>}
                                </div>
                            ))}
                            <Link className="faq-more" to="/faq">Усі запитання та відповіді <ArrowRight size={18} /></Link>
                        </div>
                        <aside className="travel-tip">
                            <span className="tip-label"><i /> ПЛАНУЙТЕ ЗАВЧАСНО</span>
                            <h3>Ваш вокзал. Ваша точка відправлення.</h3>
                            <p>Перевіряйте інформацію про поїздку заздалегідь і приходьте на вокзал із запасом часу.</p>
                        </aside>
                    </div>
                </section>
            </main>
            <Footer />
        </>
    );
}

export default Home;