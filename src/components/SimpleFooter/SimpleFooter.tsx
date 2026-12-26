import { Link } from "react-router-dom";
import "./SimpleFooter.css";

interface SimpleFooterProps {
    className?: string;
}

function SimpleFooter({ className = "" }: SimpleFooterProps) {
    return (
        <footer className={`simple-footer ${className}`.trim()}>
            <div className="simple-footer__inner">
                <span className="simple-footer__copy">© 2026 Залізниця</span>

                <Link to="/privacy" className="simple-footer__link">
                    Політика конфіденційності
                </Link>

                <span className="simple-footer__phone">
                    0 800 503 111 · Щодня. По всій Україні.
                </span>
            </div>
        </footer>
    );
}

export default SimpleFooter;