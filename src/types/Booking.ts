export interface Booking {
    id?: string;
    routeId: string;
    selectedSeats: number[];
    passengerName: string;
    passengerSurname: string;
    totalPrice: number;
}