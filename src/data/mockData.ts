import type { Station } from "../types/Station";
import type { Route } from "../types/Route";
import type { Train } from "../types/Train";

export const stations: Station[] = [
    {
        id: "1",
        code: 2200001,
        name: "Київ-Пасажирський",
        city: "Київ",
    },
    {
        id: "2",
        code: 2218000,
        name: "Львів",
        city: "Львів",
    },
    {
        id: "3",
        code: 2210700,
        name: "Дніпро-Головний",
        city: "Дніпро",
    },
    {
        id: "4",
        code: 2210500,
        name: "Харків-Пасажирський",
        city: "Харків",
    },
    {
        id: "5",
        code: 2208000,
        name: "Одеса-Головна",
        city: "Одеса",
    },
];

export const routes: Route[] = [
    {
        id: "route-1",
        name: "Київ — Львів",
        from: stations[0],
        to: stations[1],
        departureTime: "08:30",
        arrivalTime: "16:45",
        price: 450,
        trainNumber: "IC 705",
        duration: "8 год 15 хв",
    },
    {
        id: "route-2",
        name: "Київ — Дніпро",
        from: stations[0],
        to: stations[2],
        departureTime: "10:15",
        arrivalTime: "16:20",
        price: 380,
        trainNumber: "IC 732",
        duration: "6 год 05 хв",
    },
    {
        id: "route-3",
        name: "Київ — Харків",
        from: stations[0],
        to: stations[3],
        departureTime: "09:00",
        arrivalTime: "13:50",
        price: 420,
        trainNumber: "IC 723",
        duration: "4 год 50 хв",
    },
    {
        id: "route-4",
        name: "Київ — Одеса",
        from: stations[0],
        to: stations[4],
        departureTime: "07:15",
        arrivalTime: "14:45",
        price: 350,
        trainNumber: "IC 761",
        duration: "7 год 30 хв",
    },
];

export const trains: Train[] = [
    {
        id: "1",
        number: "705",
        route: "Київ — Львів",
        time: "08:30",
        platform: "4",
        type: "departure",
    },
    {
        id: "2",
        number: "732",
        route: "Київ — Дніпро",
        time: "10:15",
        platform: "2",
        type: "departure",
    },
    {
        id: "3",
        number: "723",
        route: "Київ — Харків",
        time: "09:00",
        platform: "1",
        delay: 15,
        type: "departure",
    },
    {
        id: "4",
        number: "742",
        route: "Львів — Київ",
        time: "11:25",
        platform: "3",
        type: "arrival",
    },
    {
        id: "5",
        number: "762",
        route: "Одеса — Київ",
        time: "13:40",
        platform: "5",
        type: "arrival",
    },
];