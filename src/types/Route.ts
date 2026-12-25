import type { Station } from "./Station";

export interface Route {
    id: string;
    name: string;
    from: Station;
    to: Station;
    departureTime: string;
    arrivalTime: string;
    price: number;
    trainNumber: string;
    duration: string;
}