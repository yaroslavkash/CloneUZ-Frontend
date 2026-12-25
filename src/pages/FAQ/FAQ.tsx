import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Search, Plus, Minus, ArrowUpRight, MessageCircle } from "lucide-react";

import Header from "../../components/Header/Header";
import Footer from "../../components/Footer/Footer";
import "./FAQ.css";

type FAQItem = {
    question: string;
    answer: string;
};

type FAQCategory = {
    title: string;
    questions: FAQItem[];
};

const categories: FAQCategory[] = [
    {
        title: "Бронювання квитків",
        questions: [
            {
                question: "Як купити квиток онлайн?",
                answer:
                    "Оберіть станції відправлення та прибуття, вкажіть дату поїздки й кількість пасажирів. Перегляньте доступні потяги, оберіть вагон і місце, заповніть дані пасажирів та перейдіть до оплати. Після успішної оплати електронний квиток буде доступний у вашому замовленні.",
            },
            {
                question: "Коли відкривається продаж квитків?",
                answer:
                    "Продаж квитків відкривається відповідно до графіка та правил перевізника. Дата початку продажу може відрізнятися залежно від маршруту.",
            },
            {
                question: "Що робити, якщо немає вільних місць?",
                answer:
                    "Спробуйте перевірити сусідні дати або інший час відправлення. Також можна періодично оновлювати пошук: доступність місць може змінюватися.",
            },
        ],
    },
    {
        title: "Оплата та електронний квиток",
        questions: [
            {
                question: "Кошти списано, але квиток не з'явився. Що робити?",
                answer:
                    "Спочатку перевірте статус замовлення та історію платежів. Якщо кошти списані, але квиток не з'явився, зверніться до служби підтримки та вкажіть номер замовлення.",
            },
            {
                question: "Як отримати електронний квиток?",
                answer:
                    "Після успішної оплати квиток відображається в інформації про замовлення. За можливості збережіть його на телефон або завантажте для пред'явлення під час посадки.",
            },
        ],
    },
    {
        title: "Повернення та зміни",
        questions: [
            {
                question: "Як повернути електронний квиток?",
                answer:
                    "Відкрийте своє замовлення, знайдіть потрібний квиток і перевірте, чи доступне повернення. Умови та сума повернення залежать від правил перевізника й часу до відправлення.",
            },
            {
                question: "Чи можна змінити дату або ім'я пасажира?",
                answer:
                    "Можливість зміни даних залежить від правил перевізника. У багатьох випадках потрібно повернути старий квиток і придбати новий.",
            },
        ],
    },
    {
        title: "Посадка та подорож",
        questions: [
            {
                question: "Які документи потрібні для посадки?",
                answer:
                    "Підготуйте документ, дані якого були вказані під час оформлення квитка, та сам електронний квиток. Для окремих категорій пасажирів можуть знадобитися документи, що підтверджують право на пільгу.",
            },
            {
                question: "Чи потрібно друкувати електронний квиток?",
                answer:
                    "Це залежить від типу електронного квитка та вимог перевізника. Перевірте інформацію у квитку: якщо достатньо показати його з екрана телефона, друкувати не потрібно.",
            },
            {
                question: "Як подорожувати з тваринами та багажем?",
                answer:
                    "Правила перевезення тварин і багажу залежать від перевізника та типу вагона. Перед поїздкою перевірте відповідні вимоги й умови перевезення.",
            },
        ],
    },
];

function FAQ() {
    const [activeCategory, setActiveCategory] = useState(0);
    const [openQuestion, setOpenQuestion] = useState<number | null>(0);
    const [searchQuery, setSearchQuery] = useState("");

    const normalizedQuery = searchQuery.trim().toLocaleLowerCase("uk");

    const filteredCategories = useMemo(() => {
        if (!normalizedQuery) return categories;

        return categories
            .map((category) => ({
                ...category,
                questions: category.questions.filter((item) =>
                    `${item.question} ${item.answer}`
                        .toLocaleLowerCase("uk")
                        .includes(normalizedQuery)
                ),
            }))
            .filter((category) => category.questions.length > 0);
    }, [normalizedQuery]);

    const visibleCategories = normalizedQuery
        ? filteredCategories
        : [categories[activeCategory]];

    const handleCategoryClick = (index: number) => {
        setActiveCategory(index);
        setOpenQuestion(0);
        setSearchQuery("");
    };

    return (
        <>
            <Header />

            <main className="faq-page">
                <div className="faq-container">
                    <div className="faq-breadcrumbs">
                        <Link to="/">Головна</Link>
                        <span>›</span>
                        <span>Пасажирам</span>
                        <span>›</span>
                        <span>Запитання та відповіді</span>
                    </div>

                    <div className="faq-heading">
                        <h1>Запитання та відповіді</h1>
                        <p>Усе важливе про квитки, оплату та підготовку до подорожі.</p>
                    </div>

                    <section className="faq-search-panel">
                        <div className="faq-search-intro">
                            <h2>Чим можемо допомогти?</h2>
                            <p>Спробуйте: повернення, оплата, документи</p>
                        </div>

                        <div className="faq-search-input">
                            <Search size={18} />
                            <input
                                type="search"
                                placeholder="Введіть запитання або ключове слово"
                                value={searchQuery}
                                onChange={(event) => {
                                    setSearchQuery(event.target.value);
                                    setOpenQuestion(0);
                                }}
                            />
                            {searchQuery && (
                                <button
                                    type="button"
                                    onClick={() => setSearchQuery("")}
                                    aria-label="Очистити пошук"
                                >
                                    ×
                                </button>
                            )}
                        </div>
                    </section>

                    <section className="faq-content">
                        <aside className="faq-sidebar">
                            <span className="faq-sidebar-label">ОБЕРІТЬ ТЕМУ</span>

                            <nav className="faq-category-list">
                                {categories.map((category, index) => (
                                    <button
                                        type="button"
                                        key={category.title}
                                        className={
                                            !normalizedQuery && activeCategory === index
                                                ? "faq-category active"
                                                : "faq-category"
                                        }
                                        onClick={() => handleCategoryClick(index)}
                                    >
                                        {category.title}
                                    </button>
                                ))}
                            </nav>

                            <div className="faq-sidebar-links">
                                <Link to="/search">
                                    Знайти рейс <ArrowUpRight size={13} />
                                </Link>
                                <Link to="/search">
                                    Правила перевезення <ArrowUpRight size={13} />
                                </Link>
                                <Link to="/search">
                                    Пільговий проїзд <ArrowUpRight size={13} />
                                </Link>
                            </div>

                            <a className="faq-phone" href="tel:08005003111">
                                0 800 500 311
                            </a>
                            <span className="faq-phone-note">
                                Цілодобово. Безкоштовно в межах України.
                            </span>
                        </aside>

                        <div className="faq-questions">
                            {visibleCategories.length > 0 ? (
                                visibleCategories.map((category) => (
                                    <div className="faq-group" key={category.title}>
                                        <h2>{category.title}</h2>

                                        {category.questions.map((item, index) => {
                                            const isOpen = openQuestion === index;

                                            return (
                                                <article className="faq-item" key={item.question}>
                                                    <button
                                                        type="button"
                                                        className="faq-question"
                                                        onClick={() =>
                                                            setOpenQuestion(isOpen ? null : index)
                                                        }
                                                        aria-expanded={isOpen}
                                                    >
                                                        <span>{item.question}</span>
                                                        {isOpen ? (
                                                            <Minus size={17} />
                                                        ) : (
                                                            <Plus size={17} />
                                                        )}
                                                    </button>

                                                    {isOpen && (
                                                        <div className="faq-answer">
                                                            <p>{item.answer}</p>
                                                        </div>
                                                    )}
                                                </article>
                                            );
                                        })}
                                    </div>
                                ))
                            ) : (
                                <div className="faq-no-results">
                                    <Search size={25} />
                                    <h2>Нічого не знайдено</h2>
                                    <p>
                                        Спробуйте змінити пошуковий запит або обрати інше ключове
                                        слово.
                                    </p>
                                    <button
                                        type="button"
                                        onClick={() => setSearchQuery("")}
                                    >
                                        Очистити пошук
                                    </button>
                                </div>
                            )}
                        </div>
                    </section>

                    <section className="faq-support">
                        <div>
                            <h3>Не знайшли відповідь на своє запитання?</h3>
                            <p>Ми поруч на кожному етапі подорожі.</p>
                        </div>

                        <a href="mailto:support@trainroute.ua">
                            <MessageCircle size={15} />
                            Написати в підтримку
                            <ArrowUpRight size={13} />
                        </a>
                    </section>
                </div>
            </main>

            <Footer />
        </>
    );
}

export default FAQ;