export type DeparturePeriod = "night" | "morning" | "day" | "evening";

export const periods: {
    id: DeparturePeriod;
    label: string;
    time: string;
}[] = [
        { id: "night", label: "Ніч", time: "00:00–05:59" },
        { id: "morning", label: "Ранок", time: "06:00–11:59" },
        { id: "day", label: "День", time: "12:00–17:59" },
        { id: "evening", label: "Вечір", time: "18:00–23:59" },
    ];

export function getLocalDate(date: Date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
}

export function formatDate(date: Date) {
    return date.toLocaleDateString("uk-UA", {
        day: "numeric",
        month: "long",
    });
}

export function getDurationMinutes(duration: string) {
    const hours = duration.match(/(\d+)\s*год/i);
    const minutes = duration.match(/(\d+)\s*хв/i);

    return Number(hours?.[1] || 0) * 60 + Number(minutes?.[1] || 0);
}

export function getPrice(price: number | string) {
    return Number(String(price).replace(/[^\d]/g, "")) || 0;
}

export function getTrainType(name: string) {
    const value = name.toLocaleLowerCase("uk");

    if (value.includes("інтерсіті")) return "Інтерсіті";
    if (value.includes("нічний")) return "Нічний експрес";

    return "Пасажирський";
}