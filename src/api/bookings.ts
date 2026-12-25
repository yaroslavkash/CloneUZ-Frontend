import api from "./axios";
import type { Booking } from "../types/Booking";

export const createBooking = async (booking: Booking) => {
    const response = await api.post("/bookings", booking);
    return response.data;
};