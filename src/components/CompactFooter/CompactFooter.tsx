import "./CompactFooter.css";

interface CompactFooterProps {
    bordered?: boolean;
    className?: string;
}

function CompactFooter({
    bordered = true,
    className = "",
}: CompactFooterProps) {
    const classes = [
        "compact-footer",
        bordered ? "compact-footer--bordered" : "",
        className,
    ]
        .filter(Boolean)
        .join(" ");

    return (
        <footer className={classes}>
            <span>© 2026 Strimko</span>
            <a href="#privacy">Політика конфіденційності</a>
            <span>
                <a href="tel:0800503111">0 800 503 111</a> · Щодня. По всій Україні.
            </span>
        </footer>
    );
}

export default CompactFooter;