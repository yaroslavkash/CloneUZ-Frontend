export interface Train {
    id: string;
    number: string;
    route: string;
    time: string;
    platform?: string;
    delay?: number;
    type: "departure" | "arrival";
}