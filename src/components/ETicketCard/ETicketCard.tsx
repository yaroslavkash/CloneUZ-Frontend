import "./ETicketCard.css";

export type ETicketData = {
    ticketCode: string;
    passengerNames: string;
    documentLabel?: string;
    fromCity: string;
    toCity: string;
    dateLabel: string;
    depTime: string;
    arrTime: string;
    duration?: string;
    trainNumber: string;
    wagonLabel: string;
    seatLabel: string;
    passengerCount: number;
    noteMuted?: string;
    disclaimer?: string;
};

interface ETicketCardProps {
    ticket: ETicketData;
    className?: string;
}

/** Акуратний SVG QR-код (декоративний/зразок, без зовнішніх залежностей) */
function TicketQrPlaceholder({ code }: { code: string }) {
    return (
        <svg
            className="eticket-qr"
            viewBox="0 0 100 100"
            role="img"
            aria-label={`QR-код квитка ${code}`}
        >
            <rect width="100" height="100" fill="#ffffff" />
            <rect x="4" y="4" width="26" height="26" fill="#111827" />
            <rect x="8" y="8" width="18" height="18" fill="#ffffff" />
            <rect x="12" y="12" width="10" height="10" fill="#111827" />

            <rect x="70" y="4" width="26" height="26" fill="#111827" />
            <rect x="74" y="8" width="18" height="18" fill="#ffffff" />
            <rect x="78" y="12" width="10" height="10" fill="#111827" />

            <rect x="4" y="70" width="26" height="26" fill="#111827" />
            <rect x="8" y="74" width="18" height="18" fill="#ffffff" />
            <rect x="12" y="78" width="10" height="10" fill="#111827" />

            <path
                d="M36 6h6v6h-6zM48 6h6v12h-6zM60 12h6v6h-6zM36 18h12v6H36zM54 24h12v6H54zM36 36h6v6h-6zM48 36h12v6H48zM66 36h6v12h-6zM78 36h6v6h-6zM90 36h6v12h-6zM6 36h12v6H6zM24 36h6v12h-6zM6 48h6v6H6zM18 48h6v6h-6zM36 48h12v6H36zM54 48h6v12h-6zM72 48h12v6H72zM12 60h18v6H12zM36 60h6v12h-6zM48 66h18v6H48zM72 60h6v6h-6zM84 60h12v6H84zM36 78h12v6H36zM54 78h6v18h-6zM66 72h12v6H66zM84 72h6v12h-6zM42 90h6v6h-6zM66 84h12v12H66zM84 90h12v6H84z"
                fill="#111827"
            />
        </svg>
    );
}

function ETicketCard({ ticket, className = "" }: ETicketCardProps) {
    return (
        <article className={`eticket-card ${className}`.trim()}>
            <div className="eticket-head">
                <span>Електронний квиток</span>
                <span className="eticket-code">№ {ticket.ticketCode} · ЗРАЗОК</span>
            </div>

            <div className="eticket-body">
                <div className="eticket-route-row">
                    <div className="eticket-station">
                        <span className="eticket-city">{ticket.fromCity}</span>
                        <strong className="eticket-time">{ticket.depTime}</strong>
                        <span className="eticket-date">{ticket.dateLabel}</span>
                        <span className="eticket-sub">{ticket.fromCity}</span>
                    </div>

                    <div className="eticket-duration">
                        {ticket.duration ? `${ticket.duration} →` : "→"}
                    </div>

                    <div className="eticket-station">
                        <span className="eticket-city">{ticket.toCity}</span>
                        <strong className="eticket-time">{ticket.arrTime}</strong>
                        <span className="eticket-date">{ticket.dateLabel}</span>
                        <span className="eticket-sub">{ticket.toCity}</span>
                    </div>
                </div>

                <div className="eticket-divider" />

                <div className="eticket-meta-row">
                    <div className="eticket-meta-left">
                        <div className="eticket-passenger-grid">
                            <div>
                                <span className="eticket-label">ПАСАЖИР</span>
                                <strong className="eticket-passenger-name">
                                    {ticket.passengerNames}
                                </strong>
                            </div>
                            <div>
                                <span className="eticket-label">ДОКУМЕНТ</span>
                                <strong className="eticket-doc">
                                    {ticket.documentLabel || "ID-картка · •••• 4821"}
                                </strong>
                            </div>
                        </div>

                        <div className="eticket-train-grid">
                            <div>
                                <span className="eticket-label">ПОЇЗД</span>
                                <strong className="eticket-big">{ticket.trainNumber}</strong>
                            </div>
                            <div>
                                <span className="eticket-label">ВАГОН</span>
                                <strong className="eticket-big">{ticket.wagonLabel}</strong>
                            </div>
                            <div>
                                <span className="eticket-label">МІСЦЕ</span>
                                <strong className="eticket-big">{ticket.seatLabel}</strong>
                            </div>
                        </div>

                        <p className="eticket-note-line">
                            <strong>№ {ticket.trainNumber}</strong> · {ticket.passengerCount}{" "}
                            пас.
                        </p>
                        <p className="eticket-note-muted">
                            {ticket.noteMuted || "Ручна поклажа · включено"}
                        </p>
                    </div>

                    <TicketQrPlaceholder code={ticket.ticketCode} />
                </div>

                <p className="eticket-disclaimer">
                    {ticket.disclaimer || "Зразок квитка · Не для посадки"}
                </p>
            </div>
        </article>
    );
}

export default ETicketCard;